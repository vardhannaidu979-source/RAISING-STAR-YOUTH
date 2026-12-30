const pictures=['ganesh.webp','hero-circle-ganesh-left-1.jpg','hero-circle-ganesh-2.jpg',
  'hero-circle-ganesh-3.jpg','home-ganesh.jpg','hero-circle-ganesh-face.jpg',
  'hero-circle-ganesh-left-2.jpg','hero-circle-ganesh-2-face.jpg',
  'hero-circle-ganesh-left-3.jpg','hero-circle-ganesh.jpg']

export function rounds(uploads){
  const extras=uploads.filter(p=>p.image).map(p=>({...p,key:p.id}))
  const builtins=pictures.map((file,i)=>({image:'/'+file,key:'g'+i,title:'Ganesh '+(i+1),title_te:'గణేశుడు '+(i+1)}))
  return [3,4,5,6].flatMap(tier=>[...extras,...builtins].map((p,index)=>{
    // Keep completed rounds stable, but rank only identical pictures and grid sizes together.
    const size=index<5?tier:tier+1
    return {...p,size,id:tier+'-'+p.key,scoreId:size+'-'+p.key}
  }))
}

export async function readVisibility(response){
  if(!response.ok)return null
  const data=await response.json().catch(()=>null)
  return typeof data?.enabled==='boolean'?data.enabled:null
}

export function campaignState(levels,done,choice){
  const first=levels.findIndex(p=>!done.includes(p.id))
  const current=levels.findIndex(p=>p.id===choice)
  const index=current>=0?current:Math.max(0,first)
  const following=levels[index+1]
  const next=following&&(done.includes(following.id)||index+1===first)?following:levels[first]
  return {first,index,level:levels[index],next}
}

export function totalTime(ms){
  const pad=n=>String(n).padStart(2,'0')
  const seconds=Math.floor(ms/1000)
  return (seconds>=3600?Math.floor(seconds/3600)+':':'')+pad(Math.floor(seconds/60)%60)+':'+pad(seconds%60)+'.'+String(ms%1000).padStart(3,'0')
}

export function shuffle(size){
  const tiles=Array.from({length:size*size},(_,i)=>i)
  for(let i=tiles.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[tiles[i],tiles[j]]=[tiles[j],tiles[i]]
  }
  if(solved(tiles))tiles.reverse()
  return tiles
}

export const solved=tiles=>tiles.every((value,i)=>value===i)
export function swap(tiles,a,b){
  const next=tiles.slice()
  next[a]=tiles[b]
  next[b]=tiles[a]
  return next
}

export function verifyMoves(tiles,moves){
  if(!Array.isArray(moves)||!moves.length||moves.length>5000)return false
  for(const pair of moves){
    if(!Array.isArray(pair)||pair.length!==2||pair[0]===pair[1]||
      pair.some(i=>!Number.isInteger(i)||i<0||i>=tiles.length))return false
    tiles=swap(tiles,...pair)
  }
  return solved(tiles)
}
