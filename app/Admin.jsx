'use client'
import {useEffect,useState} from 'react'
import {upload} from '../lib/db'
import {contentKind,isDriveAlbum} from '../lib/gameCards'
import {totalTime} from '../lib/puzzle'
import MemberCrop from './MemberCrop'
import GalleryCrop from './GalleryCrop'
import {useNewYear} from './useNewYear'
import {MessageFields} from './MessageCard'
import {authErrorMessage,firebaseReady,getAdminToken,sendAdminPasswordReset,signInAdmin,signOutAdmin,verifyAdminEmail} from '../lib/firebase'
import {youtube} from '../lib/sample'

const sections=[
{key:'messages',label:'App messages',icon:'🔔'},
{key:'settings',label:'Settings',icon:'⚙️'},
{key:'member',label:'Members',icon:'👥'},
{key:'event',label:'Events',icon:'📅'},
{key:'announcement',label:'Announcements',icon:'📢'},
{key:'donor',label:'Donors',icon:'🙏'},
{key:'album',label:'Drive Albums',icon:'📁'},
{key:'photo',label:'Photos',icon:'🖼️'},
{key:'puzzle',label:'Picture Puzzle',icon:'🎴'},
{key:'video',label:'Videos',icon:'🎬'},
{key:'template',label:'Templates',icon:'🎨'},
{key:'ganesh',label:'Ganesh Art',icon:'🪔'},
]

const fields={
settings:'logo phone email address address_te',
announcement:'title title_te detail detail_te',
event:'title title_te starts detail detail_te url',
member:'title title_te detail detail_te sort_order image',
donor:'name amount show_name show_amount',
album:'title title_te url',
photo:'title title_te year image',
puzzle:'title title_te image',
video:'title title_te year url',
template:'title title_te style color image',
ganesh:'title title_te image',
}

const types={
logo:'file',image:'file',start_date:'date',end_date:'date',starts:'datetime-local',
show_amount:'checkbox',show_name:'checkbox',year:'number',amount:'number',
sort_order:'number',url:'url',email:'email',color:'color',
}

const fieldLabels={
title:k=>k==='album'?'Album name':k==='member'?'Member name':'Title',
detail:k=>k==='event'?'Venue':k==='member'?'Role (e.g. President)':'Message',
starts:()=>'Date & time (IST)',
url:k=>k==='album'?'Google Drive folder link':k==='video'?'YouTube link':'Map link (optional)',
image:k=>k==='settings'?'Default Ganesh banner':k==='template'?'Ganesh image (optional)':'Picture',
show_name:()=>'Donor agreed to publish name',
show_amount:()=>'Donor agreed to publish amount',
amount:()=>'Amount (₹)',
logo:()=>'Committee logo',
start_date:()=>'Opening date',
end_date:()=>'Closing date',
sort_order:()=>'Display order (1 = first)',
phone:()=>'Phone number',
email:()=>'Contact email',
address:()=>'Address / Venue',
name:()=>'Donor name',
year:()=>'Year',
color:()=>'Theme color',
style:()=>'Frame shape',
}

function sortByOrder(list){
return [...list].sort((a,b)=>(a.sort_order??999999)-(b.sort_order??999999)||String(a.title||'').localeCompare(String(b.title||'')))
}

async function api(token,action,table,id,row,items){
const activeToken=await getAdminToken(token)
const res=await fetch('/api',{
method:'POST',
headers:{Authorization:'Bearer '+activeToken,'Content-Type':'application/json'},
body:JSON.stringify({action,table,id,row,items}),
})
const data=await res.json()
if(!res.ok)throw Object.assign(Error(data.error),{needsVerification:data.needsVerification})
return data
}

