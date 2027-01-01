'use client'
import {useState,useEffect,useRef} from 'react'
import {getGaneshFestival} from '../lib/festival'
import {templates} from '../lib/sample'

import {newYearRequest} from './useNewYear'

function drawCrop(g,a,x,y,d,cr,contain=false){
const scale=(contain?Math.min:Math.max)(d/a.width,d/a.height)*cr[0],w=a.width*scale,b=a.height*scale
g.drawImage(a,x-w/2+(w-d)*cr[1]/2,y-b/2+(b-d)*cr[2]/2,w,b)
}

async function loadDesign(design){
const response=await newYearRequest(design)
return createImageBitmap(await response.blob())
}

const cache=new Map()
function load(src){
if(typeof src!=='string')return Promise.resolve(src)
if(!cache.has(src))cache.set(src,new Promise((ok,bad)=>{
const a=new Image();a.crossOrigin='anonymous';a.onload=()=>ok(a);a.onerror=()=>{cache.delete(src);bad(Error('Image unavailable'))};a.src=src
}))
return cache.get(src)
}

export default function Poster({s,items,t,tr,newYear}){
const [mode,setMode]=useState('gold')
const design=newYear?mode:null
const background=useRef(null)
const list=items.filter(x=>x.kind==='template'),choices=list.length?list:templates
const [i,pick]=useState(0)
const [name,setName]=useState('')
const [photo,setPhoto]=useState()
const [crop,setCrop]=useState([1,0,0])
const [tall,size]=useState(true)
const [art,setArt]=useState('')
const [ready,setReady]=useState(false)
const [error,fail]=useState('')
const canvas=useRef()
const cropPreview=useRef(null)
useEffect(()=>{
if(!design||!photo||!cropPreview.current)return
const g=cropPreview.current.getContext('2d')
g.clearRect(0,0,284,284)
drawCrop(g,photo,142,142,284,crop)
},[design,photo,crop])
const theme=choices[i]||choices[0]
const year=design?2027:getGaneshFestival().year
const greeting=t('Happy Ganesh Chaturthi','వినాయక చవితి శుభాకాంక్షలు')
const brand=t('Raising Star Youth','రైజింగ్ స్టార్ యూత్')

useEffect(()=>{
let active=true;setReady(false);fail('')
if(!design)background.current=null
else if(background.current?.design!==design)background.current={design,image:loadDesign(design)}
Promise.all([design?load('/rsy-caption.png'):load(s.logo||'/rsy-logo.jpg'),design?background.current.image:load(art||theme.image||'/ganesh.webp'),document.fonts.load('700 60px "Noto Sans Telugu"','తెలుగు'),document.fonts.load(design?'700 80px "Cinzel"':'400 80px "Metal Mania"','ABC')]).then(([logo,god])=>{
if(!active)return
const c=canvas.current,h=design||tall?1920:1080;c.width=1080;c.height=h
const g=c.getContext('2d'),gold='#ffce70'
g.strokeStyle=gold;g.lineWidth=4
if(!design){
const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,theme.color);grad.addColorStop(1,'#210916');g.fillStyle=grad;g.fillRect(0,0,1080,h)
g.strokeStyle=gold;g.lineWidth=4
for(const pad of [25,37])g.strokeRect(pad,pad,1080-pad*2,h-pad*2)
for(let k=0;k<20;k++){g.save();g.translate(540+465*Math.cos(k*Math.PI/10),h/2+(.42*h)*Math.sin(k*Math.PI/10));g.rotate(k);g.fillStyle='#ffcf6533';for(let j=0;j<8;j++){g.rotate(Math.PI/4);g.beginPath();g.ellipse(0,23,9,22,0,0,7);g.fill()}g.restore()}
}
function picture(a,x,y,d,r,cr=[1,0,0],contain=false){
g.save();g.beginPath();g.roundRect(x-d/2,y-d/2,d,d,r);g.clip()
drawCrop(g,a,x,y,d,cr,contain);g.restore();g.stroke()
}
function line(str,y,px,color=gold,max=910,spec='700 {px}px Georgia, "Noto Sans Telugu", "Nirmala UI", serif'){
g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
do{g.font=spec.replace('{px}',px--)}while(g.measureText(str).width>max&&px>9)
g.fillText(str,540,y,max)
}
if(design){
g.drawImage(god,0,0,1080,h)
if(photo){
picture(photo,540,1428,284,142,crop)
g.beginPath();g.arc(540,1428,151,0,2*Math.PI);g.lineWidth=2;g.stroke()
}
}else{
picture(logo,540,tall?144:105,tall?156:96,12,undefined,true)
line(brand,tall?289:201,tall?71:52)
const d=tall?842:452
picture(god,540,tall?787:474,d,theme.style==='arch'?[d/2,d/2,20,20]:theme.style==='round'?d/2:20)
line(greeting,tall?1310:750,tall?80:60,'#fff4d7')
line('✦   '+year+'   ✦',tall?1405:815,tall?60:40)
if(photo)picture(photo,540,tall?1565:900,tall?196:78,110,crop)
}
const n=name.trim()||t('Your name','మీ పేరు')
const seg=Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(n),x=>x.segment)
const nameY=design?(photo?1668:1500):tall?(photo?1735:1555):(photo?978:905)
const lineGap=design?38:tall?32:21
const nameFont=design?'700 {px}px "Cinzel", "Noto Sans Telugu", serif':'400 {px}px "Metal Mania", "Noto Sans Telugu", "Nirmala UI", serif'
const portrait=design||tall
if(seg.length>25){
let cut=Math.ceil(seg.length/2)
for(let j=0;j<5;j++){if(seg[cut+j]===' '){cut+=j;break}if(seg[cut-j]===' '){cut-=j;break}}
line(seg.slice(0,cut).join(''),nameY-lineGap,portrait?62:40,'white',design?780:910,nameFont)
line(seg.slice(cut).join('').trim(),nameY+lineGap,portrait?62:40,'white',design?780:910,nameFont)
}else line(n,nameY,portrait?88:56,'white',design?780:910,nameFont)
if(design){
const ruleY=nameY+(seg.length>25?94:76)
g.fillStyle=gold
for(const x of [320,562])g.fillRect(x,ruleY,198,2)
line('✦',ruleY,26)
// Tint the original handwritten caption without changing its strokes.
const caption=document.createElement('canvas')
caption.width=logo.naturalWidth
caption.height=logo.naturalHeight
const ink=caption.getContext('2d')
ink.drawImage(logo,0,0)
ink.globalCompositeOperation='source-in'
ink.fillStyle='#ffda85'
ink.fillRect(0,0,caption.width,caption.height)
g.drawImage(caption,360,ruleY+10,360,360*caption.height/caption.width)
}
setReady(true)
}).catch(e=>active&&fail(e.message))
return ()=>{active=false}
},[design,s.logo,theme.image,theme.color,theme.style,year,art,photo,crop,tall,name,greeting])

