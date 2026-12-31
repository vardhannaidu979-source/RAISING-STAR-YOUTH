import {useEffect,useState} from 'react'

export async function newYearRequest(design){
  const {firebaseReady,getFirebaseAuth,getAdminToken}=await import('../lib/firebase')
  if(firebaseReady)await getFirebaseAuth().authStateReady()
  const token=await getAdminToken().catch(()=>'')
  const response=await fetch('/api?newYear='+design,{
    cache:'no-store',headers:token?{Authorization:'Bearer '+token}:{}
  })
  if(!response.ok)throw Error('New Year poster unavailable')
  return response
}

export function useNewYear(enabled){
  const [available,setAvailable]=useState(false)
  useEffect(()=>{
    if(!enabled){
      setAvailable(false)
      return
    }
    let timer,version=0
    async function check(){
      clearTimeout(timer)
      const id=++version
      try{
        const {allowed,refreshIn}=await (await newYearRequest('status')).json()
        if(id!==version)return
        setAvailable(allowed)
        if(refreshIn!==null)timer=setTimeout(()=>{
          if(allowed&&refreshIn<=2147483647)setAvailable(false)
          check()
        },Math.min(refreshIn,2147483647))
      }catch{
        if(id!==version)return
        setAvailable(false)
        timer=setTimeout(check,30000)
      }
    }
    check()
    window.addEventListener('focus',check)
    return ()=>{version++;clearTimeout(timer);window.removeEventListener('focus',check)}
  },[enabled])
  return available
}
