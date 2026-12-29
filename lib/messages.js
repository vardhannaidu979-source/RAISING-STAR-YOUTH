import {createHash,randomUUID} from 'node:crypto'
import {sendNotification} from 'web-push'

async function storage(path,method='GET',body,optional=false){
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY
  const res=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+'/storage/v1/object/'+path,{
    method,cache:'no-store',signal:AbortSignal.timeout(10000),
    headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json','x-upsert':'true'},
    body:JSON.stringify(body)
  })
  const data=await res.json()
  if(!res.ok){
    if(optional&&(res.status===404||data.code==='NoSuchKey'||String(data.statusCode)==='404'))return null
    throw Error('Message storage unavailable')
  }
  return data
}
const read=path=>storage('authenticated/rsy-messages/'+path)
const write=(path,value)=>storage('rsy-messages/'+path,'POST',value)
const credentials=()=>read('config/vapid.json')
export async function publicKey(){return (await credentials()).publicKey}
export async function latest(){
  const value=await storage('authenticated/rsy-messages/latest.json','GET',undefined,true)
  return value?.id?value:null
}

export async function subscribe(data){
  const {endpoint,keys}=data||{}
  if(typeof endpoint!=='string'||endpoint.length>2048||
    !/^https:\/\/(?:fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\/[A-Za-z0-9_:/=-]+$/.test(endpoint)||
    typeof keys?.p256dh!=='string'||!/^B[A-Za-z0-9_-]{86}$/.test(keys.p256dh)||
    typeof keys.auth!=='string'||!(/^[A-Za-z0-9_-]{22}$/).test(keys.auth))throw Error('Invalid subscription')
  const id=createHash('sha256').update(endpoint).digest('hex')
  await write('devices/'+id,{endpoint,keys:{auth:keys.auth,p256dh:keys.p256dh}})
}

export async function publish(row){
  const title=typeof row?.title==='string'?row.title.trim():''
  const body=typeof row?.body==='string'?row.body.trim():''
  if(!title||!body||title.length>80||body.length>500)throw Error('Enter a title and message within the limits.')
  const keys=await credentials()
  const devices=[]
  for(let offset=0;;offset+=1000){
    const batch=await storage('list/rsy-messages','POST',{prefix:'devices/',offset,limit:1000,sortBy:{column:'name',order:'asc'}})
    devices.push(...batch.filter(x=>/^[a-f0-9]{64}$/.test(x.name)))
    if(batch.length<1000)break
  }
  const message={id:randomUUID(),title,body}
  await write('latest.json',message)
  let accepted=0,failed=0
  const expired=[]
  async function worker(){
    while(devices.length){
      const path='devices/'+devices.pop().name
      try{
        const sub=await read(path)
        await sendNotification(sub,JSON.stringify(message),{
          TTL:86400,timeout:6000,vapidDetails:{...keys,subject:process.env.NEXT_PUBLIC_SUPABASE_URL}
        })
        accepted++
      }catch(e){
        if([404,410].includes(e.statusCode))expired.push(path)
        else failed++
      }
    }
  }
  await Promise.all(Array.from({length:Math.min(devices.length,10)},worker))
  if(expired.length)await storage('rsy-messages','DELETE',{prefixes:expired}).catch(()=>{})
  return {accepted,failed,expired:expired.length}
}
