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
  const [status,setStatus]=useState(null)
  useEffect(()=>{
    if(!enabled){
      setStatus(null)
      return
    }
    let timer,version=0
    async function check(){
      clearTimeout(timer)
      const id=++version
      try{
        const {allowed,publicOpen,refreshIn}=await (await newYearRequest('status')).json()
        if(id!==version)return
        setStatus({allowed,publicOpen})
        if(refreshIn!==null)timer=setTimeout(()=>{
          if(publicOpen&&refreshIn<=2147483647)setStatus({allowed:false,publicOpen:false})
          check()
        },Math.min(refreshIn,2147483647))
      }catch{
        if(id!==version)return
        setStatus({allowed:false,publicOpen:false})
        timer=setTimeout(check,30000)
      }
    }
    check()
    window.addEventListener('focus',check)
    return ()=>{version++;clearTimeout(timer);window.removeEventListener('focus',check)}
  },[enabled])
  return status??{allowed:null,publicOpen:false}
}
