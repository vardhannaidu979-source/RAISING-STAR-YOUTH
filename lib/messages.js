import {createHash,randomUUID} from 'node:crypto'
import {sendNotification} from 'web-push'
import {GANESH_CHATURTHI_DATES} from './festival.js'
import {messageThemes} from './messageStyles.js'

async function storage(path,method='GET',body,optional=false){
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY
  const res=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+'/storage/v1/object/'+path,{
    method,cache:'no-store',signal:AbortSignal.timeout(10000),
    headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json','x-upsert':String(!path.startsWith('rsy-messages/days/'))},
    body:JSON.stringify(body)
  })
  const data=await res.json()
  if(!res.ok){
    if(path.startsWith('rsy-messages/days/')&&(data.code==='Duplicate'||data.error==='Duplicate'))return null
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
  const {theme='plain'}=row
  if(typeof theme!=='string'||!Object.hasOwn(messageThemes,theme))throw Error('Choose a valid message style.')
  const style=theme==='plain'?{}:{theme,marker:messageThemes[theme].split(' ')[0]}
  return deliver({id:randomUUID(),title,body,...style})
}

export async function albumSettings(){
  const config=await storage('authenticated/rsy-messages/config/albums.json','GET',undefined,true)
  return {enabled:config===null||config.enabled===true}
}

export async function setAlbumVisibility(row){
  if(typeof row?.enabled!=='boolean')throw Error('Select an album visibility setting.')
  await write('config/albums.json',{enabled:row.enabled})
  return {enabled:row.enabled}
}

export async function puzzleSettings(){
  const config=await storage('authenticated/rsy-messages/config/puzzle.json','GET',undefined,true)
  return {enabled:config===null||config.enabled===true}
}

export async function setPuzzleVisibility(row){
  if(typeof row?.enabled!=='boolean')throw Error('Select a puzzle visibility setting.')
  await write('config/puzzle.json',{enabled:row.enabled})
  return {enabled:row.enabled}
}

export async function countdownSettings(){
  const config=await storage('authenticated/rsy-messages/config/countdown.json','GET',undefined,true)
  return {enabled:config?.enabled??true}
}

export async function setCountdown(row){
  if(typeof row?.enabled!=='boolean')throw Error('Select a countdown setting.')
  await write('config/countdown.json',{enabled:row.enabled})
  return {enabled:row.enabled}
}

export function countdownMessage(now){
  const today=new Date(now+19800000).toISOString().slice(0,10)
  const date=GANESH_CHATURTHI_DATES.find(day=>day>=today)
  if(!date)return null
  const days=(Date.parse(date)-Date.parse(today))/86400000
  return {
    id:'countdown-'+today,
    title:'Raising Star Youth',
    body:days===0?'Happy Vinayaka Chavithi!':days+' '+(days===1?'day':'days')+' to Vinayaka Chavithi!',
    countdown:true
  }
}

export async function runCountdown(now=Date.now()){
  // The scheduler may invoke more than once within the same UTC hour.
  if(new Date(now).getUTCHours()!==4)return {skipped:true}
  const message=countdownMessage(now)
  if(!message||!(await countdownSettings()).enabled)return {skipped:true}
  return deliver(message)
}

async function deliver(message){
  const keys=await credentials()
  const devices=[]
  for(let offset=0;;offset+=1000){
    const batch=await storage('list/rsy-messages','POST',{prefix:'devices/',offset,limit:1000,sortBy:{column:'name',order:'asc'}})
    devices.push(...batch.filter(x=>/^[a-f0-9]{64}$/.test(x.name)))
    if(batch.length<1000)break
  }
  if(message.countdown){
    const claimed=await write('days/'+message.id+'.json',{startedAt:Date.now()})
    if(!claimed)return {skipped:true}
  }else await write('latest.json',message)
  // Older workers interpret "theme" as a request to open an in-app card.
  const {theme,...notification}=message
  if(theme)notification.notificationTheme=theme
  const payload=JSON.stringify(notification)
  let accepted=0,failed=0
  const expired=[]
  async function worker(){
    while(devices.length){
      const path='devices/'+devices.pop().name
      try{
        const sub=await read(path)
        await sendNotification(sub,payload,{
          TTL:message.countdown?46800:86400,timeout:6000,vapidDetails:{...keys,subject:process.env.NEXT_PUBLIC_SUPABASE_URL}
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
