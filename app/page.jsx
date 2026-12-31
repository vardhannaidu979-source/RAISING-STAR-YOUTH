'use client'
import {useEffect,useRef,useState} from 'react'
import dynamic from 'next/dynamic'
import AppMessages from './AppMessages'
import {live,list} from '../lib/db'
import {contentKind,isDriveAlbum} from '../lib/gameCards'
import {readVisibility} from '../lib/puzzle'
import handwriting from '../public/rsy-caption.png'
import {useNewYear} from './useNewYear'
import {getGaneshFestival} from '../lib/festival'
import {sample,demo,youtube} from '../lib/sample'

const Poster=dynamic(()=>import('./Poster'))
const PicturePuzzle=dynamic(()=>import('./PicturePuzzle'))
const Admin=dynamic(()=>import('./Admin'))
const MemberCard=dynamic(()=>import('./MemberCard'))

const VENUE_MAP_URL='https://www.google.com/maps/place/RAISING+STAR+YOUTH/@16.8961693,80.1147953,59m/data=!3m1!1e3!4m14!1m7!3m6!1s0x3a35a9004c7b5dff:0x600c6b7ef41293b1!2sRAISING+STAR+YOUTH!8m2!3d16.8961177!4d80.1149946!16s%2Fg%2F11w_hmhm_6!3m5!1s0x3a35a9004c7b5dff:0x600c6b7ef41293b1!8m2!3d16.8961177!4d80.1149946!16s%2Fg%2F11w_hmhm_6'
const INSTAGRAM_URL='https://www.instagram.com/raising_star_youth?utm_source=ig_web_button_share_sheet&bqrl=ZDNlZDc0MzIxNw=='

function InstagramIcon({size=18}){
return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
<rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/>
<circle cx="12" cy="12" r="4.2"/>
<circle cx="17.6" cy="6.4" r="1.15" fill="currentColor" stroke="none"/>
</svg>
}

const pages={

home:['Home','ముఖపుట'],
event:['Events','కార్యక్రమాలు'],
album:['Albums','ఆల్బమ్‌లు'],
gallery:['Gallery','చిత్రాలు'],
member:['Members','సభ్యులు'],
donor:['Donors','దాతలు'],
poster:['Poster Maker','పోస్టర్'],
'new-year':['New Year 2027','నూతన సంవత్సరం 2027'],
puzzle:['Picture Puzzle','చిత్ర పజిల్'],
usage:['Users','వినియోగదారులు'],
contact:['Contact','సంప్రదించండి'],
admin:['Admin','నిర్వాహకులు'],
}

async function recordUsage(){
  try{
    const mode=matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches||navigator.standalone?'app':'web'
    const key='rsy-visitor-'+mode
    const visitor=localStorage.getItem(key)||crypto.randomUUID()
    localStorage.setItem(key,visitor)
    if(localStorage.getItem(key+'-stored')===visitor)return
    const response=await fetch('/api/usage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,visitor}),keepalive:true})
    if(response.ok)localStorage.setItem(key+'-stored',visitor)
  }catch{/* Storage may be disabled. */}
}

function UserTotal({label,total}){
  const [value,setValue]=useState(0)
  useEffect(()=>{
    if(total==null)return
    if(!total||matchMedia('(prefers-reduced-motion: reduce)').matches){
      setValue(total)
      return
    }
    const start=performance.now()
    let frame
    function tick(now){
      const progress=Math.max(0,Math.min(1,(now-start)/950))
      setValue(Math.round(total*(1-(1-progress)**3)))
      if(progress<1)frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[total])
  return <div className="userTotal">
    <span>{label}</span>
    <strong aria-hidden="true" key={total??'loading'}>{total==null?'…':value.toLocaleString('en-IN')}</strong>
    <span className="sr-only">{total}</span>
  </div>
}

function initials(name=''){
return name.trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'R'
}

function sortMembers(rows){
return [...rows].sort((a,b)=>(a.sort_order??999999)-(b.sort_order??999999)||String(a.title||'').localeCompare(String(b.title||'')))
}

function Countdown({t}){
const [now,setNow]=useState(0)
useEffect(()=>{setNow(Date.now());const id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id)},[])
if(!now)return <div className="clock" aria-hidden="true" style={{visibility:'hidden'}}>{[0,1,2,3].map(i=><div key={i} className="clockBox"><b>00</b><span>—</span></div>)}</div>
const fest=getGaneshFestival(now)
if(fest.isLive){
return <div className="heroStatusPill">🪔 {t('Celebrations are live!','ఉత్సవాలు జరుగుతున్నాయి!')}</div>
}
const secs=Math.max(0,Math.floor((fest.startMs-now)/1000))
const labels=t(['Days','Hours','Mins','Secs'],['రోజులు','గంటలు','నిమి','సెక'])
const vals=[Math.floor(secs/86400),Math.floor(secs/3600)%24,Math.floor(secs/60)%60,secs%60]
return <div className="clock">{vals.map((v,i)=><div className="clockBox" key={i}><b>{String(v).padStart(2,'0')}</b><span>{labels[i]}</span></div>)}</div>
}

function useSectionVisibility(page,url){
const [visible,setVisible]=useState(live?null:true)
useEffect(()=>{
  if(!live||page==='admin')return
  let active=true,pending=false
  async function check(){
    if(document.hidden||pending)return
    pending=true
    try{
      const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(10000)})
      const enabled=await readVisibility(response)
      if(active&&enabled!==null)setVisible(enabled)
    }catch{
      // A timeout cannot tell us whether the admin hid the section.
    }
    finally{pending=false}
  }
  check()
  const timer=setInterval(check,15000)
  document.addEventListener('visibilitychange',check)
  return ()=>{
    active=false
    clearInterval(timer)
    document.removeEventListener('visibilitychange',check)
  }
},[page,url])
return [visible,setVisible]
}

