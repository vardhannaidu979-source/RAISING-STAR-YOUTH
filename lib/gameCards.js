// The content table supports photos. Reserve a style for game-only uploads.
export function contentKind(item){
  return item.kind==='photo' && ['memory-card','puzzle-image'].includes(item.style) ? 'puzzle' : item.kind
}
