import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {rounds,shuffle,solved,swap,verifyMoves} from '../lib/puzzle.js'
import {GET,POST} from '../app/api/puzzle/route.js'

function solve(tiles){
  const moves=[]
  for(let i=0;i<tiles.length;i++){
    if(tiles[i]===i)continue
    const j=tiles.indexOf(i)
    moves.push([i,j])
    tiles=swap(tiles,i,j)
  }
  return moves
}

const levels=rounds([])
assert.equal(new Set(levels.map(p=>p.id)).size,40)
for(const level of levels){
  assert(existsSync('public'+level.image))
  const tiles=shuffle(level.size)
  assert(!solved(tiles))
  assert.equal(tiles.length,level.size**2)
  assert(verifyMoves(tiles,solve(tiles)))
  assert(!verifyMoves(tiles,[[0,tiles.length]]))
}
assert.equal(rounds([{id:'a',image:'/extra.jpg'}]).length,44)
process.env.SUPABASE_SERVICE_ROLE_KEY='test'
process.env.NEXT_PUBLIC_SUPABASE_URL='https://example.invalid'
const files=[]
let visibility=null
global.fetch=async path=>{
  if(path.endsWith('/config/puzzle.json'))return Response.json(visibility)
  if(path.endsWith('/list/rsy-usage'))return Response.json(files.sort().map(name=>({name})))
  files.push(path.split('/').pop())
  return Response.json({})
}
const url='http://localhost/api/puzzle?id=3-g0'
const post=body=>POST(new Request(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}))
let now=Date.parse('2026-12-30T18:29:30Z')
Date.now=()=>now
async function play(player,ms){
  const body={player,id:'3-g0'}
  const {tiles,token}=await (await post(body)).json()
  const result={...body,ms,token,moves:solve(tiles)}
  assert.equal((await post(result)).status,400)
  now+=5000+ms
  assert.equal((await post({...result,moves:[]})).status,400)
  assert.equal((await post(result)).status,200)
}
await play('First-ABCDEF',3000)
now+=60000
await play('Second-ABCDEG',9000)
await play('Second-ABCDEG',6000)
const scores=await (await GET(new Request(url))).json()
assert.deepEqual(scores.top.map(s=>s.ms),[3000,6000])
assert.equal(scores.daily.ms,6000)
const settings=()=>GET(new Request('http://localhost/api/puzzle?visibility=1'))
assert.equal((await (await settings()).json()).enabled,true)
const player={player:'First-ABCDEF',id:'3-g0'}
const run=await (await post(player)).json()
now+=8000
visibility={enabled:false}
assert.equal((await (await settings()).json()).enabled,false)
assert.equal((await post(player)).status,403)
assert.equal((await post({...player,token:run.token,ms:3000,moves:solve(run.tiles)})).status,403)
assert.equal((await GET(new Request(url))).status,403)
visibility={enabled:true}
assert.equal((await post(player)).status,200)
assert.deepEqual(await (await GET(new Request(url))).json(),scores)
console.log('Puzzle rounds, move verification, rankings and IST rollover passed')