export default function Home(){
const [te,setTe]=useState(false)
const [page,go]=useState('home')
const {allowed:newYear,publicOpen}=useNewYear(page!=='admin')
const [greetingDismissed,dismissGreeting]=useState(false)
const greetingDialog=useRef(null)
const showGreeting=publicOpen&&!greetingDismissed&&!['poster','new-year','admin'].includes(page)
useEffect(()=>{
  if(showGreeting)greetingDialog.current?.showModal()
},[showGreeting])
const puzzleSession=useRef(false)
const [puzzleVisible,setPuzzleVisible]=useSectionVisibility(page,'/api/puzzle?visibility=1')
const [albumsVisible,setAlbumsVisible]=useSectionVisibility(page,'/api?albumVisibility=1')
const [menu,toggle]=useState(false)
const [usage,setUsage]=useState(null)
const registration=useRef(null)
useEffect(()=>{
  registration.current??=recordUsage()
  if(page!=='usage'){setUsage(null);return}
  let active=true
  setUsage(null)
  registration.current.then(()=>fetch('/api/usage',{cache:'no-store'}))
    .then(res=>{if(!res.ok)throw Error();return res})
    .then(res=>res.json()).then(data=>{if(active)setUsage(data)})
    .catch(()=>{if(active)setUsage({error:true})})
  return ()=>{active=false}
},[page])
const [search,setSearch]=useState('')
const [memberSearch,setMemberSearch]=useState('')
const [donorSort,setDonorSort]=useState('name')
const [mediaType,setMediaType]=useState('all')
const [mediaYear,setMediaYear]=useState('all')
const [lightbox,setLightbox]=useState(null)
const [selectedMember,setSelectedMember]=useState(null)
const [err,setErr]=useState('')
const [data,setData]=useState(live?null:[sample,demo,[{name:'Anil',amount:5100},{name:null,amount:1100},{name:'Lakshmi',amount:null}]])
const heroRef=useRef(null)
const parallaxRef=useRef({tx:0,ty:0,cx:0,cy:0,raf:0})

function scheduleParallax(){
const st=parallaxRef.current
if(st.raf)return
const step=()=>{
st.cx+=(st.tx-st.cx)*.09
st.cy+=(st.ty-st.cy)*.09
const el=heroRef.current
if(el){
el.style.setProperty('--mx',st.cx.toFixed(4))
el.style.setProperty('--my',st.cy.toFixed(4))
}
if(Math.abs(st.tx-st.cx)>.002||Math.abs(st.ty-st.cy)>.002){
st.raf=requestAnimationFrame(step)
}else{
st.raf=0
}
}
st.raf=requestAnimationFrame(step)
}

function onHeroMove(e){
const el=heroRef.current
if(!el)return
const r=el.getBoundingClientRect()
parallaxRef.current.tx=Math.max(-1,Math.min(1,((e.clientX-r.left)/r.width-.5)*2))
parallaxRef.current.ty=Math.max(-1,Math.min(1,((e.clientY-r.top)/r.height-.5)*2))
scheduleParallax()
}

function onHeroLeave(){
parallaxRef.current.tx=0
parallaxRef.current.ty=0
scheduleParallax()
}

useEffect(()=>()=>cancelAnimationFrame(parallaxRef.current.raf),[])

const refreshId=useRef(0)
async function refresh(){
if(!live)return
const request=++refreshId.current
try{
const [s,c,d]=await Promise.all(['settings','content','supporters'].map(x=>list(x)))
if(request!==refreshId.current)return
setData([s[0]||sample,c,d]);setErr('')
}catch(e){if(request===refreshId.current)setErr(e.message)}
}

useEffect(()=>{
try{setTe(localStorage.getItem('lang')==='te')}catch{}
function route(){
const hash=location.hash.slice(1)
const destination=hash==='memory'?'puzzle':Object.hasOwn(pages,hash)?hash:'home'
if(puzzleSession.current&&destination!=='puzzle'){
  const leave=document.documentElement.lang==='te'
    ?'ఆట నుండి బయటకు వెళ్లాలా? పూర్తి చేసిన స్థాయులు సేవ్ అవుతాయి.'
    :'Leave Picture Puzzle? Completed levels are saved, but an unfinished round will be lost.'
  if(!window.confirm(leave)){
    window.history.replaceState(window.history.state,'','#puzzle')
    return
  }
  puzzleSession.current=false
}
go(destination)
toggle(false);window.scrollTo(0,0)
}
route();refresh()
window.addEventListener('hashchange',route)
return()=>window.removeEventListener('hashchange',route)
},[])

useEffect(()=>{document.documentElement.lang=te?'te':'en'},[te])

useEffect(()=>{
if(!lightbox)return
const onKey=e=>{if(e.key==='Escape')setLightbox(null)}
window.addEventListener('keydown',onKey)
return()=>window.removeEventListener('keydown',onKey)
},[lightbox])

const t=(a,b)=>te?b:a
const tr=(a,k)=>(te&&a?.[k+'_te'])||a?.[k]||''
const brand=t('Raising Star Youth','రైజింగ్ స్టార్ యూత్')

const [s,items,donors]=data??[sample,[],[]]
const fest=getGaneshFestival()
const displayStart=fest.start
const displayEnd=fest.end
const all=k=>items.filter(x=>contentKind(x)===k)
const members=sortMembers(all('member'))
const events=[...all('event')].sort((a,b)=>Date.parse(a.starts)-Date.parse(b.starts))
const upcomingEvents=events.filter(e=>!e.starts||Date.parse(e.starts)>=Date.now()-86400000)
const announcements=all('announcement')
const albums=albumsVisible?all('album').filter(a=>isDriveAlbum(a.url)):[]
const gallery=items.filter(x=>['video','photo'].includes(contentKind(x)))
const years=[...new Set(gallery.map(x=>x.year).filter(Boolean))].sort((a,b)=>b-a)
const filteredGallery=gallery.filter(a=>(mediaType==='all'||a.kind===mediaType)&&(mediaYear==='all'||String(a.year)===String(mediaYear)))

const totalDonated=donors.reduce((sum,d)=>sum+(Number(d.amount)||0),0)
const visibleMembers=members.filter(m=>{
const q=memberSearch.trim().toLowerCase()
if(!q)return true
return (m.title||'').toLowerCase().includes(q)||(m.title_te||'').toLowerCase().includes(q)||(m.detail||'').toLowerCase().includes(q)
})
const foundDonors=donors
.filter(a=>(a.name||t('Anonymous','అజ్ఞాత')).toLowerCase().includes(search.trim().toLowerCase()))
.sort((a,b)=>donorSort==='amount'?(Number(b.amount)||0)-(Number(a.amount)||0):String(a.name||'zzz').localeCompare(String(b.name||'zzz')))

const fmtDate=(v,time=false)=>v?new Date(v).toLocaleString(te?'te-IN':'en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',...(time?{hour:'numeric',minute:'2-digit'}:{})}):''
const monthDay=v=>{
if(!v)return {mon:'TBA',day:'--'}
const d=new Date(v)
return {
mon:d.toLocaleString('en-IN',{timeZone:'Asia/Kolkata',month:'short'}),
day:d.toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit'}),
}
}
const mapUrl=a=>a?.url?.startsWith('https://')?a.url:'https://maps.google.com/?q='+encodeURIComponent(a?.detail||s.address||'Jaggayyapeta')
const empty=<div className="emptyBox">{t('Updates coming soon.','వివరాలు త్వరలో.')}</div>
const albumSection=<section>
<div className="sectionHead">
<div><h2 className="ornament">{t('Photo Albums','ఫోటో ఆల్బమ్‌లు')}</h2>
<p className="sectionSub">{t('Choose an album to view or download photos in Google Drive.','Google Driveలో ఫోటోలు చూడటానికి లేదా డౌన్‌లోడ్ చేయడానికి ఆల్బమ్‌ను ఎంచుకోండి.')}</p></div>
<span className="countBadge">{albums.length}</span>
</div>
{!albums.length?empty:<div className="albumGrid">{albums.map(a=>
<a className="albumLink" key={a.id} href={a.url} target="_blank" rel="noopener noreferrer">
<svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 5a2 2 0 0 1 2-2h6l3 3h7a2 2 0 0 1 2 2v1H2zm0 6h20v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/></svg>
<strong>{tr(a,'title')}</strong><span aria-hidden="true">↗</span>
</a>)}</div>}
</section>
const link=k=><a key={k} className={page===k?'active':''} href={'#'+k} onClick={()=>toggle(false)}>{t(...pages[k])}</a>

