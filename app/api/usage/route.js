const unavailable=()=>Response.json({error:'Counts unavailable'},{status:503})

async function storage(path,body,upload=false){
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY
  const response=await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL+'/storage/v1/object/'+path,{
    method:'POST',cache:'no-store',body,
    headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':upload?'text/plain':'application/json'}
  })
  if(!response.ok){
    const error=await response.json()
    if(upload&&(error.error==='Duplicate'||error.code==='Duplicate'))return
    throw Error('Usage request failed')
  }
  return response.json()
}

export async function POST(request){
  if(request.headers.get('content-type')!=='application/json')return new Response(null,{status:415})
  const {mode,visitor}=await request.json().catch(()=>null)||{}
  if(!['web','app'].includes(mode)||typeof visitor!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(visitor))
    return new Response(null,{status:400})
  try{
    await storage('rsy-usage/'+mode+'/'+visitor.toLowerCase(),'1',true)
    return new Response(null,{status:204})
  }catch{return unavailable()}
}

async function count(prefix){
  const limit=1000
  for(let offset=0;;offset+=limit){
    const rows=await storage('list/rsy-usage',JSON.stringify({prefix:prefix+'/',limit,offset,sortBy:{column:'name',order:'asc'}}))
    if(!Array.isArray(rows))throw Error('Invalid listing')
    if(rows.length<limit)return offset+rows.length
  }
}

export async function GET(){
  try{
    const [web,app]=await Promise.all([count('web'),count('app')])
    return Response.json({web,app},{headers:{'Cache-Control':'no-store'}})
  }catch{return unavailable()}
}
