import {latest,publicKey,subscribe} from '../../../lib/messages.js'

export async function GET(request){
  try{
    const value=new URL(request.url).searchParams.has('key')?{key:await publicKey()}:await latest()
    return Response.json(value,{headers:{'Cache-Control':'no-store'}})
  }catch{return new Response(null,{status:503})}
}

export async function POST(request){
  if(request.headers.get('content-type')!=='application/json')return new Response(null,{status:415})
  try{
    await subscribe(await request.json())
    return new Response(null,{status:204})
  }catch{return new Response(null,{status:400})}
}
