import assert from 'node:assert/strict'
import {GET,POST} from '../app/api/route.js'
import {GET as messages,POST as subscribe} from '../app/api/messages/route.js'
import {countdownMessage,runCountdown} from '../lib/messages.js'

const projectId='raising-star-youth'
const makeJwt=payload=>'e30.'+Buffer.from(JSON.stringify(payload)).toString('base64url')+'.sig'
const validToken=makeJwt({aud:projectId,iss:'https://securetoken.google.com/'+projectId,sub:'uid1'})

process.env.NEXT_PUBLIC_FIREBASE_API_KEY='test-key'
process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID=projectId
process.env.ADMIN_EMAILS=''
delete process.env.NEXT_PUBLIC_SUPABASE_URL
delete process.env.SUPABASE_SERVICE_ROLE_KEY

let lookupUser={email:'admin@example.com',disabled:false}
let lookupOk=true
let stored,setting,claimed,puzzle,albums
global.fetch=async (url,options)=>{
if(url.includes('identitytoolkit.googleapis.com')){
return Response.json(lookupOk?{users:[lookupUser]}:{error:{message:'INVALID_ID_TOKEN'}},{status:lookupOk?200:400})
}
if(url.includes('/config/admins/'))return Response.json({uid:'extra',email:'extra@example.com'})
if(url.endsWith('/latest.json')){
  if(options.method==='POST')stored=JSON.parse(options.body)
  return Response.json(stored||null)
}
if(url.endsWith('/config/vapid.json'))return Response.json({publicKey:'public',privateKey:'private'})
if(url.endsWith('/config/albums.json')){
  if(options.method==='POST')albums=JSON.parse(options.body)
  return Response.json(albums||null)
}
if(url.endsWith('/config/puzzle.json')){
  if(options.method==='POST')puzzle=JSON.parse(options.body)
  return Response.json(puzzle||null)
}
if(url.endsWith('/config/countdown.json')){
  if(options.method==='POST')setting=JSON.parse(options.body)
  return Response.json(setting||null)
}
if(url.includes('/days/countdown-')){
  assert.equal(options.headers['x-upsert'],'false')
  if(claimed===url)return Response.json({code:'Duplicate'},{status:409})
  claimed=url
  return Response.json({ok:true})
}
return Response.json([])
}

const callApi=async(token,body)=>(await POST(new Request('https://mock.invalid/api',{
method:'POST',
headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
body:JSON.stringify(body),
}))).status

// 1. Missing token -> 401
assert.equal(await callApi(false,{action:'check'}),401)
// 2. Invalid token -> 401
lookupOk=false
assert.equal(await callApi(validToken,{action:'check'}),401)
lookupOk=true
// 3. Empty ADMIN_EMAILS fails closed -> 403
assert.equal(await callApi(validToken,{action:'check'}),403)
// 4. Unapproved email -> 403
process.env.ADMIN_EMAILS='owner@example.com'
assert.equal(await callApi(validToken,{action:'check'}),403)
// 5. Approved email check succeeds even without Supabase -> 200
lookupUser={email:'owner@example.com',disabled:false}
assert.equal(await callApi(validToken,{action:'check'}),200)

