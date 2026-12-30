import {useEffect,useLayoutEffect,useRef,useState} from 'react'

const full={Left:0,Right:0,Top:0,Bottom:0}
const opposite={Left:'Right',Right:'Left',Top:'Bottom',Bottom:'Top'}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))

function adjust(start,edges,dx,dy,minWidth,minHeight){
  if(!edges){
    const x=clamp(dx,-start.Left,start.Right)
    const y=clamp(dy,-start.Top,start.Bottom)
    return {Left:start.Left+x,Right:start.Right-x,Top:start.Top+y,Bottom:start.Bottom-y}
  }
  const next={...start}
  const delta={Left:dx,Right:-dx,Top:dy,Bottom:-dy}
  for(const edge of edges.split(' ')){
    const min=edge==='Left'||edge==='Right'?minWidth:minHeight
    next[edge]=clamp(start[edge]+delta[edge],0,100-min-start[opposite[edge]])
  }
  return next
}

export default function GalleryCrop({current,label}){
  const input=useRef(null)
  const canvas=useRef(null)
  const drag=useRef(null)
  const [file,setFile]=useState(null)
  const [image,setImage]=useState(null)
  const [trim,setTrim]=useState(full)
  const [error,setError]=useState('')

  function select(next){
    input.current.setCustomValidity(next?'Wait for the photo preview.':'')
    setImage(null)
    setError('')
    setTrim(full)
    setFile(next)
  }

  useEffect(()=>{
    if(!file)return
    const img=new Image()
    const local=file instanceof File
    img.crossOrigin='anonymous'
    const url=local?URL.createObjectURL(file):file
    img.onload=()=>setImage(img)
    img.onerror=()=>{
      const message='Could not open this photo. Choose another image.'
      input.current.setCustomValidity(message)
      setError(message)
    }
    img.src=url
    return ()=>{
      img.onload=img.onerror=null
      if(local)URL.revokeObjectURL(url)
    }
  },[file])

  useLayoutEffect(()=>{
    if(!image)return
    const w=image.naturalWidth,h=image.naturalHeight
    const width=w*(100-trim.Left-trim.Right)/100
    const height=h*(100-trim.Top-trim.Bottom)/100
    const scale=Math.min(1,1600/Math.max(width,height))
    const c=canvas.current
    c.width=Math.max(1,Math.round(width*scale))
    c.height=Math.max(1,Math.round(height*scale))
    const ctx=c.getContext('2d')
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(image,w*trim.Left/100,h*trim.Top/100,width,height,0,0,c.width,c.height)
    input.current.setCustomValidity('')
  },[image,trim])

  return <div className="spanFull galleryCrop">
    <label>{label}
      <input ref={input} type="file" name="image" required={!current}
        accept="image/png,image/jpeg,image/webp" onChange={e=>select(e.target.files[0]||null)}/>
    </label>
    {!file&&current&&<div className="imgPreviewBox"><img src={current} alt="Current photo"/>
      <button type="button" onClick={()=>select(current)}>Crop existing photo</button>
    </div>}
    {file&&<button type="button" onClick={()=>{input.current.value='';select(null)}}>Cancel crop</button>}
    {error&&<span role="alert">{error}</span>}
    {file&&!image&&!error&&<span>Loading photo…</span>}
    {image&&<>
      <p className="sectionSub">Drag the corners or sides to crop. Drag inside to move. Save to keep the selected area.</p>
      <canvas ref={canvas} data-gallery-crop={file!==current||Object.values(trim).some(Boolean)?true:undefined} hidden/>
      <div className="cropBackdrop">
        <div className="cropPhoto" style={{width:`min(100%, ${55*image.naturalWidth/image.naturalHeight}vh)`,aspectRatio:image.naturalWidth/image.naturalHeight}}>
          <img src={image.src} draggable={false} alt="Full gallery photo"/>
          <div className="cropFrame" tabIndex={0} role="group" aria-label="Move crop with arrow keys"
            style={{left:trim.Left+'%',right:trim.Right+'%',top:trim.Top+'%',bottom:trim.Bottom+'%'}}
            onPointerDown={e=>{
              if(!e.isPrimary||e.button!==0)return
              const {width,height}=e.currentTarget.parentElement.getBoundingClientRect()
              drag.current={id:e.pointerId,edges:e.target.dataset.edges,start:trim,x:e.clientX,y:e.clientY,width,height}
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerMove={e=>{
              const d=drag.current
              if(!d||d.id!==e.pointerId)return
              setTrim(adjust(d.start,d.edges,100*(e.clientX-d.x)/d.width,100*(e.clientY-d.y)/d.height,
                Math.min(50,6000/d.width),Math.min(50,6000/d.height)))
            }}
            onLostPointerCapture={()=>{drag.current=null}}
            onKeyDown={e=>{
              const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
              if(!delta)return
              e.preventDefault()
              setTrim(adjust(trim,e.target.dataset.edges,...delta,5,5))
            }}>
            {['Top','Right','Bottom','Left','Top Left','Top Right','Bottom Left','Bottom Right'].map(edges=>
              <span className={['cropHandle',...edges.split(' ').map(side=>'crop'+side),edges.includes(' ')?'cropCorner':''].join(' ')} key={edges} data-edges={edges} tabIndex={0} role="group" aria-label={edges+' crop handle, use arrow keys'}/>)}
          </div>
        </div>
      </div>
      <button type="button" onClick={()=>setTrim(full)}>Reset crop</button>
    </>}
  </div>
}
