'use client'
import {useEffect,useRef,useState} from 'react'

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
  const [message,setMessage]=useState(null)
  const dialog=useRef(null)
  const dismissed=useRef('')
  useEffect(()=>{
    if(!matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches&&!navigator.standalone)return
    let stopped=false,pending=false
    try{dismissed.current=localStorage.getItem('rsy-dismissed')}catch{}
    async function check(){
      if(document.hidden||pending)return
      pending=true
      try{
        const res=await fetch('/api/messages',{cache:'no-store'})
        if(!res.ok)return
        const item=await res.json()
        if(!stopped&&item?.id&&item.id!==dismissed.current)setMessage(item)
      }catch{}finally{pending=false}
    }
    check()
    const timer=setInterval(check,45000)
    document.addEventListener('visibilitychange',check)
    const sw=navigator.serviceWorker
    if(sw&&'PushManager' in window&&'Notification' in window){
      sw.addEventListener('message',check)
      sw.register('/rsy-sw.js').then(()=>sw.ready).then(async reg=>{
        if(stopped)return
        if(Notification.permission==='denied')setStatus('blocked')
        else setStatus(await registerDevice(reg,false)?'enabled':'ready')
      }).catch(()=>setStatus('error'))
    }
    return ()=>{
      stopped=true
      clearInterval(timer)
      document.removeEventListener('visibilitychange',check)
      sw?.removeEventListener('message',check)
    }
  },[])
  useEffect(()=>{
    if(message&&page!=='admin'&&!dialog.current?.open)dialog.current?.showModal()
  },[message,page])
  async function enable(){
    setStatus('waiting')
    try{
      const permission=await Notification.requestPermission()
      if(permission!=='granted')return setStatus(permission==='denied'?'blocked':'ready')
      await registerDevice(await navigator.serviceWorker.ready,true)
      setStatus('enabled')
    }catch{setStatus('error')}
  }
  function dismiss(){
    dismissed.current=message.id
    try{localStorage.setItem('rsy-dismissed',message.id)}catch{}
    setMessage(null)
  }
  if(page==='admin')return null
  return <>
    {page==='home'&&status&&status!=='enabled'&&<div className="pushInvite">
      {status==='blocked'?t('Allow notifications in phone settings to receive alerts.','ఫోన్ సెట్టింగ్స్‌లో నోటిఫికేషన్లను అనుమతించండి.'):
      <button type="button" disabled={status==='waiting'} onClick={enable}>
        {status==='error'?t('Retry notifications','మళ్లీ ప్రయత్నించండి'):t('Enable notifications','నోటిఫికేషన్లు ప్రారంభించండి')}
      </button>}
    </div>}
    {message&&<dialog ref={dialog} className="appNotice" aria-labelledby="noticeTitle" onCancel={dismiss}>
      <img width="64" height="64" src="/rsy-round-192.png" alt=""/>
      <h2 id="noticeTitle">{message.title}</h2>
      <p>{message.body}</p>
      <button type="button" onClick={dismiss}>{t('Close','మూసివేయండి')}</button>
    </dialog>}
  </>
}