function renderEventCard(a,i){
const md=monthDay(a.starts)
const past=a.starts&&Date.parse(a.starts)<Date.now()-3600000
return <article className="eventCard" key={a.id||i}>
<div className="dateBadge"><span className="mon">{md.mon}</span><span className="day">{md.day}</span></div>
<div>
<div className="eventMeta">
<span className={'statusTag '+(past?'statusPast':'statusUpcoming')}>{past?t('Completed','పూర్తయింది'):t('Upcoming','రాబోయేది')}</span>
{a.starts&&<span className="timeChip">🕒 {fmtDate(a.starts,true)} IST</span>}
</div>
<h3>{tr(a,'title')}</h3>
{tr(a,'detail')&&<p>📍 {tr(a,'detail')}</p>}
</div>
<div className="eventAction">
<a className="btn btnSoft btnSm" href={mapUrl(a)} target="_blank" rel="noreferrer">{t('Open Map','మ్యాప్')} ↗</a>
</div>
</article>
}

return <>
{showGreeting&&<dialog ref={greetingDialog} className="newYearGreeting" aria-labelledby="newYearTitle"
  onClose={()=>dismissGreeting(true)}>
  <img src={s.logo||'/rsy-logo.jpg'} width="86" height="86" alt="Raising Star Youth"/>
  <h2 id="newYearTitle">{t('Happy New Year!','నూతన సంవత్సర శుభాకాంక్షలు!')}</h2>
  <strong>2027</strong>
  <p>{t('Choose one of two New Year posters, add your name and photo, and share it with friends.','రెండు నూతన సంవత్సర పోస్టర్లలో ఒకటి ఎంచుకుని, మీ పేరు, ఫోటో జోడించి స్నేహితులతో పంచుకోండి.')}</p>
  <a className="btn btnGold" href="#new-year" onClick={()=>dismissGreeting(true)}>{t('Create my poster','నా పోస్టర్ తయారు చేయండి')}</a>
  <button className="btnGhost" type="button" onClick={()=>dismissGreeting(true)}>{t('Maybe later','తర్వాత')}</button>
</dialog>}
<header>
<div className="bar">
{page==='puzzle'?<>
<div className="brand"><img src={s.logo||'/rsy-logo.jpg'} alt=""/><span className="brandTitle">{brand}</span></div>
<div className="headerActions">
<button type="button" className="language" onClick={()=>{const next=!te;setTe(next);try{localStorage.setItem('lang',next?'te':'en')}catch{}}}>{t('తెలుగు','English')}</button>
<a className="btn btnGold btnSm" href="#home">{t('Exit game','బయటకు')}</a>
</div>
</>:<>
<a className="brand" href="#home">
<img src={s.logo||'/rsy-logo.jpg'} alt=""/>
<span className="brandTitle">{brand}</span>
</a>
<nav className={menu?'open':''}>{Object.keys(pages).filter(k=>k!=='new-year'&&(k!=='album'||albumsVisible)&&(k!=='puzzle'||puzzleVisible)).map(link)}</nav>
<div className="headerActions">
<a className="igHeaderBtn" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="@raising_star_youth"><InstagramIcon size={17}/></a>
<button type="button" className="language" onClick={()=>{const next=!te;setTe(next);try{localStorage.setItem('lang',next?'te':'en')}catch{}}}>{t('తెలుగు','English')}</button>
<a className={'adminBtn'+(page==='admin'?' active':'')} href="#admin">{t('Admin','నిర్వాహకులు')}</a>
<button type="button" aria-label="Menu" className="menu" onClick={()=>toggle(!menu)}>{menu?'×':'☰'}</button>
</div>
</>}
</div>
</header>

