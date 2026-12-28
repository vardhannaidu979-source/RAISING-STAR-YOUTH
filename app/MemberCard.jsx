'use client'
import {useEffect,useRef,useState} from 'react'
import {getGaneshFestival} from '../lib/festival'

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

const themes=[
{id:'crimson',label:'Royal Crimson',swatch:'#7a1023',bg0:'#1a0308',bg1:'#5c0a1b',bg2:'#0f0105',glow:'rgba(255,190,65,.36)',ray:'rgba(255,205,95,.075)',ribbon0:'#ffce59',ribbon1:'#d48414',ribbonInk:'#2d050c'},
{id:'obsidian',label:'Dark Gold',swatch:'#c98f22',bg0:'#0b0907',bg1:'#241a0d',bg2:'#050403',glow:'rgba(255,210,105,.38)',ray:'rgba(255,215,120,.08)',ribbon0:'#ffe28a',ribbon1:'#c98412',ribbonInk:'#1f1303'},
{id:'midnight',label:'Midnight Fire',swatch:'#1b2a59',bg0:'#060b1d',bg1:'#1d1747',bg2:'#07030e',glow:'rgba(255,165,45,.34)',ray:'rgba(255,190,90,.07)',ribbon0:'#ffbe45',ribbon1:'#e06b12',ribbonInk:'#1a0605'},
]

function drawDiamond(g,x,y,r){
g.beginPath()
g.moveTo(x,y-r)
g.lineTo(x+r,y)
g.lineTo(x,y+r)
g.lineTo(x-r,y)
g.closePath()
g.fill()
}

function drawStar(g,cx,cy,spikes,outerR,innerR){
let rot=Math.PI/2*3
const step=Math.PI/spikes
g.beginPath()
g.moveTo(cx,cy-outerR)
for(let i=0;i<spikes;i++){
g.lineTo(cx+Math.cos(rot)*outerR,cy+Math.sin(rot)*outerR)
rot+=step
g.lineTo(cx+Math.cos(rot)*innerR,cy+Math.sin(rot)*innerR)
rot+=step
}
g.closePath()
g.fill()
}

