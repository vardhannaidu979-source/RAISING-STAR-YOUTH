export function drawMemberCard(canvas,{frame,photo,name,role,code,year}){
  // Coordinates are measured on the 870 x 1808 artwork.
  canvas.width=2160
  canvas.height=3840
  const scale=canvas.height/1808
  const g=canvas.getContext('2d')
  // Center the full artwork without stretching the portrait or trimming the border.
  const inset=(canvas.width-870*scale)/2
  const surround=g.createLinearGradient(0,0,0,canvas.height)
  surround.addColorStop(0,'#250402')
  surround.addColorStop(.25,'#060403')
  surround.addColorStop(.8,'#060403')
  surround.addColorStop(1,'#241302')
  g.fillStyle=surround
  g.fillRect(0,0,canvas.width,canvas.height)
  g.translate(inset,0)
  g.scale(scale,scale)
  g.imageSmoothingQuality='high'
  g.drawImage(frame,0,0,870,1808)
  g.textAlign='center'

  function label(value,x,y,width,size,color,family='Georgia, "Times New Roman", "Noto Sans Telugu", serif'){
    const text=value.trim().toUpperCase()
    g.save()
    g.font='bold '+size+'px '+family
    const fitted=Math.max(size*.82,Math.min(size,size*width/g.measureText(text).width))
    g.font='bold '+fitted+'px '+family
    const metrics=g.measureText(text)
    const offset=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2
    g.fillStyle=color
    g.fillText(text,x,y+offset,width)
    g.restore()
  }

  g.save()
  g.beginPath()
  g.ellipse(434,792,275,269,0,0,Math.PI*2)
  g.clip()
  if(photo){
    const w=photo.naturalWidth,h=photo.naturalHeight
    const scale=Math.max(550/w,538/h)
    g.drawImage(photo,434-w*scale/2,792-h*scale/2,w*scale,h*scale)
  }else{
    const initials=name.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join('')
    label(initials,434,792,400,150,'#ffdb80')
  }
  g.restore()

  label(name,438,1154,540,94,'#0c0704')
  g.save()
  g.shadowColor='#250000'
  g.shadowBlur=5*scale
  g.shadowOffsetY=3*scale
  label(role,438,1254,266,61,'#fffaf0')
  g.restore()
  g.letterSpacing='2px'
  label('ID   /   '+code,437,1534,442,42,'#ffce63','Arial, sans-serif')
  // The template already includes the 2027 festival year.
  if(String(year)!=='2027'){
    g.fillStyle='#090604'
    g.fillRect(598,1571,104,46)
    label(String(year),649,1595,86,34,'#ffce63','Arial, sans-serif')
  }
}