<main className={page==='home'?'homeMain':''}>
{!live&&<div className="demoBanner">✦ {t('Preview mode — connect Firebase & Supabase in .env.local for live data','నమూనా మోడ్ — లైవ్ డేటా కోసం .env.local లో కనెక్ట్ చేయండి')}</div>}
{err&&<div className="alert alertErr">{err} <button onClick={refresh}>Retry</button></div>}

<AppMessages page={page} t={t}/>
{page==='home'&&<>
<section className="hero" ref={heroRef} onMouseMove={onHeroMove} onMouseLeave={onHeroLeave}>
<img className="heroBg" fetchPriority="high" src="/home-ganesh.jpg?v=2" alt={t('Lord Ganesh','గణేశుడు')}/>
<div className="heroAura"/>
<div className="heroScrim"/>
<div className="heroCircles heroCirclesLeft">
{[
['/hero-circle-ganesh-left-1.jpg','2019'],
['/hero-circle-ganesh-left-2.jpg?v=2','2021'],
['/hero-circle-ganesh-left-3.jpg','2022'],
].map(([src,yr])=><figure className="heroCircleItem" key={yr}>
<div className="heroCircleWrap">
<span className="heroCircleFrame"><img className="heroCircleImg heroCircleFace" src={src} alt={t('Lord Ganesh ','గణేశుడు ')+yr}/></span>
</div>
<figcaption className="heroYear">{yr}</figcaption>
</figure>)}
</div>
<div className="heroCircles">
{[
['/hero-circle-ganesh-3.jpg','2023'],
['/hero-circle-ganesh-2-face.jpg','2024'],
['/hero-circle-ganesh-face.jpg','2025'],
].map(([src,yr])=><figure className="heroCircleItem" key={yr}>
<div className="heroCircleWrap">
<span className="heroCircleFrame"><img className="heroCircleImg heroCircleFace" src={src} alt={t('Lord Ganesh ','గణేశుడు ')+yr}/></span>
</div>
<figcaption className="heroYear">{yr}</figcaption>
</figure>)}
</div>
<div className="heroInner">
<div className="heroCopy">
<h1>{t('Ganesh','వినాయక')} <em>{t('Chaturthi','చవితి')}</em></h1>
<p className="heroQuote" lang="te"><img src={handwriting.src} width={handwriting.width} height={handwriting.height} alt="మనల్ని ఎవడ్రా ఆపేది!"/></p>
<div className="heroActions">
<a className="btn btnGold" href={publicOpen?'#new-year':'#poster'}>✧ {publicOpen?t('New Year Poster','నూతన సంవత్సర పోస్టర్'):t('Create Poster','పోస్టర్ తయారు చేయండి')}</a>
<a className="btn btnGhost" href="#event">{t('View Schedule','కార్యక్రమాలు')} →</a>
</div>
</div>
<div className="heroRight">
<p className="heroDates">🪔 {fmtDate(displayStart)} – {fmtDate(displayEnd)}</p>
<div className="heroCountLabel">✦ {t('Countdown to Ganesh Chaturthi','వినాయక చవితికి ఇంకా')}</div>
<Countdown t={t}/>
</div>
</div>
</section>

{data&&<>
{puzzleVisible&&<a href="#puzzle" className="gameInvite">
  <span className="gameFan" aria-hidden="true"><i>✦</i><i>🧩</i><i>✦</i></span>
  <span><strong>{t(...pages.puzzle)}</strong>{t('Solve the picture to unlock the next round.','చిత్రాన్ని పూర్తి చేసి తదుపరి రౌండ్ ఆడండి.')}</span>
  <span className="btn btnGold">{t('Play now','ఆడండి')} →</span>
</a>}
<div className="statsStrip">
<a className="statCard" href="#event">
<span className="statLabel">{t('Events','కార్యక్రమాలు')}</span>
<span className="statValue">{events.length}</span>
<span className="statHint">{upcomingEvents[0]?fmtDate(upcomingEvents[0].starts):t('View schedule','వివరాలు చూడండి')} →</span>
</a>
<a className="statCard" href="#member">
<span className="statLabel">{t('Youth Members','సభ్యులు')}</span>
<span className="statValue">{members.length}</span>
<span className="statHint">{t('Committee team','కమిటీ సభ్యులు')} →</span>
</a>
<a className="statCard" href="#gallery">
<span className="statLabel">{t('Gallery','చిత్రాలు')}</span>
<span className="statValue">{gallery.length+albums.length}</span>
<span className="statHint">{albums.length?t('Albums, photos & videos','ఆల్బమ్‌లు, ఫోటోలు & వీడియోలు'):t('Photos & videos','ఫోటోలు & వీడియోలు')} →</span>
</a>
<a className="statCard" href="#donor">
<span className="statLabel">{t('Public Donations','దాతల సహకారం')}</span>
<span className="statValue">{totalDonated>0?'₹'+totalDonated.toLocaleString('en-IN'):donors.length}</span>
<span className="statHint">{donors.length} {t('supporters','దాతలు')} →</span>
</a>
</div>

{albums.length>0&&albumSection}

<div className="sectionHead">
<div>
<h2 className="ornament">{t('Announcements','ప్రకటనలు')}</h2>
<p className="sectionSub">{t('Latest festival updates from the committee','కమిటీ నుండి తాజా ప్రకటనలు')}</p>
</div>
</div>
{!announcements.length?empty:<div className="announceGrid">
{announcements.map((a,i)=><article className="announceCard" key={a.id||i}>
<span className="announceIcon">✿</span>
<div><h3>{tr(a,'title')}</h3><p>{tr(a,'detail')}</p></div>
</article>)}
</div>}

{events.length>0&&<>
<div className="sectionHead">
<div>
<h2 className="ornament">{t('Schedule Highlights','ముఖ్య కార్యక్రమాలు')}</h2>
<p className="sectionSub">{t('Upcoming pujas and celebrations','రాబోయే పూజలు మరియు ఉత్సవాలు')}</p>
</div>
<a className="btn btnSoft btnSm" href="#event">{t('All events','అన్ని కార్యక్రమాలు')} →</a>
</div>
<div className="eventList">{(upcomingEvents.length?upcomingEvents:events).slice(0,3).map(renderEventCard)}</div>
</>}

<section className="posterBanner">
<div>
<h3>{publicOpen?t('Make your New Year 2027 poster','మీ నూతన సంవత్సర 2027 పోస్టర్ తయారు చేయండి'):t('Make your Ganesh Chaturthi poster','మీ వినాయక చవితి పోస్టర్ తయారు చేయండి')}</h3>
<p>{t('Add your name and optional photo — download or share straight to WhatsApp status.','మీ పేరు మరియు ఫోటోతో WhatsApp స్టేటస్ కోసం డౌన్‌లోడ్ లేదా షేర్ చేయండి.')}</p>
</div>
<a className="btn" href={publicOpen?'#new-year':'#poster'}>✧ {publicOpen?t('Open New Year posters','నూతన సంవత్సర పోస్టర్లు'):t('Open Poster Maker','పోస్టర్ తయారీ')}</a>
</section>
</>}
</>}

