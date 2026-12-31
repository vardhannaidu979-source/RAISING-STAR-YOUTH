import {randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {deletePlayer,listPlayers} from '../../lib/puzzlePlayers.js'
import {latest,publish,countdownSettings,setCountdown,puzzleSettings,setPuzzleVisibility,albumSettings,setAlbumVisibility} from '../../lib/messages.js'

const reply=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}})

function adminAllowlist(){
return (process.env.ADMIN_EMAILS||'')
.split(',')
.map(s=>s.trim().toLowerCase())
.filter(Boolean)
}

function decodeJwtPayload(token){
try{
const parts=token.split('.')
if(parts.length!==3)return null
const json=Buffer.from(parts[1],'base64url').toString('utf8')
return JSON.parse(json)
}catch{return null}
}

async function verifyFirebaseAdmin(token){
const apiKey=process.env.NEXT_PUBLIC_FIREBASE_API_KEY
const projectId=process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
if(!apiKey)return {error:'Firebase is not configured on the server',status:500}
const res=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(apiKey),{
method:'POST',
cache:'no-store',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({idToken:token}),
})
if(!res.ok)return {error:'Please sign in again',status:401}
const data=await res.json()
const user=data?.users?.[0]
if(!user||user.disabled||!user.email)return {error:'Please sign in again',status:401}
if(projectId){
const payload=decodeJwtPayload(token)
if(!payload||payload.aud!==projectId||payload.iss!=='https://securetoken.google.com/'+projectId){
return {error:'Invalid Firebase project token',status:401}
}
}
const allowed=adminAllowlist()
if(!allowed.length)return {error:'Set ADMIN_EMAILS in server environment variables to approve admins.',status:403}
if(!allowed.includes(user.email.toLowerCase())){
const {url,serviceKey,ready}=supabaseConfig()
if(!ready||!user.localId)return {error:'Approved admins only',status:403}
const grant=await fetch(url+'/storage/v1/object/authenticated/rsy-messages/config/admins/'+encodeURIComponent(user.localId)+'.json',{
cache:'no-store',headers:{apikey:serviceKey,Authorization:'Bearer '+serviceKey}
})
const record=grant.ok?await grant.json():null
if(record?.uid!==user.localId||record.email!==user.email.toLowerCase())return {error:'Approved admins only',status:403}
if(user.emailVerified!==true)return {error:'Verify your email before signing in as an admin.',needsVerification:true,status:403}
}
return {user}
}

function supabaseConfig(){
const url=process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY
return {url,serviceKey,ready:Boolean(url&&serviceKey)}
}

async function sbCall(path,method='GET',body){
const {url,serviceKey}=supabaseConfig()
const isBlob=typeof Blob!=='undefined'&&body instanceof Blob
const r=await fetch(url+path,{
method,
cache:'no-store',
headers:{
apikey:serviceKey,
Authorization:'Bearer '+serviceKey,
...(body!==undefined?{'Content-Type':isBlob?'image/webp':'application/json'}:{}),
...(method==='PATCH'||method==='DELETE'||(method==='POST'&&path==='/rest/v1/content')?{Prefer:'return=representation'}:{}),
},
body:isBlob?body:body!==undefined?JSON.stringify(body):undefined,
})
const text=await r.text()
const json=text?JSON.parse(text):null
if(!r.ok)throw Error(json?.msg||json?.message||json?.error_description||'Database request failed')
return json
}

async function sbList(table){
let rows=[]
for(let i=0;;i+=500){
const page=await sbCall('/rest/v1/'+table+'?select=*&order='+(table==='content'?'sort_order.asc,created_at.desc,id':'id')+'&limit=500&offset='+i)
rows.push(...page)
if(page.length<500)return rows
}
}

const preview=Date.parse('2026-12-31T00:00:00+05:30')
import {launch} from '../../lib/launch.js'
const end=Date.parse('2027-01-02T00:00:00+05:30')

export async function GET(req){
const params=new URL(req.url).searchParams
if(params.has('launch'))return reply({remaining:Math.max(0,launch-Date.now())})
if(params.has('albumVisibility')){
try{return reply(await albumSettings())}
catch{return reply({error:'Album settings unavailable'},503)}
}
const design=params.get('newYear')
if(!['status','gold','fire'].includes(design))return reply({},404)
const now=Date.now()
const publicOpen=now>=launch&&now<end
let allowed=publicOpen
const auth=req.headers.get('authorization')
if(now>=preview&&now<launch&&auth?.startsWith('Bearer ')){
try{allowed=Boolean((await verifyFirebaseAdmin(auth.slice(7))).user)}
catch{return reply({},503)}
}
if(design==='status'){
const next=[preview,launch,end].find(time=>time>now)
return reply({allowed,publicOpen,refreshIn:next?next-now:null})
}
if(!allowed)return reply({},403)
const bytes=await readFile(path.join(process.cwd(),'artwork',design==='gold'?'gold.png':'fire.png'))
return new Response(bytes,{headers:{'Content-Type':'image/png','Cache-Control':'private, no-store'}})
}

