const root=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export const live=!!(root&&key)
export async function call(path,token,method='GET',body){
const file=typeof Blob!=='undefined'&&body instanceof Blob
const r=await fetch(root+path,{method,cache:'no-store',headers:{apikey:key,...token&&{Authorization:'Bearer '+token},...body&&{'Content-Type':file?'image/webp':'application/json'},...method==='PATCH'||method==='DELETE'?{Prefer:'return=representation'}:{}},body:file?body:body!==undefined?JSON.stringify(body):undefined})
const data=await r.text(),j=data?JSON.parse(data):null
if(!r.ok)throw Error(j?.msg||j?.message||j?.error_description||'Request failed')
return j
}
export async function list(table,token){
let rows=[]
for(let i=0;;i+=500){
let page=await call('/rest/v1/'+table+'?select=*&order='+(table==='supporters'?'name,amount':table==='content'?'sort_order.asc,created_at.desc,id':'id')+'&limit=500&offset='+i,token)
rows.push(...page)
if(page.length<500)return rows
}}
export async function upload(file,token){
let c=file
if(!(file instanceof HTMLCanvasElement)){
c=document.createElement('canvas')
const img=await createImageBitmap(file),ratio=Math.min(1,1600/Math.max(img.width,img.height))
c.width=Math.max(1,img.width*ratio);c.height=Math.max(1,img.height*ratio);c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
}
const blob=await new Promise(ok=>c.toBlob(ok,'image/webp',.82))
if(!blob||blob.type!=='image/webp'||blob.size>2097152)throw Error('Choose a smaller picture or use Chrome.')
const form=new FormData()
form.append('file',blob,'image.webp')
const res=await fetch('/api',{method:'POST',headers:{Authorization:'Bearer '+token},body:form})
const data=await res.json()
if(!res.ok)throw Error(data.error||'Upload failed')
return data.url
}