export default function Admin({refresh,onPuzzleVisibility,albumsVisible,onAlbumVisibility}){
const [token,setToken]=useState('')
const {allowed:newYear}=useNewYear(Boolean(token))
const [adminEmail,setAdminEmail]=useState('')
const [dbLive,setDbLive]=useState(false)
const [mode,setMode]=useState('login')
const [kind,setKind]=useState('member')
const [rows,setRows]=useState([])
const [counts,setCounts]=useState({})
const [edit,setEdit]=useState(null)
const [msg,setMsg]=useState(null)
const [sendStatus,setSendStatus]=useState(null)
useEffect(()=>{setSendStatus(null)},[kind,token])
const [busy,setBusy]=useState(false)
const [countdown,setDaily]=useState(null)
const [puzzleVisible,setPuzzleVisible]=useState(null)
const [players,setPlayers]=useState(null)
const table=kind==='donor'?'donors':kind==='settings'?'settings':'content'

function notice(text,tone='ok'){setMsg({text,tone})}

async function run(task){
setBusy(true);setMsg(null)
try{await task()}
catch(e){setMsg({text:authErrorMessage(e),tone:'err',needsVerification:e.needsVerification})}
finally{setBusy(false)}
}

async function reloadCounts(activeToken=token){
if(!activeToken||!dbLive)return
try{
const [c,d]=await Promise.all([api(activeToken,'list','content'),api(activeToken,'list','donors')])
const next={donor:d.length}
for(const s of sections){if(s.key!=='settings'&&s.key!=='donor')next[s.key]=c.filter(x=>contentKind(x)===s.key).length}
setCounts(next)
}catch{}
}

async function reload(activeToken=token){
if(kind==='album'){
onAlbumVisibility(null)
const {enabled}=await api(activeToken,'getAlbumVisibility')
onAlbumVisibility(enabled)
}
if(kind==='puzzle'){
setPlayers(null)
setPuzzleVisible(null)
const {enabled}=await api(activeToken,'getPuzzleVisibility')
setPuzzleVisible(enabled)
onPuzzleVisibility(enabled)
}
if(kind==='messages'){
setDaily(null)
const settings=await api(activeToken,'getCountdown')
setDaily(settings.enabled)
setEdit(await api(activeToken,'lastMessage')||{})
return
}
const data=await api(activeToken,'list',table)
let filtered=table==='content'?data.filter(x=>contentKind(x)===kind):data
if(kind==='member')filtered=sortByOrder(filtered)
setRows(filtered)
setEdit(kind==='settings'?data[0]||{} :null)
reloadCounts(activeToken)
}

useEffect(()=>{if(token&&dbLive)run(()=>reload(token))},[kind,token,dbLive])

async function auth(f){
if(!firebaseReady)throw Error('Firebase is not configured. Check NEXT_PUBLIC_FIREBASE_* env vars.')
const email=String(f.get('email')||'').trim()
const password=String(f.get('password')||'')
if(mode==='forgot'){
await sendAdminPasswordReset(email)
notice('Check your email for a password reset link.','info')
return
}
const {token:idToken,email:signedEmail}=await signInAdmin(email,password)
const check=await api(idToken,'check')
setAdminEmail(check.email||signedEmail)
setDbLive(!!check.live)
setToken(idToken)
if(!check.live)notice('Signed in via Firebase. Add SUPABASE_SERVICE_ROLE_KEY to .env.local to manage live data.','info')
}

async function logout(){
await signOutAdmin()
setToken('');setAdminEmail('');setDbLive(false);setRows([]);setEdit(null);setMsg(null);setCounts({})
}

async function save(form){
const f=new FormData(form)
const crop=form.querySelector('[data-member-crop],[data-gallery-crop]')
const activeToken=await getAdminToken(token)
const row=table==='content'?{kind}:{}
if(kind==='video'&&!youtube(f.get('url')))throw Error('Enter a valid YouTube link.')
if(kind==='event'&&f.get('url')&&!String(f.get('url')).startsWith('https://'))throw Error('Use an HTTPS map link.')
for(const k of fields[kind].split(' ')){
const v=f.get(k)
if(types[k]==='file'){
if(k==='image'&&crop)row[k]=await upload(crop,activeToken)
else if(v?.size)row[k]=await upload(v,activeToken)
else if(f.has('remove_'+k))row[k]=null
}else if(types[k]==='checkbox'){
row[k]=!!v
}else if(k==='starts'){
row[k]=new Date(v+':00+05:30').toISOString()
}else if(k==='sort_order'){
const parsed=Number.parseInt(String(v||'').trim(),10)
row[k]=Number.isFinite(parsed)&&parsed>=0?parsed:(rows.length+1)
}else{
row[k]=String(v||'').trim()||null
}
}
if(kind==='album'){
if(!row.title)throw Error('Enter an album name.')
if(!isDriveAlbum(row.url))throw Error('Paste a Google Drive folder link from Share → Copy link.')
Object.assign(row,{kind:'video',style:'drive-album'})
}
if(kind==='puzzle')Object.assign(row,{kind:'photo',style:'puzzle-image'})
const saved=await api(activeToken,'save',table,edit.id,row)
if(kind==='member'&&saved?.id){
const next=sortByOrder([...rows.filter(item=>item.id!==saved.id),saved])
setRows(next)
setCounts(current=>({...current,member:next.length}))
setEdit(null)
void refresh()
}else{
await reload(activeToken)
await refresh()
}
notice('Changes saved successfully.','ok')
}

async function moveMember(index,direction){
const target=index+direction
if(target<0||target>=rows.length)return
await run(async()=>{
const activeToken=await getAdminToken(token)
const ordered=[...rows]
const [moved]=ordered.splice(index,1)
ordered.splice(target,0,moved)
const payload=ordered.map((item,idx)=>({id:item.id,sort_order:idx+1}))
await api(activeToken,'reorder','content',null,null,payload)
setRows(ordered.map((item,idx)=>({...item,sort_order:idx+1})))
await refresh()
notice('Member order updated.','ok')
})
}

async function removeRow(item){
if(!confirm('Delete '+(item.title||item.name)+'?'))return
await run(async()=>{
const activeToken=await getAdminToken(token)
await api(activeToken,'delete',table,item.id)
await reload(activeToken)
await refresh()
notice('Deleted.','ok')
})
}

if(!token){
return <section className="card adminLoginWrap">
<div className="adminLoginHead">
<img src="/rsy-logo.jpg" alt="Raising Star Youth"/>
<h2>{mode==='login'?'Admin Login':'Reset Password'}</h2>
<p className="sectionSub">{mode==='login'?'Sign in with your authorized committee email':'We will send a reset link to your email'}</p>
</div>
{msg&&<div role="status" className={'alert '+(msg.tone==='err'?'alertErr':msg.tone==='info'?'alertInfo':'alertOk')}>{msg.text}</div>}
{msg?.needsVerification&&<button type="button" disabled={busy} onClick={()=>run(async()=>{
await verifyAdminEmail()
notice('Check your inbox for the verification link. Open it, then sign in again.','info')
})}>Send verification email</button>}
<form className="grid gap-3" onSubmit={e=>{e.preventDefault();run(()=>auth(new FormData(e.target)))}}>
<label>Email address<input type="email" name="email" autoComplete="email" placeholder="admin@example.com" required/></label>
{mode!=='forgot'&&<label>Password<input type="password" name="password" autoComplete="current-password" minLength={1} required/></label>}
<button disabled={busy} style={{width:'100%',marginTop:4}}>{busy?'Please wait…':mode==='login'?'Sign in':'Send reset link'}</button>
<button type="button" className="btnSoft" style={{width:'100%'}} onClick={()=>{setMsg(null);setMode(mode==='login'?'forgot':'login')}}>{mode==='login'?'Forgot password?':'Back to login'}</button>
</form>
</section>
}

const currentSec=sections.find(s=>s.key===kind)||sections[0]
const nextOrder=rows.length?Math.max(...rows.map(r=>Number(r.sort_order)||0))+1:1

return <section className="card adminShell">
<div className="adminTop">
<div>
<h2 style={{fontSize:26}}>Admin Studio</h2>
<p className="sectionSub">Signed in as <b>{adminEmail}</b></p>
</div>
<button type="button" className="btnSoft btnSm" onClick={logout}>Logout</button>
</div>

{newYear&&<div className="posterBanner">
<div><h3>Happy New Year 2027</h3>
<p>Preview Royal Gold and Red &amp; Black. Add a name and photo to download.</p></div>
<a className="btn btnGold" href="#new-year">Open New Year posters</a>
</div>}

{msg&&<div role="status" className={'alert '+(msg.tone==='err'?'alertErr':msg.tone==='info'?'alertInfo':'alertOk')}>{msg.text}</div>}

{!dbLive?<div className="alert alertInfo">
Firebase admin login is active. Add <code>SUPABASE_SERVICE_ROLE_KEY</code> to <code>.env.local</code> and restart <code>npm.cmd run dev</code> to load and save festival data.
</div>:<fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0,display:'grid',gap:16}}>
<div className="adminTabs" role="tablist" aria-label="Manage sections">
{sections.map(sec=><button key={sec.key} type="button" role="tab" aria-selected={kind===sec.key} className={'adminTab '+(kind===sec.key?'active':'')} onClick={()=>{setEdit(null);setRows([]);setMsg(null);setKind(sec.key)}}>
<span>{sec.icon}</span><span>{sec.label}</span>
{sec.key!=='settings'&&counts[sec.key]!=null&&<span className="num">{counts[sec.key]}</span>}
</button>)}
</div>