{page==='event'&&<>
<div className="sectionHead pageHead">
<div><h2 className="ornament">{t(...pages.event)}</h2><p className="sectionSub">{t('Festival timings in India Standard Time (IST)','భారత ప్రామాణిక సమయం (IST) లో')}</p></div>
<span className="countBadge">{events.length} {t('events','కార్యక్రమాలు')}</span>
</div>
{!events.length?empty:<div className="eventList">{events.map(renderEventCard)}</div>}
</>}

{page==='album'&&albumsVisible===false&&<p className="emptyBox">{t('Albums are currently unavailable.','ప్రస్తుతం ఆల్బమ్‌లు అందుబాటులో లేవు.')} <a href="#gallery">{t(...pages.gallery)}</a></p>}
{((page==='album'&&albumsVisible)||(page==='gallery'&&albums.length>0))&&albumSection}

{page==='gallery'&&(gallery.length>0||!albums.length)&&<>
<div className="sectionHead pageHead">
<div><h2 className="ornament">{albums.length?t('Photos & Videos','ఫోటోలు & వీడియోలు'):t(...pages.gallery)}</h2><p className="sectionSub">{t('Tap any photo to view full screen','పెద్దగా చూడటానికి ఫోటోపై క్లిక్ చేయండి')}</p></div>
<span className="countBadge">{filteredGallery.length}</span>
</div>
<div className="toolbar">
<div className="pillRow">
{[['all','All','అన్నీ'],['photo','Photos','ఫోటోలు'],['video','Videos','వీడియోలు']].map(([k,en,tl])=><button key={k} type="button" className={'pill '+(mediaType===k?'active':'')} onClick={()=>setMediaType(k)}>{t(en,tl)}</button>)}
</div>
{years.length>0&&<div className="pillRow">
<button type="button" className={'pill '+(mediaYear==='all'?'active':'')} onClick={()=>setMediaYear('all')}>{t('All years','అన్నీ')}</button>
{years.map(y=><button key={y} type="button" className={'pill '+(String(mediaYear)===String(y)?'active':'')} onClick={()=>setMediaYear(y)}>{y}</button>)}
</div>}
</div>
{!filteredGallery.length?empty:<div className="galleryGrid">
{filteredGallery.map((a,i)=><article className="mediaCard" key={a.id||i}>
<div className="mediaThumb" onClick={()=>a.kind==='photo'&&a.image&&setLightbox({src:a.image,title:tr(a,'title'),year:a.year})}>
{a.kind==='video'?<iframe loading="lazy" title={a.title} src={'https://www.youtube-nocookie.com/embed/'+youtube(a.url)} allowFullScreen/>:<img loading="lazy" src={a.image} alt={tr(a,'title')}/>}
</div>
<div className="mediaCaption"><p>{tr(a,'title')}</p>{a.year&&<span className="yearTag">{a.year}</span>}</div>
</article>)}
</div>}
</>}