export async function POST(req){
const auth=req.headers.get('authorization')
if(!auth?.startsWith('Bearer '))return reply({error:'Admin login required'},401)
const token=auth.slice(7)

let verified
try{verified=await verifyFirebaseAdmin(token)}
catch{return reply({error:'Could not verify admin session'},401)}
if(verified.error)return reply({error:verified.error,needsVerification:verified.needsVerification},verified.status)

const sb=supabaseConfig()
const contentType=req.headers.get('content-type')||''

if(contentType.includes('multipart/form-data')){
if(!sb.ready)return reply({error:'Connect Supabase env vars to upload images.'},400)
try{
const form=await req.formData()
const file=form.get('file')
if(!file||typeof file==='string'||file.type!=='image/webp'||file.size>2097152){
throw Error('Choose a valid WebP image under 2 MB.')
}
const path='/festival/'+randomUUID()+'.webp'
await sbCall('/storage/v1/object'+path,'POST',file)
return reply({url:sb.url+'/storage/v1/object/public'+path})
}catch(e){return reply({error:e.message},400)}
}

try{
const {action,table,id,row,items}=await req.json()
if(action==='check')return reply({ok:true,email:verified.user.email,live:sb.ready})
if(!sb.ready)return reply({error:'Connect Supabase (NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY) to manage live data.'},400)
if(action==='lastMessage')return reply(await latest())
if(action==='sendMessage')return reply(await publish(row))
if(action==='getCountdown')return reply(await countdownSettings())
if(action==='setCountdown')return reply(await setCountdown(row))
if(action==='getAlbumVisibility')return reply(await albumSettings())
if(action==='setAlbumVisibility')return reply(await setAlbumVisibility(row))
if(action==='getPuzzleVisibility')return reply(await puzzleSettings())
if(action==='setPuzzleVisibility')return reply(await setPuzzleVisibility(row))
if(action==='listPuzzlePlayers')return reply(await listPlayers())
if(action==='deletePuzzlePlayer')return reply(await deletePlayer(row?.player))
if(!['content','settings','donors'].includes(table))throw Error('Invalid table')
if(action==='list')return reply(await sbList(table))
if(action==='reorder'){
if(table!=='content'||!Array.isArray(items)||!items.length||items.length>500)throw Error('Invalid reorder request')
for(const entry of items){
if(!entry||typeof entry.id!=='string'||!/^[0-9a-f-]{36}$/i.test(entry.id)||!Number.isInteger(entry.sort_order)||entry.sort_order<0||entry.sort_order>100000)throw Error('Invalid order entry')
await sbCall('/rest/v1/content?id=eq.'+entry.id,'PATCH',{sort_order:entry.sort_order})
}
return reply(true)
}
if(id&&!/^(1|[0-9a-f-]{36})$/i.test(id))throw Error('Invalid id')
if(table==='settings'&&(id!==1||action!=='save'))throw Error('Invalid settings change')
const url='/rest/v1/'+table+(id?'?id=eq.'+id:'')
let previous=[]
let saved
if(action==='delete'&&id)previous=await sbCall(url,'DELETE')
else if(action==='save'&&row&&!Array.isArray(row)){
if(id&&('image' in row||'logo' in row))previous=await sbCall(url)
saved=await sbCall(url,id?'PATCH':'POST',row)
if(table==='content'&&row.kind==='member'&&!saved?.length)throw Error('Member no longer exists. Reload the list.')
}
else throw Error('Invalid action')
for(const field of ['image','logo']){
const old=previous[0]?.[field]
if(!old||action==='save'&&(!(field in row)||row[field]===old))continue
const prefix=sb.url+'/storage/v1/object/public/festival/'
if(old.startsWith(prefix)&&/^[0-9a-f-]{36}\.webp$/.test(old.slice(prefix.length))){
try{await sbCall('/storage/v1/object/festival','DELETE',{prefixes:[old.slice(prefix.length)]})}
catch{console.warn('Check unused festival image in Storage',old.slice(prefix.length))}
}
}
return reply(saved?.[0]?.kind==='member'?saved[0]:true)
}catch(e){return reply({error:e.message},400)}
}
