'use client'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'

const center={x:0,y:0,zoom:1}
const clamp=(value,limit)=>Math.max(-limit,Math.min(limit,value))

export default function MemberCrop({current,label}){
  const input=useRef(null)
  const canvas=useRef(null)
  const drag=useRef(null)
  const [source,setSource]=useState(null)
  const [image,setImage]=useState(null)
  const [error,setError]=useState('')
  const [view,setView]=useState(center)

  function select(value){
    input.current.setCustomValidity(value?'Wait for the portrait preview.':'')
    setError('')
    setImage(null)
    setView(center)
    setSource(value)
  }

  useEffect(()=>{
    if(!source)return
    const img=new Image()
    const local=source instanceof File
    img.crossOrigin='anonymous'
    img.onload=()=>setImage(img)
    img.onerror=()=>{
      const message='Could not open this picture. Choose another or cancel cropping.'
      input.current.setCustomValidity(message)
      setError(message)
    }
    img.src=local?URL.createObjectURL(source):source
    return ()=>{
      img.onload=img.onerror=null
      if(local)URL.revokeObjectURL(img.src)
    }
  },[source])

  const width=image?.naturalWidth||1,height=image?.naturalHeight||1
  const side=Math.min(width,height)/view.zoom
  const maxX=(width-side)/2,maxY=(height-side)/2
  const x=clamp(view.x,maxX),y=clamp(view.y,maxY)
  useLayoutEffect(()=>{
    if(!image)return
    const c=canvas.current
    const ctx=c.getContext('2d')
    ctx.clearRect(0,0,c.width,c.height)
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(image,maxX-x,maxY-y,side,side,0,0,c.width,c.height)
    input.current.setCustomValidity('')
  },[image,maxX,maxY,x,y,side])

  function move(e){
    const start=drag.current
    if(!start||start.id!==e.pointerId)return
    const scale=side/e.currentTarget.getBoundingClientRect().width
    setView({...view,x:clamp(start.x+(e.clientX-start.left)*scale,maxX),
      y:clamp(start.y+(e.clientY-start.top)*scale,maxY)})
  }

  return <div className="spanFull memberCrop">
    <label>{label}
      <input ref={input} type="file" name="image" required={!current}
        accept="image/png,image/jpeg,image/webp" onChange={e=>select(e.target.files[0]||null)}/>
    </label>
    {!source&&current&&<div className="imgPreviewBox">
      <img src={current} alt="Current member"/>
      <button type="button" onClick={()=>select(current)}>Crop current photo</button>
    </div>}
    {error&&<span role="alert">{error}</span>}
    {source&&!image&&!error&&<span>Loading portrait…</span>}
    {image&&<>
      <p className="sectionSub">Drag to center the face. Save changes to apply this crop to the member list and ID card.</p>
      <canvas data-member-crop ref={canvas} width="1200" height="1200" aria-label="Member portrait preview"
        onPointerDown={e=>{
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current={id:e.pointerId,left:e.clientX,top:e.clientY,x,y}
        }} onPointerMove={move} onLostPointerCapture={()=>{drag.current=null}}/>
      <label>Zoom · {view.zoom.toFixed(2)}×
        <input type="range" min="1" max="4" step="0.01" value={view.zoom}
          onChange={e=>setView({x,y,zoom:Number(e.target.value)})}/>
      </label>
      <button type="button" className="btnSoft" onClick={()=>setView(center)}>Reset crop</button>
    </>}
    {source&&<button type="button" className="btnSoft" onClick={()=>{input.current.value='';select(null)}}>Cancel crop</button>}
  </div>
}