{page==='member'&&<>
<div className="sectionHead pageHead">
<div><h2 className="ornament">{t(...pages.member)}</h2><p className="sectionSub">{t('Raising Star Youth organizing committee','రైజింగ్ స్టార్ యూత్ కమిటీ సభ్యులు')}</p></div>
<span className="countBadge">{visibleMembers.length} {t('members','సభ్యులు')}</span>
</div>
{members.length>4&&<div className="toolbar">
<input className="searchInput" type="search" placeholder={t('Search member name or role…','పేరు లేదా పదవితో వెతకండి…')} value={memberSearch} onChange={e=>setMemberSearch(e.target.value)}/>
</div>}
{!visibleMembers.length?empty:<div className="memberGrid">
{visibleMembers.map((m,i)=><article className="memberCard" key={m.id||i}>
<div className="memberAvatar">
{m.image?<img src={m.image} alt={tr(m,'title')} loading="lazy"/>:<span className="memberInitial">{initials(tr(m,'title'))}</span>}
</div>
<h3 className="memberName" title={tr(m,'title')}>{tr(m,'title')}</h3>
{tr(m,'detail')&&<span className="memberRole" title={tr(m,'detail')}>{tr(m,'detail')}</span>}
<button type="button" className="memberIdBtn" onClick={()=>setSelectedMember({member:m,order:members.indexOf(m)+1})}>🪪 {t('ID Card','ID కార్డ్')}</button>
</article>)}
</div>}
</>}