async function save(share){
try{
if(design&&!(await (await newYearRequest('status')).json()).allowed)throw Error(t('New Year posters are closed','నూతన సంవత్సర పోస్టర్ల గడువు ముగిసింది'))
const png=await new Promise(ok=>canvas.current.toBlob(ok,'image/png'))
const file=new File([png],'RSY-'+(design?design+'-':'')+year+'-'+canvas.current.height+'.png',{type:'image/png'})
if(share&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}
if(share)fail(t('Sharing unavailable here. PNG downloaded instead.','షేర్ అందుబాటులో లేదు. చిత్రం డౌన్‌లోడ్ అయింది.'))
const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}catch(e){if(e.name!=='AbortError')fail(e.message)}
}

return <div className="posterGrid">
<section className="card">
{newYear&&<div className="posterStep" style={{marginBottom:14}}>
<strong>{t('Choose your design','డిజైన్ ఎంచుకోండి')}</strong>
<div className="pillRow">
{[['gold',t('Royal Gold','బంగారం')],['fire',t('Red & Black','ఎరుపు & నలుపు')]].map(([key,label])=>
<button key={key} type="button" className={'pill '+(mode===key?'active':'')} aria-pressed={mode===key} onClick={()=>setMode(key)}>{label}</button>)}
</div>
</div>}
<div className="posterStep" style={{paddingTop:0}}>
<span className="stepLabel">1. {t('Your name','మీ పేరు')}</span>
<input maxLength={90} value={name} onChange={e=>setName(e.target.value)} placeholder={t('Enter your name','మీ పేరు నమోదు చేయండి')}/>
</div>
{!design&&<>
<div className="posterStep">
<span className="stepLabel">2. {t('Choose a design theme','డిజైన్ ఎంచుకోండి')}</span>
<div className="swatchRow">
{choices.map((a,j)=><button key={j} type="button" className="swatchBtn" aria-pressed={i===j} onClick={()=>pick(j)}>
<span className="swatchDot" style={{background:a.color}}/>
<span>{tr(a,'title')}</span>
</button>)}
</div>
</div>
<div className="posterStep">
<span className="stepLabel">3. {t('Ganesh artwork','గణేశ చిత్రం')}</span>
<select aria-label={t('Ganesh image','గణేశ చిత్రం')} value={art} onChange={e=>setArt(e.target.value)}>
<option value="">{t('Default Ganesh image','ప్రధాన గణేశ చిత్రం')}</option>
{items.filter(a=>a.kind==='ganesh').map(a=><option key={a.id} value={a.image}>{tr(a,'title')}</option>)}
</select>
</div>
</>}
<div className="posterStep">
<span className="stepLabel">{design?2:4}. {t('Your photo (optional • stays on your device)','మీ ఫోటో (ఐచ్ఛికం • ఈ పరికరంలోనే ఉంటుంది)')}</span>
<input type="file" accept="image/*" onChange={async e=>{try{const f=e.target.files[0];if(f){setPhoto(await createImageBitmap(f));setCrop([1,0,0])}}catch{fail(t('Choose another photo','మరో ఫోటో ఎంచుకోండి'))}e.target.value=''}}/>
{photo&&<div style={{display:'grid',gap:8,marginTop:6}}>
{design&&<canvas className="yearCropPreview" ref={cropPreview} width="284" height="284" aria-label={t('Photo preview','ఫోటో ప్రివ్యూ')}/>}
{[t('Zoom','జూమ్'),t('Horizontal','అడ్డంగా'),t('Vertical','నిలువుగా')].map((x,j)=><label key={j}>{x}<input type="range" min={j?-1:1} max={j?1:4} step=".01" value={crop[j]} onChange={e=>setCrop(crop.map((v,k)=>j===k?+e.target.value:v))}/></label>)}
<div><button type="button" className="btnDanger btnSm" onClick={()=>setPhoto(null)}>{t('Remove photo','ఫోటో తొలగించు')}</button></div>
</div>}
</div>
<div className="posterStep">
<span className="stepLabel">{design?3:5}. {t('Size & export','పరిమాణం మరియు డౌన్‌లోడ్')}</span>
{design?<span>WhatsApp Status • 1080×1920</span>:<div className="pillRow">
<button type="button" className={'pill '+(tall?'active':'')} onClick={()=>size(true)}>WhatsApp Status • 1080×1920</button>
<button type="button" className={'pill '+(!tall?'active':'')} onClick={()=>size(false)}>{t('Square','చతురస్రం')} • 1080×1080</button>
</div>}
<div style={{display:'flex',gap:10,flexWrap:'wrap',marginTop:10}}>
<button type="button" className="btnGold" disabled={!ready} onClick={()=>save(false)}>⬇ {t('Download PNG','డౌన్‌లోడ్ PNG')}</button>
<button type="button" disabled={!ready} onClick={()=>save(true)}>↗ {t('Share','షేర్')}</button>
</div>
</div>
{error&&<div className="alert alertErr" style={{marginTop:10}}>{error}</div>}
</section>
<div className="posterPreviewWrap">
<canvas className="posterCanvas" ref={canvas}/>
</div>
</div>
}
