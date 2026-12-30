import {useEffect,useLayoutEffect,useRef,useState} from 'react'

const full={Left:0,Right:0,Top:0,Bottom:0}
const opposite={Left:'Right',Right:'Left',Top:'Bottom',Bottom:'Top'}

export default function GalleryCrop({current,label}){
  const input=useRef(null)
  const canvas=useRef(null)
  const [file,setFile]=useState(null)
  const [image,setImage]=useState(null)
  const [trim,setTrim]=useState(full)
  const [error,setError]=useState('')

  useEffect(()=>{
    if(!file)return
    const img=new Image()
    const url=URL.createObjectURL(file)
    img.onload=()=>setImage(img)
    img.onerror=()=>{
      const message='Could not open this photo. Choose another image.'
      input.current.setCustomValidity(message)
      setError(message)
    }
    img.src=url
    return ()=>{
      img.onload=img.onerror=null
      URL.revokeObjectURL(url)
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
        accept="image/png,image/jpeg,image/webp" onChange={e=>{
          const next=e.target.files[0]||null
          e.target.setCustomValidity(next?'Wait for the photo preview.':'')
          setImage(null)
          setError('')
          setTrim(full)
          setFile(next)
        }}/>
    </label>
    {!file&&current&&<div className="imgPreviewBox"><img src={current} alt="Current photo"/></div>}
    {error&&<span role="alert">{error}</span>}
    {file&&!image&&!error&&<span>Loading photo…</span>}
    {image&&<>
      <p className="sectionSub">Trim each edge, then save to add the photo as shown.</p>
      <canvas ref={canvas} data-gallery-crop aria-label="Gallery crop preview"/>
      <div className="galleryEdges">
        {Object.keys(full).map(edge=><label key={edge}>{edge} · {trim[edge]}%
          <input type="range" min="0" max={95-trim[opposite[edge]]} value={trim[edge]}
            onChange={e=>setTrim({...trim,[edge]:Number(e.target.value)})}/>
        </label>)}
      </div>
      <button type="button" onClick={()=>setTrim(full)}>Reset crop</button>
    </>}
  </div>
}