{page==='donor'&&<>
<div className="sectionHead pageHead">
<div><h2 className="ornament">{t(...pages.donor)}</h2><p className="sectionSub">{t('Shown only with donor permission','దాతల అనుమతితో మాత్రమే చూపబడుతున్నాయి')}</p></div>
</div>
<div className="donorSummary">
<div className="statCard"><span className="statLabel">{t('Public Total','మొత్తం విరాళాలు')}</span><span className="statValue">₹{totalDonated.toLocaleString('en-IN')}</span></div>
<div className="statCard"><span className="statLabel">{t('Public Supporters','దాతల సంఖ్య')}</span><span className="statValue">{donors.length}</span></div>
</div>
<section className="card">
<div className="toolbar">
<input className="searchInput" type="search" placeholder={t('Search by public name…','పేరుతో వెతకండి…')} value={search} onChange={e=>setSearch(e.target.value)}/>
<div className="pillRow">
<button type="button" className={'pill '+(donorSort==='name'?'active':'')} onClick={()=>setDonorSort('name')}>{t('Name A–Z','పేరు')}</button>
<button type="button" className={'pill '+(donorSort==='amount'?'active':'')} onClick={()=>setDonorSort('amount')}>{t('Highest Amount','మొత్తం')}</button>
</div>
</div>
{!foundDonors.length?<div className="emptyBox">{t('No matching donors','దాతలు కనబడలేదు')}</div>:<div className="donorList">
{foundDonors.map((a,i)=>{
const label=a.name||t('Anonymous','అజ్ఞాత')
return <div key={i} className="donorRow">
<div className="donorPerson"><span className="donorMonogram">{initials(label)}</span><span className="donorName">{label}</span></div>
<span className="donorAmt">{a.amount!=null?'₹'+Number(a.amount).toLocaleString('en-IN'):''}</span>
</div>
})}
</div>}
</section>
</>}

{page==='contact'&&<>
<div className="sectionHead pageHead">
<div><h2 className="ornament">{t(...pages.contact)}</h2><p className="sectionSub">{brand}</p></div>
</div>
<div className="contactGrid">
<section className="card contactItem">
<span className="contactLabel">📍 {t('Festival Venue','వేదిక')}</span>
<span className="contactValue">{tr(s,'address')||brand}</span>
<div><a className="btn btnSoft btnSm" href={VENUE_MAP_URL} target="_blank" rel="noreferrer">{t('Open Google Maps','మ్యాప్ తెరవండి')} ↗</a></div>
</section>
<section className="card contactItem">
<span className="contactLabel">📅 {t('Festival Dates','ఉత్సవ తేదీలు')}</span>
<span className="contactValue">{fmtDate(displayStart)} – {fmtDate(displayEnd)}</span>
</section>
<section className="card contactItem">
<span className="contactLabel">📞 {t('Phone','ఫోన్')}</span>
{s.phone?<a className="contactValue" href={'tel:'+s.phone}>{s.phone}</a>:<span>{t('Coming soon','త్వరలో')}</span>}
</section>
<section className="card contactItem">
<span className="contactLabel">✉️ {t('Email','ఇమెయిల్')}</span>
{s.email?<a className="contactValue" href={'mailto:'+s.email}>{s.email}</a>:<span>{t('Coming soon','త్వరలో')}</span>}
</section>
<section className="card contactItem contactIg">
<span className="contactLabel igLabel"><span className="igBadge"><InstagramIcon size={15}/></span> Instagram</span>
<a className="contactValue" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">@raising_star_youth</a>
<div><a className="btn btnIg btnSm" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer"><InstagramIcon size={15}/> {t('Follow on Instagram','Instagram లో ఫాలో అవ్వండి')} ↗</a></div>
</section>
</div>
</>}

