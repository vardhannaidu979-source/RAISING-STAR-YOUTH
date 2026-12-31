import {messageThemes} from "../lib/messageStyles"

export function MessageFields({edit,setEdit}){
  const theme=edit.theme||'ruby'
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
    <small>Phone notifications only. Supported phones show a colour banner when a colour is selected.</small>
  </>
}
