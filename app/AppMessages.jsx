'use client'
import {useEffect,useState} from 'react'
import {MessageCard} from './MessageCard'

async function registerDevice(registration,ask){
  let sub=await registration.pushManager.getSubscription()
  if(!sub&&ask){
    const res=await fetch('/api/messages?key')
    if(!res.ok)throw Error()
    const {key}=await res.json()
    const bytes=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
    sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes})
  }
  if(!sub)return false
  const saved=await fetch('/api/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sub)})
  if(!saved.ok)throw Error()
  return true
}

export default function AppMessages({page,t}){
  const [status,setStatus]=useState('')
  const [card,setCard]=useState(null)
  useEffect(()=>{
    const sw=navigator.serviceWorker
    if(!sw)return
    function receive(event){
      if(event.data?.type==='member-card')setCard(event.data.card)
    }
    sw.addEventListener('message',receive)
    async function readClick(){
      const cache=await caches.open('rsy-clicked-message')
      const response=await cache.match('/clicked-message')
      if(!response)return
      const {card,at}=await response.json()
      if(Date.now()-at<120000)setCard(card)
      await cache.delete('/clicked-message')
    }
    readClick().catch(()=>{})
    return ()=>sw.removeEventListener('message',receive)
  },[])
  useEffect(()=>{
    if(!matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches&&!navigator.standalone)return
    let stopped=false
    const sw=navigator.serviceWorker
    if(sw&&'PushManager' in window&&'Notification' in window){
      sw.register('/rsy-sw.js').then(()=>sw.ready).then(async reg=>{
        if(stopped)return
        if(Notification.permission==='denied')setStatus('blocked')
        else setStatus(await registerDevice(reg,false)?'enabled':'ready')
      }).catch(()=>setStatus('error'))
    }
    return ()=>{stopped=true}
  },[])
  async function enable(){
    setStatus('waiting')
    try{
      const permission=await Notification.requestPermission()
      if(permission!=='granted')return setStatus(permission==='denied'?'blocked':'ready')
      await registerDevice(await navigator.serviceWorker.ready,true)
      setStatus('enabled')
    }catch{setStatus('error')}
  }
  if(card)return <div className="memberToast" role="status">
    <MessageCard key={card.id} message={card}>
      <button type="button" className="btnGhost btnSm" onClick={()=>setCard(null)}>{t('Dismiss','మూసివేయి')}</button>
    </MessageCard>
  </div>
  if(page!=='home'||!status||status==='enabled')return null
  return <div className="pushInvite">
      {status==='blocked'?t('Allow notifications in phone settings to receive alerts.','ఫోన్ సెట్టింగ్స్‌లో నోటిఫికేషన్లను అనుమతించండి.'):
      <button type="button" disabled={status==='waiting'} onClick={enable}>
        {status==='error'?t('Retry notifications','మళ్లీ ప్రయత్నించండి'):t('Enable notifications','నోటిఫికేషన్లు ప్రారంభించండి')}
      </button>}
    </div>
}
