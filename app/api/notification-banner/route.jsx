import {ImageResponse} from 'next/og'
import {readFile} from 'node:fs/promises'
import path from 'node:path'

const colours={ruby:'#a71b40',ocean:'#0868ae',violet:'#773abb',emerald:'#04725b'}

export async function GET(request){
  const theme=new URL(request.url).searchParams.get('theme')
  if(!Object.hasOwn(colours,theme))return new Response(null,{status:404})
  const logo=await readFile(path.join(process.cwd(),'public','rsy-round-192.png'))
  return new ImageResponse(
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',width:'100%',height:'100%',backgroundImage:'linear-gradient(120deg,'+colours[theme]+',#160e23)',borderBottom:'8px solid #efbe66'}}>
      <img src={'data:image/png;base64,'+logo.toString('base64')} width={144} height={144} alt=""/>
      <div style={{display:'flex',flexDirection:'column',marginLeft:28,color:'white',fontSize:48,fontWeight:700}}>
        Raising Star Youth
        <span style={{color:'#ffdc88',fontSize:24,letterSpacing:6,marginTop:8}}>JAGGAYYAPETA</span>
      </div>
    </div>,{width:800,height:260,headers:{'Cache-Control':'public, max-age=86400'}}
  )
}