{page==='puzzle'&&(puzzleVisible&&(data||err)
  ?<PicturePuzzle session={puzzleSession} photos={all('puzzle')} t={t} tr={tr} onHidden={()=>setPuzzleVisible(false)}/>
  :<p className="emptyBox" role="status">{puzzleVisible===false?t('The admin has paused the puzzle. Your completed levels are saved.','నిర్వాహకులు ఆటను ఆపారు. పూర్తి చేసిన స్థాయులు భద్రంగా ఉన్నాయి.'):t('Connecting to Picture Puzzle…','చిత్ర పజిల్ తెరుస్తున్నాం…')}</p>)}
{page==='new-year'&&<section className="yearStudio">
<h2 className="ornament">{t('New Year 2027 Posters','నూతన సంవత్సర 2027 పోస్టర్లు')}</h2>
{newYear?<Poster {...{s,t,tr,items}} newYear/>:
<p role="status">{newYear===null?t('Checking access…','తనిఖీ చేస్తోంది…'):t('Available on January 1, 2027 (IST). Admins can preview from December 31.','జనవరి 1, 2027న అందుబాటులో ఉంటుంది. నిర్వాహకులకు డిసెంబర్ 31 నుంచి అందుబాటులో ఉంటుంది.')}</p>}
</section>}

{page==='poster'&&<>
<div className="sectionHead pageHead">
<div><h2 className="ornament">{t('Poster Maker','పోస్టర్ తయారీ')}</h2><p className="sectionSub">{t('Create a custom festival greeting for WhatsApp or Instagram','WhatsApp మరియు Instagram కోసం మీ స్వంత పోస్టర్')}</p></div>
</div>
<Poster {...{s,t,tr,items}}/>
</>}

{page==='usage'&&<section className="userTotals" aria-live="polite">
{usage?.error?t('Counts unavailable','గణాంకాలు అందుబాటులో లేవు'):<>
<UserTotal label={t('Web users','వెబ్ వినియోగదారులు')} total={usage?.web}/>
<UserTotal label={t('App users','యాప్ వినియోగదారులు')} total={usage?.app}/>
</>}
</section>}
{page==='admin'&&<Admin refresh={refresh} onPuzzleVisibility={setPuzzleVisible} albumsVisible={albumsVisible} onAlbumVisibility={setAlbumsVisible}/>}
</main>

<footer>
<a className="footerIg" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Raising Star Youth on Instagram">
<span className="igBadge"><InstagramIcon size={16}/></span>
<span>@raising_star_youth</span>
</a>
<div className="footerBrand" lang="en">
<img src="/vvv.webp" alt="" width="56" height="56" loading="lazy"/>
<div className="vvvCredit">
<small>Designed &amp; developed by</small>
<strong><span className="sr-only">Triple V</span><span aria-hidden="true"><b>V</b><b>V</b><b>V</b></span></strong>
<span>Vision · Voice · Value</span>
</div>
</div>
</footer>

{selectedMember&&<MemberCard member={selectedMember.member} order={selectedMember.order} te={te} onClose={()=>setSelectedMember(null)}/>}

{lightbox&&<div className="lightbox" onClick={()=>setLightbox(null)}>
<div className="lightboxInner" onClick={e=>e.stopPropagation()}>
<img src={lightbox.src} alt={lightbox.title}/>
<div className="lightboxBar">
<span><b>{lightbox.title}</b>{lightbox.year?' • '+lightbox.year:''}</span>
<div className="pillRow">
<a className="btn btnSoft btnSm" href={lightbox.src} target="_blank" rel="noreferrer">{t('Open original','అసలు చిత్రం')} ↗</a>
<button type="button" className="btn btnSm" onClick={()=>setLightbox(null)}>{t('Close','మూసివేయి')} ×</button>
</div>
</div>
</div>
</div>}
</>
}
