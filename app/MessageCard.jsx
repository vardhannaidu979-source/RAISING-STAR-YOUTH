import {messageThemes,messageEffects} from '../lib/messageStyles'
import {useState} from 'react'

export function MessageCard({message,children}){
  return <article className="memberMessage" data-theme={message.theme} data-effect={message.effect}>
    <div className="messageBrand">✦ Raising Star Youth</div>
    <h3>{message.title}</h3>
    <p>{message.body}</p>
    {children}
  </article>
}

export function MessageFields({edit,setEdit}){
  const [replay,setReplay]=useState(0)
  const theme=edit.theme||'ruby',effect=edit.effect||'sparkle'
  function update(e){
    const {name,value}=e.target
    setEdit(previous=>({...previous,[name]:value}))
  }
  return <>
    <label>Title<input name="title" required maxLength={80} value={edit.title||''} onChange={update}/></label>
    <label>Message<textarea name="body" required rows={5} maxLength={500} value={edit.body||''} onChange={update}/></label>
    <label>Colour<select name="theme" value={theme} onChange={update}>
      {Object.entries(messageThemes).map(([key,label])=><option key={key} value={key}>{label}</option>)}
    </select></label>
    {theme!=='plain'&&<>
      <label>Animation<select name="effect" value={effect} onChange={update}>
        {Object.entries(messageEffects).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
      <small>Phone alerts are static. Supported phones also show a colour banner. Open the app for the animated card.</small>
      <MessageCard key={theme+effect+replay} message={{theme,effect,title:edit.title||'Your title',body:edit.body||'Your message will appear here.'}}/>
      {effect!=='none'&&<button type="button" className="btnSoft" onClick={()=>setReplay(n=>n+1)}>Replay animation · Preview only</button>}
    </>}
  </>
}
