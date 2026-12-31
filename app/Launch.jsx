'use client'
import {useEffect,useState} from 'react'
import dynamic from 'next/dynamic'
import './launch.css'
import Home from './Home'

const Admin=dynamic(()=>import('./Admin'))
const noop=()=>{}

export default function Launch({remaining}){
  const [seconds,setSeconds]=useState(Math.ceil(remaining/1000))
  const [open,setOpen]=useState(false)
  const [finished,setFinished]=useState(false)
  const [admin,setAdmin]=useState(false)
  const [albums,setAlbums]=useState(null)

  useEffect(()=>{
    let deadline=performance.now()+remaining, pending=false, retry=0, stopped=false
    async function sync(){
      if(pending||stopped)return
      pending=true
      try{
        const res=await fetch('/api?launch',{cache:'no-store',signal:AbortSignal.timeout?.(8000)})
        if(!res.ok)throw Error()
        const data=await res.json()
        if(stopped)return
        if(data.remaining===0){
          setSeconds(0)
          setOpen(true)
          stopped=true
        }else if(data.remaining>0)deadline=performance.now()+data.remaining
      }catch{retry=performance.now()+2000}
      finally{pending=false}
    }
    function tick(){
      if(stopped)return
      const left=deadline-performance.now()
      setSeconds(Math.max(0,Math.ceil(left/1000)))
      if(left<=0&&performance.now()>=retry)sync()
    }
    sync()
    const timer=setInterval(tick,50)
    const refresh=setInterval(sync,300000)
    window.addEventListener('focus',sync)
    return ()=>{
      stopped=true
      clearInterval(timer)
      clearInterval(refresh)
      window.removeEventListener('focus',sync)
    }
  },[remaining])

  useEffect(()=>{
    if(!open||admin)return
    setSeconds(0)
    const timer=setTimeout(()=>setFinished(true),2200)
    return ()=>clearTimeout(timer)
  },[open,admin])

  if(admin)return <main>
    <button onClick={()=>open?location.reload():setAdmin(false)}>{open?'Open website':'Back to countdown'}</button>
    <Admin refresh={noop} onPuzzleVisibility={noop} albumsVisible={albums} onAlbumVisibility={setAlbums}/>
  </main>

  const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60]
  return <>
    {open&&<Home/>}
    {!finished&&<div className={'rsyLaunch'+(open?' unveiled':'')}>
    {!open&&<button className="launchLogin" onClick={()=>setAdmin(true)}>Admin Login</button>}
    <div aria-hidden="true" className="launchStars">
      {Array.from({length:96},(_,i)=><i key={i} style={{left:(i*37.31)%100+'%',top:(i*i*13.7)%100+'%',animationDelay:-(i%17)/5+'s'}}/>)}
    </div>
    {!open&&<div className="launchCore">
      <img src="/rsy-round-192.png" alt=""/>
      <h1>Raising Star Youth</h1>
      <p>Our website goes live in</p>
      <div className="launchClock" role="timer">
        {['Days','Hours','Minutes','Seconds'].map((label,i)=><div key={label}>
          <b key={values[i]}>{String(values[i]).padStart(2,'0')}</b>{label}
        </div>)}
      </div>
      <div className="launchDate">1 January 2027  ·  12:00 AM IST</div>
    </div>}
  </div>}
  </>
}
