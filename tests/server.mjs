import assert from 'node:assert/strict'
import {POST} from '../app/api/route.js'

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
global.fetch=async url=>{
if(url.includes('identitytoolkit.googleapis.com')){
return Response.json(lookupOk?{users:[lookupUser]}:{error:{message:'INVALID_ID_TOKEN'}},{status:lookupOk?200:400})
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
// 6. Data operation without Supabase configured -> 400
assert.equal(await callApi(validToken,{action:'list',table:'donors'}),400)
// 7. With Supabase configured: invalid table -> 400, valid settings save -> 200
process.env.NEXT_PUBLIC_SUPABASE_URL='https://mock.invalid'
process.env.SUPABASE_SERVICE_ROLE_KEY='test-service-key'
assert.equal(await callApi(validToken,{action:'save',table:'admins',row:{}}),400)
assert.equal(await callApi(validToken,{action:'save',table:'settings',id:1,row:{logo:'sample'}}),200)
// 8. Reorder validation: invalid id -> 400, valid UUIDs -> 200
assert.equal(await callApi(validToken,{action:'reorder',table:'content',items:[{id:'bad',sort_order:1}]}),400)
assert.equal(await callApi(validToken,{action:'reorder',table:'content',items:[{id:'11111111-1111-4111-8111-111111111111',sort_order:1},{id:'22222222-2222-4222-8222-222222222222',sort_order:2}]}),200)

console.log('Server checks passed')
