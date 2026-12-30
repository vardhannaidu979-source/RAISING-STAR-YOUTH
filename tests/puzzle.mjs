import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {campaignState,readVisibility,rounds,shuffle,solved,swap,totalTime,verifyMoves} from '../lib/puzzle.js'
import {GET,POST} from '../app/api/puzzle/route.js'
import {listPlayers,deletePlayer} from '../lib/puzzlePlayers.js'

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
assert.equal(await readVisibility(Response.json({enabled:false})),false)
assert.equal(await readVisibility(Response.json({enabled:true})),true)
assert.equal(await readVisibility(Response.json({error:'Unavailable'},{status:503})),null)
assert.equal(await readVisibility(new Response('invalid')),null)
assert.equal(await readVisibility(Response.json({})),null)
assert.equal(totalTime(62345),'01:02.345')
assert.equal(totalTime(3661002),'1:01:01.002')
const done=[]
for(const [index,level] of levels.entries()){
  assert.equal(campaignState(levels,done,null).level,level)
  done.push(level.id)
  const win=campaignState(levels,done,level.id)
  assert.equal(win.level,level)
  assert.equal(win.next,levels[index+1])
  if(win.next)assert.equal(campaignState(levels,done,win.next.id).index,index+1)
}
assert.equal(new Set(levels.map(p=>p.id)).size,40)
assert.equal(new Set(levels.map(p=>p.scoreId)).size,40)
assert.deepEqual([0,4,5,14,15,24,25,34,35,39].map(i=>levels[i].size),[3,3,4,4,5,5,6,6,7,7])
assert.equal(levels[5].id,'3-g5')
assert.equal(levels[5].scoreId,'4-g5')
assert.equal(rounds([{id:'a',image:'/extra.jpg'}])[5].size,4)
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
const files=new Set()
let visibility=null
global.fetch=async (path,options)=>{
  if(path.endsWith('/config/puzzle.json'))return Response.json(visibility)
  if(path.endsWith('/list/rsy-usage')){
    const {prefix,limit,offset}=JSON.parse(options.body)
    const names=new Set([...files].filter(p=>p.startsWith(prefix)).map(p=>p.slice(prefix.length).split('/')[0]))
    return Response.json([...names].sort().slice(offset,offset+limit).map(name=>({name})))
  }
  if(options.method==='DELETE'){
    for(const file of JSON.parse(options.body).prefixes)files.delete(file)
    return Response.json([])
  }
  const name=path.split('/rsy-usage/')[1]
  if(options.method==='GET')return Response.json({}, {status:files.has(name)?200:404})
  files.add(name)
  return Response.json({})
}
const url='http://localhost/api/puzzle?id=3-g0'
const post=body=>POST(new Request(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}))
let now=Date.parse('2026-12-30T18:29:30Z')
Date.now=()=>now
async function play(player,ms,id='3-g0'){
  const body={player,id}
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
assert.equal((await (await post({...player,id:levels.at(-1).scoreId})).json()).tiles.length,49)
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
await play('Second-ABCDEG',4000)
const registered=await listPlayers()
assert.deepEqual(registered.map(p=>p.count),[1,3])
const overall=async()=> (await GET(new Request('http://localhost/api/puzzle?id=overall'))).json()
await play('Second-ABCDEG',11000,'3-g1')
let board=await overall()
assert.deepEqual(board.top,[{player:'Second-ABCDEG',levels:2,ms:15000},{player:player.player,levels:1,ms:3000}])
await play(player.player,8000,'3-g1')
board=await overall()
assert.deepEqual(board.top[0],{player:player.player,levels:2,ms:11000})
assert.deepEqual(board.daily,{player:'Second-ABCDEG',levels:2,ms:15000})
await assert.rejects(deletePlayer('../'))
await deletePlayer('Second-ABCDEG')
assert.deepEqual(await listPlayers(),[{player:player.player,count:2,levels:2,ms:11000}])
assert.deepEqual((await overall()).top,[board.top[0]])
assert.equal((await post({...player,player:'Second-ABCDEG'})).status,410)
assert.equal((await post(player)).status,200)
const remaining=await (await GET(new Request(url))).json()
assert.deepEqual(remaining.top,[scores.top[0]])
assert.equal(remaining.daily,null)
console.log('Puzzle rounds, move verification, rankings and IST rollover passed')
