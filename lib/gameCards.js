// The content table supports photos. Reserve a style for game-only uploads.
export function contentKind(item){
  if(item.kind==='video' && item.style==='drive-album')return 'album'
  return item.kind==='photo' && ['memory-card','puzzle-image'].includes(item.style) ? 'puzzle' : item.kind
}

export function isDriveAlbum(value){
  try{
    const url=new URL(value)
    return url.origin==='https://drive.google.com' && !url.username && !url.password &&
      (/^\/drive\/(?:u\/\d+\/)?folders\/[\w-]+\/?$/.test(url.pathname) ||
       (url.pathname==='/open' && /^[\w-]+$/.test(url.searchParams.get('id')||'')))
  }catch{return false}
}