export default function MemberCard({member,order,s,te:siteTe,onClose}){
const [cardTe,setCardTe]=useState(siteTe)
const [themeId,setThemeId]=useState('crimson')
const [ready,setReady]=useState(false)
const [err,setErr]=useState('')
const canvas=useRef(null)
const festYear=getGaneshFestival().year
const theme=themes.find(t=>t.id===themeId)||themes[0]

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
loadImg(logoSrc).catch(()=>loadImg('/rsy-logo.jpg')).catch(()=>null),
photoSrc?loadImg(photoSrc).catch(()=>null):Promise.resolve(null),
document.fonts.load('700 60px "Cinzel"','RAISING STAR YOUTH').catch(()=>null),
document.fonts.load('400 100px "Metal Mania"','ABC').catch(()=>null),
document.fonts.load('700 60px "Noto Sans Telugu"','తెలుగు').catch(()=>null),
]).then(([logo,photo])=>{
if(!active||!canvas.current)return
const W=1080,H=1920
const c=canvas.current
c.width=W;c.height=H
const g=c.getContext('2d')
g.imageSmoothingEnabled=true
g.imageSmoothingQuality='high'

// 1. Deep royal mass background gradient
const bg=g.createLinearGradient(0,0,0,H)
bg.addColorStop(0,theme.bg0)
bg.addColorStop(.45,theme.bg1)
bg.addColorStop(1,theme.bg2)
g.fillStyle=bg
g.fillRect(0,0,W,H)

// 2. Spotlight sunburst rays behind portrait
const px=W/2,py=790
g.save()
g.translate(px,py)
for(let i=0;i<18;i++){
g.rotate((Math.PI*2)/18)
g.fillStyle=i%2===0?theme.ray:'transparent'
g.beginPath()
g.moveTo(0,0)
g.lineTo(-95,-1350)
g.lineTo(95,-1350)
g.closePath()
g.fill()
}
g.restore()

// 3. Blazing radial gold aura behind portrait
const aura=g.createRadialGradient(px,py,90,px,py,560)
aura.addColorStop(0,theme.glow)
aura.addColorStop(.5,'rgba(255,155,30,.1)')
aura.addColorStop(1,'transparent')
g.fillStyle=aura
g.fillRect(0,0,W,H)

// 4. Cinematic golden ember sparks (deterministic layout)
for(let i=0;i<42;i++){
const sx=((i*197+83)%980)+50
const sy=((i*313+120)%1780)+70
const sr=(i%4)*1.3+1.4
const alpha=.12+((i%5)*.08)
g.fillStyle=`rgba(255,214,122,${alpha})`
g.beginPath()
g.arc(sx,sy,sr,0,Math.PI*2)
g.fill()
}

// 5. Giant faint watermark behind card
g.save()
g.font='700 420px "Cinzel", Georgia, serif'
g.textAlign='center';g.textBaseline='middle'
g.fillStyle='rgba(255,214,122,0.032)'
g.fillText('RSY',W/2,1210)
g.restore()

// 6. Metallic gold gradient helper
const goldGrad=g.createLinearGradient(0,0,W,H)
goldGrad.addColorStop(0,'#fff0b3')
goldGrad.addColorStop(.28,'#f2ae2e')
goldGrad.addColorStop(.52,'#a8660a')
goldGrad.addColorStop(.78,'#ffd87a')
goldGrad.addColorStop(1,'#c77c12')

// Double ornate borders
g.strokeStyle=goldGrad
g.lineWidth=7
g.strokeRect(28,28,W-56,H-56)
g.lineWidth=2.5
g.strokeRect(48,48,W-96,H-96)

// Ornate corner brackets + diamonds
g.fillStyle=goldGrad
const corners=[[48,48,1,1],[W-48,48,-1,1],[48,H-48,1,-1],[W-48,H-48,-1,-1]]
for(const [cx,cy,dx,dy] of corners){
g.beginPath()
g.moveTo(cx,cy)
g.lineTo(cx+dx*74,cy)
g.lineTo(cx+dx*74,cy+dy*10)
g.lineTo(cx+dx*10,cy+dy*10)
g.lineTo(cx+dx*10,cy+dy*74)
g.lineTo(cx,cy+dy*74)
g.closePath()
g.fill()
drawDiamond(g,cx+dx*28,cy+dy*28,10)
}

// 7. Top crest logo inside glowing gold circle
const logoR=88,logoY=176
const lglow=g.createRadialGradient(W/2,logoY,40,W/2,logoY,148)
lglow.addColorStop(0,'rgba(255,205,95,.42)')
lglow.addColorStop(1,'transparent')
g.fillStyle=lglow
g.beginPath();g.arc(W/2,logoY,148,0,Math.PI*2);g.fill()

g.save()
g.beginPath();g.arc(W/2,logoY,logoR,0,Math.PI*2);g.clip()
g.fillStyle='#050403';g.fillRect(W/2-logoR,logoY-logoR,logoR*2,logoR*2)
if(logo){
const scale=Math.max((logoR*2)/logo.width,(logoR*2)/logo.height)
const lw=logo.width*scale,lh=logo.height*scale
g.drawImage(logo,W/2-lw/2,logoY-lh/2,lw,lh)
}
g.restore()
g.strokeStyle=goldGrad;g.lineWidth=6
g.beginPath();g.arc(W/2,logoY,logoR,0,Math.PI*2);g.stroke()

// 8. Brand title in Cinzel with metallic gold fill
const brandText=cardTe?'రైజింగ్ స్టార్ యూత్':'RAISING STAR YOUTH'
const titleGrad=g.createLinearGradient(0,285,0,360)
titleGrad.addColorStop(0,'#fff6cc')
titleGrad.addColorStop(.5,'#ffcb57')
titleGrad.addColorStop(1,'#d48312')
g.save()
g.shadowColor='rgba(0,0,0,.78)'
g.shadowBlur=18;g.shadowOffsetY=5
let bSize=cardTe?66:62
g.textAlign='center';g.textBaseline='middle'
do{
g.font=`700 ${bSize--}px "Cinzel", "Noto Sans Telugu", Georgia, serif`
}while(g.measureText(brandText).width>900&&bSize>28)
g.fillStyle=titleGrad
g.fillText(brandText,W/2,326)
g.restore()

// Subtitle
const placeText=cardTe?'✦  జగ్గయ్యపేట  •  అధికారిక సభ్యులు  ✦':'✦  JAGGAYYAPETA  •  OFFICIAL MEMBER  ✦'
g.font='700 25px "Segoe UI", "Noto Sans Telugu", sans-serif'
g.fillStyle='rgba(255,232,175,.9)'
g.textAlign='center';g.textBaseline='middle'
g.fillText(placeText,W/2,390)

// Thin gold divider with center star
g.strokeStyle='rgba(255,214,122,.45)';g.lineWidth=2
g.beginPath();g.moveTo(160,432);g.lineTo(492,432);g.moveTo(588,432);g.lineTo(920,432);g.stroke()
g.fillStyle=goldGrad
drawStar(g,W/2,432,8,16,7)

// 9. MASS CENTERPIECE PORTRAIT (510px diameter!)
const pr=256
// Outer dashed halo ring
g.save()
g.strokeStyle='rgba(255,214,122,.5)'
g.lineWidth=4
g.setLineDash([14,12])
g.beginPath();g.arc(px,py,pr+30,0,Math.PI*2);g.stroke()
g.restore()

// Solid outer dark buffer ring
g.fillStyle='rgba(18,3,6,.85)'
g.beginPath();g.arc(px,py,pr+16,0,Math.PI*2);g.fill()

// Portrait clip
g.save()
g.beginPath();g.arc(px,py,pr,0,Math.PI*2);g.clip()
const pbg=g.createRadialGradient(px,py-40,30,px,py,pr)
pbg.addColorStop(0,'#4e0e1c')
pbg.addColorStop(1,'#180207')
g.fillStyle=pbg
g.fillRect(px-pr,py-pr,pr*2,pr*2)
if(photo){
const scale=Math.max((pr*2)/photo.width,(pr*2)/photo.height)
const fw=photo.width*scale,fh=photo.height*scale
g.drawImage(photo,px-fw/2,py-fh*.38,fw,fh)
}else{
const init=rawName.trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'R'
g.fillStyle='#ffe299'
g.font='700 175px "Cinzel", "Noto Sans Telugu", Georgia, serif'
g.textAlign='center';g.textBaseline='middle'
g.fillText(init,px,py+8)
}
g.restore()

// Metallic double border around portrait
g.strokeStyle=goldGrad;g.lineWidth=14
g.beginPath();g.arc(px,py,pr,0,Math.PI*2);g.stroke()
g.strokeStyle='rgba(255,244,210,.7)';g.lineWidth=2.5
g.beginPath();g.arc(px,py,pr-10,0,Math.PI*2);g.stroke()

// 4 diamond studs on portrait compass points
g.fillStyle='#fff1b5'
for(const [dx,dy] of [[0,-pr-2],[pr+2,0],[0,pr+2],[-pr-2,0]]){
drawDiamond(g,px+dx,py+dy,13)
}

// 10. Verified Star Seal Badge overlapping bottom-right of portrait
const bx=px+192,by=py+186
g.save()
g.shadowColor='rgba(0,0,0,.65)';g.shadowBlur=16;g.shadowOffsetY=5
g.fillStyle=goldGrad
g.beginPath();g.arc(bx,by,56,0,Math.PI*2);g.fill()
g.restore()
g.fillStyle=theme.bg0
g.beginPath();g.arc(bx,by,47,0,Math.PI*2);g.fill()
g.strokeStyle=goldGrad;g.lineWidth=3
g.beginPath();g.arc(bx,by,42,0,Math.PI*2);g.stroke()
g.fillStyle='#ffd978'
drawStar(g,bx,by-9,5,17,8)
g.font='800 12px "Segoe UI", sans-serif'
g.fillStyle='#fff2cc'
g.textAlign='center';g.textBaseline='middle'
g.fillText('VERIFIED',bx,by+20)

// 11. Official Member ID Pill
const idY=1122
g.save()
g.fillStyle='rgba(12,2,5,.78)'
g.strokeStyle='rgba(255,214,122,.78)';g.lineWidth=2.5
g.beginPath();g.roundRect(W/2-210,idY-28,420,56,28);g.fill();g.stroke()
g.font='700 28px "Cinzel", "Segoe UI", monospace'
g.fillStyle='#ffe59e'
g.textAlign='center';g.textBaseline='middle'
g.fillText('ID  •  '+memberCode,W/2,idY+1)
g.restore()

// 12. MASS Member Name (Metal Mania with Telugu fallback!)
function drawNameLine(txt,y,maxPx){
let sz=maxPx
g.textAlign='center';g.textBaseline='middle'
const spec=cardTe?'700 {px}px "Noto Sans Telugu", "Nirmala UI", sans-serif':'400 {px}px "Metal Mania", "Noto Sans Telugu", Georgia, serif'
do{
g.font=spec.replace('{px}',sz--)
}while(g.measureText(txt).width>900&&sz>32)
const ng=g.createLinearGradient(0,y-58,0,y+52)
ng.addColorStop(0,'#ffffff')
ng.addColorStop(.52,'#ffe496')
ng.addColorStop(1,'#e69e20')
g.save()
g.shadowColor='rgba(0,0,0,.9)';g.shadowBlur=24;g.shadowOffsetY=7
g.lineWidth=9;g.strokeStyle='rgba(22,3,6,.92)'
g.lineJoin='round'
g.strokeText(txt,W/2,y,920)
g.fillStyle=ng
g.fillText(txt,W/2,y,920)
g.restore()
}

const cleanName=cardTe?rawName.trim():rawName.trim().toUpperCase()
const seg=Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(cleanName),x=>x.segment)
if(seg.length>20){
let cut=Math.ceil(seg.length/2)
for(let j=0;j<6;j++){
if(seg[cut+j]===' '){cut+=j;break}
if(seg[cut-j]===' '){cut-=j;break}
}
drawNameLine(seg.slice(0,cut).join('').trim(),1228,88)
drawNameLine(seg.slice(cut).join('').trim(),1318,88)
}else{
drawNameLine(cleanName,1268,126)
}

// 13. Chamfered Royal Gold Role Ribbon
const ry=1428,rw=700,rh=84,slant=28
const rx=W/2-rw/2
g.save()
g.shadowColor='rgba(0,0,0,.65)';g.shadowBlur=20;g.shadowOffsetY=6
const rg=g.createLinearGradient(rx,ry,rx+rw,ry)
rg.addColorStop(0,theme.ribbon1)
rg.addColorStop(.5,theme.ribbon0)
rg.addColorStop(1,theme.ribbon1)
g.fillStyle=rg
g.beginPath()
g.moveTo(rx+slant,ry-rh/2)
g.lineTo(rx+rw-slant,ry-rh/2)
g.lineTo(rx+rw,ry)
g.lineTo(rx+rw-slant,ry+rh/2)
g.lineTo(rx+slant,ry+rh/2)
g.lineTo(rx,ry)
g.closePath()
g.fill()
g.lineWidth=3;g.strokeStyle='rgba(255,248,220,.85)';g.stroke()
g.restore()

const roleDisplay=cardTe?rawRole.trim():rawRole.trim().toUpperCase()
let rSz=42
g.textAlign='center';g.textBaseline='middle'
do{
g.font=`800 ${rSz--}px "Cinzel", "Noto Sans Telugu", "Segoe UI", sans-serif`
}while(g.measureText(roleDisplay).width>560&&rSz>20)
g.fillStyle=theme.ribbonInk
g.fillText(roleDisplay,W/2,ry+2)

// 14. Festival Edition Badge
g.font='700 30px "Cinzel", "Noto Sans Telugu", Georgia, serif'
g.fillStyle='#ffe8ad'
g.textAlign='center';g.textBaseline='middle'
g.fillText(cardTe?`వినాయక చవితి  •  ${festYear}`:`GANESH CHATURTHI  •  ${festYear}`,W/2,1538)

// Bottom divider
g.strokeStyle='rgba(255,214,122,.42)';g.lineWidth=2
g.beginPath();g.moveTo(150,1592);g.lineTo(486,1592);g.moveTo(594,1592);g.lineTo(930,1592);g.stroke()
g.fillStyle=goldGrad
drawDiamond(g,W/2,1592,11)
drawDiamond(g,W/2-28,1592,6)
drawDiamond(g,W/2+28,1592,6)

// 15. Signature Mass Tagline (matching crest!)
g.save()
g.shadowColor='rgba(0,0,0,.8)';g.shadowBlur=16;g.shadowOffsetY=4
g.font='700 62px "Noto Sans Telugu", "Nirmala UI", serif'
g.fillStyle='#fff4d2'
g.textAlign='center';g.textBaseline='middle'
g.fillText('మనల్ని ఎవడ్రా ఆపేది!',W/2,1678)
g.restore()

// 16. Official decorative barcode + footer seal
const bcY=1768,bcH=54
const barPattern=[4,2,6,2,3,4,2,2,5,3,2,6,3,2,4,2,5,2,3,6,2,4,3,2,5,3,2,4,2,3,6,2,4]
const totalW=barPattern.reduce((a,b)=>a+b*2,0)
let bxCur=W/2-totalW/2
for(let i=0;i<barPattern.length;i++){
const bw=barPattern[i]*1.4
if(i%2===0){
g.fillStyle='rgba(255,218,132,.75)'
g.fillRect(bxCur,bcY,bw,bcH)
}
bxCur+=barPattern[i]*2
}

g.font='700 20px "Segoe UI", sans-serif'
g.fillStyle='rgba(255,232,175,.72)'
g.textAlign='center';g.textBaseline='middle'
g.fillText('OFFICIAL COMMITTEE IDENTITY CARD  •  EST. 2019',W/2,1846)

setReady(true)
}).catch(e=>{
if(active)setErr(e.message||'Could not generate ID card.')
})
return()=>{active=false}
},[member,order,s.logo,cardTe,theme,festYear,rawName,rawRole,memberCode])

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
<p className="idModalSub">WhatsApp Status • 1080 × 1920</p>
</div>
<button type="button" className="idCloseBtn" aria-label="Close" onClick={onClose}>×</button>
</div>

<div className="idPreviewStage">
{!ready&&!err&&<div className="idLoading">{siteTe?'తయారవుతోంది…':'Generating ID card…'}</div>}
<canvas ref={canvas} className="idCanvas" style={{opacity:ready?1:.25}}/>
</div>

<div className="idControls">
<div className="idThemeRow">
{themes.map(th=><button key={th.id} type="button" className={'idThemeBtn'+(themeId===th.id?' active':'')} onClick={()=>setThemeId(th.id)}>
<span className="swatchDot" style={{background:th.swatch}}/>
<span>{th.label}</span>
</button>)}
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
