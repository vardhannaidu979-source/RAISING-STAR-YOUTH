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
  const [play,setPlay]=useState(0)
  useEffect(()=>{
    const sw=navigator.serviceWorker
    if(!sw)return
    let active=true
    function show(message){
      if(!active||document.hidden)return
      setCard(message)
      setPlay(n=>n+1)
    }
    function receive(event){
      if(event.data?.type!=='member-card')return
      show(event.data.card)
      readPending(event.data.card.id).catch(()=>{})
    }
    sw.addEventListener('message',receive)
    async function readPending(displayedId){
      if(document.hidden)return
      const cache=await caches.open('rsy-clicked-message')
      const response=await cache.match('/clicked-message')
      if(!response)return
      const {card,at}=await response.json()
      if(!active||document.hidden)return
      if(displayedId&&displayedId!==card.id)return
      if(!displayedId&&Date.now()-at<86400000)show(card)
      await cache.delete('/clicked-message')
    }
    function resume(){
      if(document.hidden)return
      setPlay(n=>n+1)
      readPending().catch(()=>{})
    }
    resume()
    document.addEventListener('visibilitychange',resume)
    return ()=>{
      active=false
      document.removeEventListener('visibilitychange',resume)
      sw.removeEventListener('message',receive)
    }
  },[])
  useEffect(()=>{
    if(!matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches&&!navigator.standalone)return
    let stopped=false
    const sw=navigator.serviceWorker
    if(sw&&'PushManager' in window&&'Notification' in window){
      sw.register('/rsy-sw.js',{updateViaCache:'none'}).then(()=>sw.ready).then(async reg=>{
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
    <MessageCard key={play} message={card}>
      {card.effect!=='none'&&<button type="button" className="btnGhost btnSm" style={{marginRight:10}} onClick={()=>setPlay(n=>n+1)}>{t('Replay','మళ్లీ చూడండి')}</button>}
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