{kind==='album'&&albumsVisible!==null&&<div className="alert alertInfo">
<label className="checkLabel">
<input type="checkbox" role="switch" disabled={busy} checked={albumsVisible} onChange={e=>{
const enabled=e.target.checked
run(async()=>{
const result=await api(token,'setAlbumVisibility',null,null,{enabled})
onAlbumVisibility(result.enabled)
notice(result.enabled?'Drive albums are now visible.':'Drive albums are now hidden.')
})
}}/>
<strong>Show Drive albums to visitors · {albumsVisible?'Enabled':'Disabled'}</strong>
</label>
<small>Turn off to hide the Albums page and its menu link. Saved albums and Google Drive sharing permissions stay unchanged.</small>
</div>}

{kind==='puzzle'&&puzzleVisible!==null&&<div className="alert alertInfo">
<label className="checkLabel">
<input type="checkbox" role="switch" checked={puzzleVisible} onChange={e=>{
const enabled=e.target.checked
run(async()=>{
const result=await api(token,'setPuzzleVisibility',null,null,{enabled})
setPuzzleVisible(result.enabled)
onPuzzleVisibility(result.enabled)
notice(result.enabled?'Picture Puzzle is now visible.':'Picture Puzzle is now hidden.')
})
}}/>
<strong>Show Picture Puzzle to visitors · {puzzleVisible?'On':'Off'}</strong>
</label>
<small>Turning this off closes active games. Saved progress, pictures and scores are kept.</small>
</div>}
{kind==='puzzle'&&<section className="adminList">
<div className="toolbar">
<h3>Puzzle players {players&&'('+players.length+')'}</h3>
<button type="button" className="btnSoft" onClick={()=>run(async()=>{
setPlayers(await api(token,'listPuzzlePlayers'))
})}>{players?'Refresh players':'View players'}</button>
</div>
{players?.length===0&&<p>No online rounds started yet.</p>}
{players?.map(({player,count,levels,ms})=><div className="adminRow" key={player}>
<div style={{flex:1,overflowWrap:'anywhere'}}><strong>{player}</strong><div>{levels} levels · {totalTime(ms)} total · {count} saved scores</div></div>
<button type="button" className="btnDanger btnSm" onClick={()=>{
if(!window.confirm('Delete '+player+' and all their puzzle scores? This ID cannot play again. This cannot be undone.'))return
run(async()=>{
await api(token,'deletePuzzlePlayer',null,null,{player})
setPlayers(list=>list.filter(p=>p.player!==player))
notice('Removed '+player+' and their scores.')
})
}}>Delete player</button>
</div>)}
</section>}
{kind==='messages'?<form className="messageEditor" onSubmit={e=>{
e.preventDefault()
const row=Object.fromEntries(new FormData(e.currentTarget))
if(!window.confirm('Send this notification to subscribed phones?\n\n'+row.title+'\n'+row.body))return
setSendStatus({tone:'Info',text:'Sending to subscribed phones…'})
run(async()=>{
try{
const result=await api(token,'sendMessage',null,null,row)
const {accepted,failed,expired}=result
const summary=accepted?'Push service accepted '+accepted+' notification(s).':failed||expired?'Not sent to any phones.':'Not sent. No phones are subscribed.'
setSendStatus({tone:!accepted?'Err':failed||expired?'Info':'Ok',text:summary+' Failed: '+failed+'. Expired: '+expired+'.',title:row.title})
}catch(error){
setSendStatus({tone:'Err',text:'Send not confirmed. '+error.message,title:row.title})
}
})
}}>
<h3>App messages</h3>
{countdown!==null&&<div className="alert alertInfo">
<label style={{display:'flex',alignItems:'center',gap:10}}>
<input type="checkbox" checked={countdown} onChange={e=>{
const enabled=e.target.checked
run(async()=>{
const saved=await api(token,'setCountdown',null,null,{enabled})
setDaily(saved.enabled)
notice(enabled?'Daily countdown enabled.':'Daily countdown paused.')
})
}}/>
Daily Vinayaka Chavithi countdown
</label>
<small>Scheduled for 9:30 AM IST. Phone notifications only, with no opening popup.</small>
</div>}
<h3>Manual message</h3>
<p>Edit the latest message or write a new one. Only phones with notifications enabled will receive it.</p>
{edit&&<>
<MessageFields edit={edit} setEdit={setEdit}/>
<div role="status" aria-live="polite" aria-atomic="true">
{sendStatus&&<div className={'alert alert'+sendStatus.tone} style={{display:'block',overflowWrap:'anywhere'}}>
{sendStatus.title&&<strong style={{display:'block'}}>{sendStatus.title}</strong>}
{sendStatus.text}
</div>}
</div>
<button type="submit" disabled={busy}>{busy&&sendStatus&&!sendStatus.title?'Sending…':'Send to app users'}</button>
</>}
</form>:edit?<form key={kind+(edit.id||'new')+(edit.sort_order??'')} style={{display:'grid',gap:14}} onSubmit={e=>{e.preventDefault();run(()=>save(e.target))}}>
<div className="toolbar" style={{marginBottom:0}}>
<h3>{edit.id?'Edit ':'Add '}{currentSec.label}</h3>
{kind!=='settings'&&<button type="button" className="btnSoft btnSm" onClick={()=>setEdit(null)}>← Back to list</button>}
</div>
{kind==='settings'&&<div className="alert alertInfo" style={{marginBottom:0}}>
The Home screen background photo, Poster Maker default Ganesh image, and Ganesh Chaturthi countdown update automatically and are locked from Settings.
</div>}

{kind==='album'&&<div className="alert alertInfo">Album names are public when enabled. In Drive, share the folder with your audience as Viewer and allow downloads. Anyone who opens it can copy the link.</div>}
<div className="adminFormGrid">
{fields[kind].split(' ').map(k=>{
const base=k.replace('_te','')
const isTe=k.endsWith('_te')
const type=types[k]||'text'
const v=edit[k]
const required=['title','year','starts','name','amount','start_date','end_date'].includes(k)||k==='detail'&&['event','member'].includes(kind)||k==='url'&&['album','video'].includes(kind)||k==='image'&&!v&&['member','photo','ganesh'].includes(kind)
const full=type==='file'||type==='checkbox'||k==='url'||k==='address'||k==='address_te'||k==='starts'
const labelText=(fieldLabels[base]?fieldLabels[base](kind):base)+(isTe?' (Telugu)':'')+(required?' *':'')

if(kind==='member'&&k==='image')return <MemberCrop key={k} current={v} label={labelText}/>
if((kind==='photo'||kind==='puzzle')&&k==='image')return <GalleryCrop key={k} current={v} label={kind==='puzzle'?'Puzzle image *':labelText}/>
if(type==='checkbox'){
return <label key={k} className={'checkLabel '+(full?'spanFull':'')}>
<input type="checkbox" name={k} defaultChecked={!!v}/>
<span>{labelText}</span>
</label>
}

return <label key={k} className={full?'spanFull':''}>
<span>{labelText}</span>
{k==='style'?<select name={k} defaultValue={v||'arch'}>{['arch','round','frame'].map(a=><option key={a} value={a}>{a[0].toUpperCase()+a.slice(1)}</option>)}</select>:
type==='file'?<>
{v&&<div className="imgPreviewBox"><img src={v} alt="Current"/>{['settings','template'].includes(kind)&&<label className="checkLabel" style={{background:'white'}}><input type="checkbox" name={'remove_'+k}/><span>Use default</span></label>}</div>}
<input type="file" name={k} accept="image/png,image/jpeg,image/webp" required={required}/>
</>:
<input
name={k}
type={type}
min={k==='year'?1900:k==='amount'?0:k==='sort_order'?1:undefined}
step={k==='amount'?'.01':k==='sort_order'?'1':undefined}
required={required}
defaultValue={
k==='starts'&&v?new Date(Date.parse(v)+19800000).toISOString().slice(0,16):
k==='sort_order'?(v??nextOrder):
v??(k==='color'?'#821628':'')
}
/>}
</label>
})}
</div>

<div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
<button type="submit" disabled={busy}>{busy?'Saving…':'Save changes'}</button>
{kind!=='settings'&&<button type="button" className="btnSoft" onClick={()=>setEdit(null)}>Cancel</button>}
</div>
</form>:kind!=='settings'&&<>
<div className="toolbar" style={{marginBottom:0}}>
<div>
<h3>{currentSec.icon} {currentSec.label}</h3>
{kind==='puzzle'&&<p className="sectionSub">Each image adds a round at every difficulty. Square images work best. Built-in puzzles are always available.</p>}
{kind==='member'&&<p className="sectionSub">Use ↑ / ↓ buttons to set the exact display order shown on the Members page.</p>}
</div>
<button type="button" onClick={()=>setEdit(kind==='member'?{sort_order:nextOrder}:{})}>+ Add {kind==='puzzle'?'picture':kind}</button>
</div>

{!rows.length?<div className="emptyBox">No {currentSec.label.toLowerCase()} added yet. Click <b>+ Add {kind==='puzzle'?'picture':kind}</b> to create your first item.</div>:<div className="adminList">
{rows.map((a,i)=><div key={a.id} className="adminRow">
{kind==='member'&&<span className="orderPill" title="Display position">#{i+1}</span>}
{(kind==='member'||kind==='photo'||kind==='puzzle'||kind==='ganesh'||(kind==='template'&&a.image))&&a.image&&<img className={'adminThumb '+(kind==='member'?'':'adminThumbSq')} src={a.image} alt=""/>}
<div className="adminRowInfo">
<div className="adminRowTitle">{a.title||a.name}</div>
<div className="adminRowSub">
{kind==='member'&&(a.detail||'Member')}
{kind==='donor'&&'₹'+Number(a.amount||0).toLocaleString('en-IN')+(a.show_name||a.show_amount?' • Public':' • Hidden')}
{kind==='event'&&a.starts&&new Date(a.starts).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})+' IST'}
{(kind==='photo'||kind==='video')&&a.year}
{kind==='announcement'&&a.detail}
{kind==='template'&&`${a.style||'arch'} • ${a.color||''}`}
</div>
</div>
<div className="adminRowActions">
{kind==='member'&&<>
<button type="button" className="iconBtn" title="Move up" aria-label="Move up" disabled={i===0||busy} onClick={()=>moveMember(i,-1)}>↑</button>
<button type="button" className="iconBtn" title="Move down" aria-label="Move down" disabled={i===rows.length-1||busy} onClick={()=>moveMember(i,1)}>↓</button>
</>}
<button type="button" className="btnSoft btnSm" onClick={()=>setEdit(a)}>Edit</button>
<button type="button" className="btnDanger btnSm" onClick={()=>removeRow(a)}>Delete</button>
</div>
</div>)}
</div>}
</>}
</fieldset>}
</section>
}
