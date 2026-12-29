import {drawMemberCard} from './lib/memberCard.js'
﻿import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {call} from './lib/db.js'
import {getGaneshFestival} from './lib/festival.js'
import sharp from 'sharp'

const year=getGaneshFestival().year
const members=[]
for (;;) {
  const page=await call('/rest/v1/content?kind=eq.member&select=title,detail,image,sort_order&order=sort_order.asc,created_at.desc,id&limit=500&offset='+members.length)
  members.push(...page)
  if(page.length<500) break
}
if(!members.length) throw Error('No registered members returned')
members.sort((a,b)=>(a.sort_order??999999)-(b.sort_order??999999)||String(a.title||'').localeCompare(String(b.title||'')))
const roster=[]
for(const [index,m] of members.entries()){
  const code='RSY-'+year+'-'+String(index+1).padStart(3,'0')
  let photo=null
  if(m.image){
    if(new URL(m.image).origin!==new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin) throw Error('Unexpected photo host for '+code)
    const response=await fetch(m.image,{redirect:'error'})
    if(!response.ok) throw Error('Photo unavailable for '+code)
    const bytes=Buffer.from(await response.arrayBuffer())
    const {format}=await sharp(bytes).metadata()
    if(!['jpeg','webp','png'].includes(format)) throw Error('Unexpected photo format')
    photo='data:image/'+format+';base64,'+bytes.toString('base64')
  }
  roster.push({title:m.title,role:m.detail||'Committee Member',code,photo})
}
const html=readFileSync('RSY-Cards.html','utf8')
  .replace('/*ROSTER*/[]',()=>JSON.stringify(roster).replaceAll('<','\\u003c'))
  .replace('/*RENDERER*/',()=>drawMemberCard.toString())
  .replace('public/member-frame-2027.webp','data:image/webp;base64,'+readFileSync('public/member-frame-2027.webp').toString('base64'))
new Function(html.split('<script>')[1].split('</script>')[0])
mkdirSync('outputs',{recursive:true})
writeFileSync('outputs/RSY-Members.html',html)
console.log(year,roster.length,'cards',roster.filter(m=>m.photo).length,'photos')
