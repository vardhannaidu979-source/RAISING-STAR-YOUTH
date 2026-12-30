import {createHash} from 'node:crypto'

export const validPlayer=player=>typeof player==='string'&&/^.{1,20}-[A-Z0-9]{6,7}$/u.test(player)
const encode=player=>Buffer.from(player).toString('hex')
const removedPath=player=>'removed/'+createHash('sha256').update(player).digest('hex')

async function request(path,method,body){
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY
  const response=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+'/storage/v1/object/'+path,{
    method,cache:'no-store',signal:AbortSignal.timeout(8000),
    headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':body==='1'?'text/plain':'application/json',
      ...(body==='1'&&{'x-upsert':'true'})},
    body:body==='1'?body:JSON.stringify(body)
  })
  if(response.ok)return method==='GET'?true:response.json()
  const result=await response.json()
  if(method==='GET'&&(response.status===404||result.code==='NoSuchKey'||String(result.statusCode)==='404'))return false
  if(body==='1'&&(result.error==='Duplicate'||result.code==='Duplicate'))return
  throw Error('Puzzle storage unavailable')
}

export const playerRemoved=player=>request('authenticated/rsy-usage/'+removedPath(player),'GET')
export const recordPlayer=player=>request('rsy-usage/players/'+encode(player),'POST','1')

async function list(prefix){
  const rows=[]
  for(let offset=0;;offset+=1000){
    const page=await request('list/rsy-usage','POST',{prefix,offset,limit:1000,sortBy:{column:'name',order:'asc'}})
    rows.push(...page)
    if(page.length<1000)return rows
  }
}

async function inventory(today){
  const players=new Map()
  function add(encoded,path,level){
    if(!/^[a-f0-9]+$/.test(encoded))return
    const player=Buffer.from(encoded,'hex').toString()
    if(!validPlayer(player)||encode(player)!==encoded)return
    const entry=players.get(player)||{player,count:0,paths:[],best:new Map(),daily:new Map()}
    if(!today)entry.paths.push(path)
    if(level){
      entry.count++
      const [time,date]=path.split('/').pop().split('_')
      const ms=Number(time)
      if(Number.isSafeInteger(ms)&&ms>0){
        entry.best.set(level,Math.min(entry.best.get(level)??Infinity,ms))
        if(date===today)entry.daily.set(level,Math.min(entry.daily.get(level)??Infinity,ms))
      }
    }
    players.set(player,entry)
  }
  const [ids,folders]=await Promise.all([today?[]:list('players/'),list('puzzles/')])
  for(const {name} of ids)add(name,'players/'+name,false)
  // Include scores created before playing IDs were recorded separately.
  const queue=folders.filter(({name})=>/^[3-7]-[a-z0-9-]+$/i.test(name))
  async function scan(){
    while(queue.length){
      const level=queue.pop().name
      const prefix='puzzles/'+level+'/'
      for(const {name} of await list(prefix)){
        if(/^[\da-f_-]+$/i.test(name))add(name.split('_')[3],prefix+name,level)
      }
    }
  }
  await Promise.all(Array.from({length:5},scan))
  return players
}

function totals(player,best){
  return {player,levels:best.size,ms:[...best.values()].reduce((sum,time)=>sum+time,0)}
}
const compare=(a,b)=>b.levels-a.levels||a.ms-b.ms||a.player.localeCompare(b.player)

export async function overallScores(today){
  const entries=[...(await inventory(today)).values()]
  const top=entries.filter(p=>p.best.size).map(p=>totals(p.player,p.best)).sort(compare)
  const daily=entries.filter(p=>p.daily.size).map(p=>totals(p.player,p.daily)).sort(compare)[0]??null
  return {top,daily}
}

export async function listPlayers(){
  return [...(await inventory()).values()].map(({player,count,best})=>({...totals(player,best),count})).sort(compare)
}

export async function deletePlayer(player){
  if(!validPlayer(player))throw Error('Invalid playing ID.')
  const entry=(await inventory()).get(player)
  if(!entry)throw Error('Player not found. Refresh the list.')
  await request('rsy-usage/'+removedPath(player),'POST','1')
  for(let i=0;i<entry.paths.length;i+=100){
    await request('rsy-usage','DELETE',{prefixes:entry.paths.slice(i,i+100)})
  }
  return {ok:true}
}
