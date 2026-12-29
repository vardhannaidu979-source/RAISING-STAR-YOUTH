const unavailable=()=>Response.json({error:'Counts unavailable'},{status:503})

async function database(query,options){
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY
  const response=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+'/rest/v1/usage_visitors'+query,{
    ...options,cache:'no-store',
    headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',
      Prefer:options.method==='HEAD'?'count=exact':'resolution=ignore-duplicates'}
  })
  if(!response.ok)throw Error('Usage request failed')
  return response
}

export async function POST(request){
  if(request.headers.get('content-type')!=='application/json')return new Response(null,{status:415})
  const {mode,visitor}=await request.json().catch(()=>null)||{}
  if(!['web','app'].includes(mode)||typeof visitor!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(visitor))
    return new Response(null,{status:400})
  try{
    await database('',{method:'POST',body:JSON.stringify({mode,visitor})})
    return new Response(null,{status:204})
  }catch{return unavailable()}
}

export async function GET(){
  try{
    const [web,app]=await Promise.all(['web','app'].map(async mode=>{
      const response=await database('?select=mode&limit=1&mode=eq.'+mode,{method:'HEAD'})
      const count=response.headers.get('content-range')?.match(/\/(\d+)$/)
      if(!count)throw Error('Missing count')
      return Number(count[1])
    }))
    return Response.json({web,app},{headers:{'Cache-Control':'no-store'}})
  }catch{return unavailable()}
}
