// The content table supports photos. Reserve a style for game-only uploads.
export function contentKind(item){
  return item.kind==='photo' && item.style==='memory-card' ? 'memory' : item.kind
}
