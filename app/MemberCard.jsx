'use client'
import {useEffect,useRef,useState} from 'react'
import {getGaneshFestival} from '../lib/festival'
import {drawMemberCard} from '../lib/memberCard'

const cache=new Map()
function loadImg(src){
if(!src)return Promise.resolve(null)
if(!cache.has(src))cache.set(src,new Promise((ok,bad)=>{
const img=new Image()
img.crossOrigin='anonymous'
img.onload=()=>ok(img)
img.onerror=()=>{cache.delete(src);bad(Error('Image unavailable'))}
img.src=src
}))
return cache.get(src)
}

export default function MemberCard({member,order,te:siteTe,onClose}){
const [cardTe,setCardTe]=useState(siteTe)
const [ready,setReady]=useState(false)
const [err,setErr]=useState('')
const canvas=useRef(null)
const festYear=getGaneshFestival().year

const rawName=(cardTe&&member.title_te)||member.title||'Member'
const rawRole=(cardTe&&member.detail_te)||member.detail||(cardTe?'కమిటీ సభ్యులు':'Committee Member')
const memberCode=`RSY-${festYear}-${String(order).padStart(3,'0')}`

useEffect(()=>{
const onKey=e=>{if(e.key==='Escape')onClose()}
window.addEventListener('keydown',onKey)
return()=>window.removeEventListener('keydown',onKey)
},[onClose])

useEffect(()=>{
let active=true
setReady(false);setErr('')
const photoSrc=member.image||null

Promise.all([
loadImg('/member-frame-2027.webp'),
loadImg(photoSrc),
document.fonts.load('700 30px "Noto Sans Telugu"',rawName+rawRole).catch(()=>null),
]).then(([frame,photo])=>{
if(!active||!canvas.current)return
drawMemberCard(canvas.current,{frame,photo,name:rawName,role:rawRole,code:memberCode,year:festYear})
setReady(true)
}).catch(e=>{
if(active)setErr(e.message||'Could not generate ID card.')
})
return()=>{active=false}
},[member,order,cardTe,festYear,rawName,rawRole,memberCode])

async function exportCard(share){
try{
const blob=await new Promise(ok=>canvas.current.toBlob(ok,'image/png'))
const safe=(member.title||'member').replace(/[^a-z0-9]+/gi,'-').toLowerCase()
const file=new File([blob],`RSY-ID-${safe}-${festYear}.png`,{type:'image/png'})
if(share&&navigator.canShare?.({files:[file]})){
await navigator.share({files:[file],title:`${member.title} • Raising Star Youth ID Card`})
return
}
if(share)setErr(siteTe?'షేర్ అందుబాటులో లేదు. PNG డౌన్‌లోడ్ అయింది.':'Sharing not supported on this device — PNG downloaded instead.')
const a=document.createElement('a')
a.href=URL.createObjectURL(file)
a.download=file.name
a.click()
setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}catch(e){
if(e.name!=='AbortError')setErr(e.message)
}
}

return <div className="idModal" role="dialog" aria-modal="true" aria-label="Member ID Card" onClick={onClose}>
<div className="idModalBox" onClick={e=>e.stopPropagation()}>
<div className="idModalHead">
<div>
<h3>🪪 {siteTe?'సభ్యుల ID కార్డ్':'Member ID Card'}</h3>
<p className="idModalSub">{memberCode} • 2160 × 3840 (9:16)</p>
</div>
<button type="button" className="idCloseBtn" aria-label="Close" onClick={onClose}>×</button>
</div>

<div className="idPreviewStage">
{!ready&&!err&&<div className="idLoading">{siteTe?'తయారవుతోంది…':'Generating ID card…'}</div>}
<canvas ref={canvas} className="idCanvas" aria-label={rawName+" • "+rawRole+" • "+memberCode} style={{opacity:ready?1:.25}}/>
</div>

<div className="idControls">
<div className="idLanguageRow">
<button type="button" className="idLangToggle" onClick={()=>setCardTe(!cardTe)}>{cardTe?'English':'తెలుగు'}</button>
</div>
<div className="idActionRow">
<button type="button" className="btn btnGold" disabled={!ready} onClick={()=>exportCard(false)}>⬇ {siteTe?'డౌన్‌లోడ్ ID కార్డ్':'Download ID Card (PNG)'}</button>
<button type="button" className="btn btnSoft" disabled={!ready} onClick={()=>exportCard(true)}>↗ {siteTe?'WhatsApp లో షేర్':'Share Status'}</button>
</div>
{err&&<div className="alert alertInfo" style={{margin:0}}>{err}</div>}
</div>
</div>
</div>
}