const realNow=Date.now
try{
  for(const [instant,member,admin] of [
    ['2026-12-30T23:59:59',false,false],
    ['2026-12-31T00:00:00',false,true],
    ['2026-12-31T23:59:59',false,true],
    ['2027-01-01T00:00:00',true,true],
    ['2027-01-01T23:59:59',true,true],
    ['2027-01-02T00:00:00',false,false]
  ]){
    Date.now=()=>Date.parse(instant+'+05:30')
    for(const [headers,allowed] of [[{},member],[{Authorization:'Bearer '+validToken},admin]]){
      const poster=key=>GET(new Request('https://example.com/api?newYear='+key,{headers}))
      const status=await (await poster('status')).json()
      assert.equal(status.allowed,allowed)
      assert.equal(status.publicOpen,member)
      for(const key of ['gold','fire'])assert.equal((await poster(key)).status,allowed?200:403)
    }
  }
}finally{Date.now=realNow}
// 6. Data operation without Supabase configured -> 400
assert.equal(await callApi(validToken,{action:'list',table:'donors'}),400)
// 7. With Supabase configured: invalid table -> 400, valid settings save -> 200
process.env.NEXT_PUBLIC_SUPABASE_URL='https://mock.invalid'
process.env.SUPABASE_SERVICE_ROLE_KEY='test-service-key'
const hideAlbums={action:'setAlbumVisibility',row:{enabled:false}}
const albumStatus=async()=> (await GET(new Request('https://example.com/api?albumVisibility=1'))).json()
assert.deepEqual(await albumStatus(),{enabled:true})
assert.equal(await callApi(false,hideAlbums),401)
const hide={action:'setPuzzleVisibility',row:{enabled:false}}
assert.equal(await callApi(false,hide),401)
lookupUser.email='visitor@example.com'
assert.equal(await callApi(validToken,{action:'listPuzzlePlayers'}),403)
assert.equal(await callApi(validToken,{action:'deletePuzzlePlayer',row:{player:'First-ABCDEF'}}),403)
assert.equal(await callApi(validToken,hideAlbums),403)
assert.equal(await callApi(validToken,hide),403)
lookupUser.email='owner@example.com'
assert.equal(await callApi(validToken,{...hide,row:{enabled:'false'}}),400)
assert.equal(await callApi(validToken,hide),200)
assert.equal(puzzle.enabled,false)
assert.equal(await callApi(validToken,{action:'getPuzzleVisibility'}),200)
assert.equal(await callApi(validToken,{...hide,row:{enabled:true}}),200)
assert.equal(puzzle.enabled,true)
assert.equal(await callApi(validToken,{...hideAlbums,row:{enabled:'false'}}),400)
assert.equal(await callApi(validToken,hideAlbums),200)
assert.deepEqual(await albumStatus(),{enabled:false})
assert.equal(puzzle.enabled,true)
assert.equal(await callApi(validToken,{action:'getAlbumVisibility'}),200)
assert.equal(await callApi(validToken,{...hideAlbums,row:{enabled:true}}),200)
assert.deepEqual(await albumStatus(),{enabled:true})
assert.equal(await callApi(validToken,{action:'save',table:'admins',row:{}}),400)
assert.equal(await callApi(validToken,{action:'save',table:'settings',id:1,row:{logo:'sample'}}),200)
// 8. Reorder validation: invalid id -> 400, valid UUIDs -> 200
assert.equal(await callApi(validToken,{action:'reorder',table:'content',items:[{id:'bad',sort_order:1}]}),400)
assert.equal(await callApi(validToken,{action:'reorder',table:'content',items:[{id:'11111111-1111-4111-8111-111111111111',sort_order:1},{id:'22222222-2222-4222-8222-222222222222',sort_order:2}]}),200)

const send={action:'sendMessage',row:{title:'Festival',body:'First message'}}
assert.equal(await callApi(false,send),401)
lookupUser.email='unapproved@example.com'
assert.equal(await callApi(validToken,send),403)
lookupUser.email='owner@example.com'
assert.equal(await callApi(validToken,{...send,row:{title:'Title',body:'  '}}),400)
assert.equal(stored,undefined)
assert.equal(await callApi(validToken,send),200)
const first=stored.id
assert.equal(await callApi(validToken,{...send,row:{...send.row,theme:'invalid'}}),400)
send.row.theme='ocean'
send.row.effect='rise'
send.row.body='Edited message'
assert.equal(await callApi(validToken,send),200)
assert.equal(stored.marker,'🔵')
assert.equal(stored.effect,undefined)
assert.notEqual(stored.id,first)
const url='https://mock.invalid/api/messages'
assert.equal(await (await messages(new Request(url))).json(),null)
assert.equal(await callApi(false,{action:'lastMessage'}),401)
assert.equal(await callApi(validToken,{action:'lastMessage'}),200)
assert.deepEqual(await (await messages(new Request(url+'?key'))).json(),{key:'public'})
assert.equal((await subscribe(new Request(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(send)}))).status,400)
const morning=Date.parse('2027-09-03T04:00:00Z')
assert.equal(countdownMessage(morning).body,'1 day to Vinayaka Chavithi!')
assert.equal(countdownMessage(Date.parse('2027-09-03T18:30:00Z')).body,'Happy Vinayaka Chavithi!')
const toggle={action:'setCountdown',row:{enabled:false}}
assert.equal(await callApi(false,toggle),401)
assert.equal(await callApi(validToken,toggle),200)
assert.equal((await runCountdown(morning)).skipped,true)
toggle.row.enabled=true
assert.equal(await callApi(validToken,toggle),200)
assert.equal((await runCountdown(morning-1)).skipped,true)
assert.equal((await runCountdown(morning)).accepted,0)
assert.equal((await runCountdown(morning)).skipped,true)
assert.equal(stored.body,'Edited message')
lookupUser={email:'extra@example.com',localId:'extra',emailVerified:false}
assert.equal(await callApi(validToken,{action:'check'}),403)
lookupUser.emailVerified=true
assert.equal(await callApi(validToken,{action:'check'}),200)
lookupUser.localId='different'
assert.equal(await callApi(validToken,{action:'check'}),403)
lookupUser.localId='extra'
lookupUser.email='different@example.com'
assert.equal(await callApi(validToken,{action:'check'}),403)
console.log('Server checks passed')
