'use client'
import {useEffect,useRef,useState} from 'react'
import {getGaneshFestival} from '../lib/festival'
import handwriting from '../public/rsy-caption.png'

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

function drawMemberCard(canvas,{logo,photo,caption,name,role,code,year}){
  // Center the 380-unit artwork on a 432 x 768 portrait canvas.
  canvas.width=1080
  canvas.height=1920
  const g=canvas.getContext('2d')
  g.scale(2.5,2.5)
  g.translate(26,0)
  g.imageSmoothingQuality='high'
  g.textAlign='center'
  g.textBaseline='middle'

  function label(text,y,font,color,width=338){
    g.font=font
    g.fillStyle=color
    g.fillText(text,190,y,width)
  }
  function portrait(image,y,radius,border){
    g.save()
    g.beginPath()
    g.arc(190,y,radius,0,Math.PI*2)
    g.fillStyle='#370921'
    g.fill()
    g.strokeStyle='#ffd578'
    g.lineWidth=border*2
    g.stroke()
    g.clip()
    if(image){
      const w=image.naturalWidth,h=image.naturalHeight,side=Math.min(w,h)
      g.drawImage(image,(w-side)/2,(h-side)/2,side,side,190-radius,y-radius,2*radius,2*radius)
    }else{
      const initials=name.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join('')
      label(initials.toUpperCase(),y,'bold 76px Georgia, "Noto Sans Telugu", serif','#ffe096',190)
    }
    g.restore()
  }

  const bg=g.createRadialGradient(190,340,0,190,340,500)
  bg.addColorStop(0,'#ff7521')
  bg.addColorStop(.34,'#ae0928')
  bg.addColorStop(.62,'#450419')
  bg.addColorStop(1,'#170613')
  g.fillStyle=bg
  g.fillRect(-26,0,432,768)
  g.save()
  g.translate(190,345)
  const rays=g.createRadialGradient(0,0,100,0,0,345)
  rays.addColorStop(0,'rgba(255,206,89,.13)')
  rays.addColorStop(1,'rgba(255,206,89,0)')
  g.fillStyle=rays
  for(let i=0;i<36;i++){
    g.rotate(Math.PI/18)
    g.beginPath()
    g.moveTo(0,0)
    g.lineTo(350,0)
    g.lineTo(350,18)
    g.fill()
  }
  g.restore()
  g.strokeStyle='#fac878'
  g.strokeRect(-16,10,412,748)
  portrait(logo,71,49,2)
  label('RAISING STAR YOUTH',145,'bold 26px Georgia, serif','#ffe39a')
  g.letterSpacing='2px'
  label('JAGGAYYAPETA',174,'bold 11px Arial','#ffe096')
  g.letterSpacing='0px'
  portrait(photo,325,119,7)
  g.beginPath()
  g.arc(190,325,132,0,Math.PI*2)
  g.strokeStyle='#fff2ba'
  g.lineWidth=2
  g.stroke()
  const telugu='"Noto Sans Telugu", "Nirmala UI", sans-serif'
  const headline='700 32px "Cinzel", Georgia, '+telugu
  const enamel=g.createLinearGradient(0,475,0,507)
  enamel.addColorStop(0,'#ffffff')
  enamel.addColorStop(.52,'#fff4cd')
  enamel.addColorStop(1,'#edac42')
  g.save()
  g.shadowColor='#26000f'
  g.shadowBlur=9
  g.shadowOffsetY=6
  if(!/[ఀ-౿]/.test(name))g.letterSpacing='1px'
  label(name.toUpperCase(),493,headline,enamel)
  g.restore()

  const ribbon=g.createLinearGradient(27,0,353,0)
  ribbon.addColorStop(0,'#bf751f')
  ribbon.addColorStop(.22,'#ffd675')
  ribbon.addColorStop(.5,'#fff3c6')
  ribbon.addColorStop(.78,'#ffcf68')
  ribbon.addColorStop(1,'#efac39')
  g.fillStyle=ribbon
  g.beginPath()
  g.moveTo(27,526)
  g.lineTo(353,526)
  g.lineTo(337,549)
  g.lineTo(353,572)
  g.lineTo(27,572)
  g.lineTo(43,549)
  g.fill()
  g.closePath()
  g.strokeStyle='#ffea99'
  g.stroke()
  for(const pos of [59,321]){
    g.save()
    g.translate(pos,549)
    g.rotate(Math.PI/4)
    g.fillStyle='#821628'
    g.fillRect(-4,-4,8,8)
    g.restore()
  }
  g.save()
  if(!/[ఀ-౿]/.test(role))g.letterSpacing='1.8px'
  label(role.toUpperCase(),549,'700 20px "Cinzel", Georgia, '+telugu,'#53091a',238)
  g.restore()

  if(caption){
    const stamp=document.createElement('canvas')
    stamp.width=caption.naturalWidth
    stamp.height=caption.naturalHeight
    const ctx=stamp.getContext('2d')
    ctx.drawImage(caption,0,0)
    ctx.globalCompositeOperation='source-in'
    ctx.fillStyle='#fff'
    ctx.fillRect(0,0,stamp.width,stamp.height)
    g.drawImage(stamp,61,585,258,86)
  }else{
    label('మనల్ని ఎవడ్రా ఆపేది!',628,'bold 24px '+telugu,'#fff')
  }
  g.letterSpacing='2px'
  label('ID  /  '+code,697,'bold 16px monospace','#ffe096')
  label('✦  GANESH CHATURTHI '+year+'  ✦',738,'bold 10px Arial','#ffe096')
}

export default function MemberCard({member,order,s,te:siteTe,onClose}){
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
const logoSrc=s.logo||'/rsy-logo.jpg'
const photoSrc=member.image||null

Promise.all([
loadImg(logoSrc).catch(()=>loadImg('/rsy-logo.jpg')),
photoSrc?loadImg(photoSrc).catch(()=>null):Promise.resolve(null),
loadImg(handwriting.src).catch(()=>null),
document.fonts.load('700 32px "Cinzel"','RAISING STAR YOUTH').catch(()=>null),
document.fonts.load('700 30px "Noto Sans Telugu"',rawName+rawRole).catch(()=>null),
]).then(([logo,photo,caption])=>{
if(!active||!canvas.current)return
drawMemberCard(canvas.current,{logo,photo,caption,name:rawName,role:rawRole,code:memberCode,year:festYear})
setReady(true)
}).catch(e=>{
if(active)setErr(e.message||'Could not generate ID card.')
})
return()=>{active=false}
},[member,order,s.logo,cardTe,festYear,rawName,rawRole,memberCode])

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
<p className="idModalSub">{memberCode} • 1080 × 1920</p>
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
