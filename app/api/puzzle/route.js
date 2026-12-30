import {createHmac,randomUUID} from 'node:crypto'
import {shuffle,verifyMoves} from '../../../lib/puzzle.js'
import {puzzleSettings} from '../../../lib/messages.js'
import {validPlayer,playerRemoved,recordPlayer,overallScores} from '../../../lib/puzzlePlayers.js'

const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const unavailable=()=>reply({error:'Rankings unavailable'},503)
const invalid=()=>reply({error:'Invalid round'},400)
const hidden=()=>reply({error:'Puzzle hidden'},403)
const valid=id=>typeof id==='string'&&/^[3-7]-(g[0-9]|[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/i.test(id)
const sign=data=>createHmac('sha256',process.env.SUPABASE_SERVICE_ROLE_KEY).update('puzzle-v1:'+data).digest('hex')
const day=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)

async function storage(path,body){
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY
  const listing=path==='list/rsy-usage'
  const response=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+'/storage/v1/object/'+path,{
    method:'POST',cache:'no-store',signal:AbortSignal.timeout(8000),
    headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':listing?'application/json':'text/plain'},
    body:listing?JSON.stringify(body):'1'
  })
  const result=await response.json()
  if(!response.ok&&result.error!=='Duplicate'&&result.code!=='Duplicate')throw Error('Storage unavailable')
  return result
}

export async function POST(request){
  if(request.headers.get('content-type')!=='application/json'||Number(request.headers.get('content-length'))>65536)return invalid()
  const {id,player,token,moves,ms}=await request.json().catch(()=>null)||{}
  if(!valid(id)||!validPlayer(player))return invalid()
  if(!process.env.SUPABASE_SERVICE_ROLE_KEY)return unavailable()
  try{
    if(!(await puzzleSettings()).enabled)return hidden()
    if(await playerRemoved(player))return reply({error:'Playing ID removed'},410)
    if(!token)await recordPlayer(player)
  }catch{return unavailable()}
  if(!token){
    const tiles=shuffle(Number(id[0]))
    const payload=JSON.stringify({id,player,tiles,start:Date.now()+5000,nonce:randomUUID()})
    return reply({tiles,token:sign(payload)+payload})
  }
  if(typeof token!=='string'||token.length>1024||sign(token.slice(64))!==token.slice(0,64))return invalid()
  const run=JSON.parse(token.slice(64))
  const elapsed=Date.now()-run.start
  if(run.id!==id||run.player!==player||!Number.isInteger(ms)||ms<500||ms>86400000||
    elapsed<ms-100||elapsed>ms+15000||!verifyMoves(run.tiles,moves))return invalid()
  // Fixed-width times sort fastest first. The nickname is encoded for object paths.
  const name=[String(ms).padStart(8,'0'),day(),moves.length,Buffer.from(player).toString('hex'),run.nonce].join('_')
  try{
    await storage('rsy-usage/puzzles/'+id+'/'+name)
    return reply({ok:true})
  }catch{return unavailable()}
}

export async function GET(request){
  const params=new URL(request.url).searchParams
  const id=params.get('id')
  try{
    const settings=await puzzleSettings()
    if(params.get('visibility')==='1')return reply(settings)
    if(!settings.enabled)return hidden()
    if(id==='overall')return reply(await overallScores(day()))
  }catch{return unavailable()}
  if(!valid(id))return invalid()
  const best=new Map()
  const today=day()
  let daily=null
  try{
    for(let offset=0;;offset+=1000){
      const rows=await storage('list/rsy-usage',{prefix:'puzzles/'+id+'/',limit:1000,offset,sortBy:{column:'name',order:'asc'}})
      for(const row of rows){
        const [time,date,moves,encoded]=row.name.split('_')
        const player=Buffer.from(encoded,'hex').toString()
        const score={player,ms:Number(time),moves:Number(moves)}
        if(!best.has(player)||best.get(player).ms>score.ms)best.set(player,score)
        if(date===today&&(!daily||daily.ms>score.ms))daily=score
      }
      if(rows.length<1000)break
    }
    return reply({top:[...best.values()].sort((a,b)=>a.ms-b.ms),daily})
  }catch{return unavailable()}
}
