import {useEffect,useState,useRef} from 'react'

import {campaignState,rounds,shuffle,solved,swap,totalTime} from '../lib/puzzle.js'
import '@fontsource-variable/fredoka'
import './puzzle.css'
const playerKey='rsy-memory-player'

export default function PicturePuzzle({photos,t,tr,onHidden,session}){
  const [player,setPlayer]=useState(null)
  const [saved,setSaved]=useState(true)
  const [removed,setRemoved]=useState(false)
  useEffect(()=>{
    if(!player)return
    session.current=true
    return ()=>{session.current=false}
  },[player,session])
  useEffect(()=>{
    try{setPlayer(localStorage.getItem(playerKey)||'')}catch{setPlayer('')}
  },[])
  function changePlayer(id){
    setPlayer(id)
    try{
      if(id)localStorage.setItem(playerKey,id)
      else localStorage.removeItem(playerKey)
      setSaved(true)
    }catch{setSaved(false)}
  }
  function createPlayer(event){
    event.preventDefault()
    const name=event.currentTarget.nickname.value.trim()
    if(!name)return
    const suffix=crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().padStart(6,'0')
    changePlayer(name+'-'+suffix)
    setRemoved(false)
  }
  return <section className="puzzle">
    <h2 className="ornament">{t('Picture Puzzle','చిత్ర పజిల్')}</h2>
    <p className="sectionSub">{t('Tap two pieces to swap them, or drag one onto another.','రెండు ముక్కలను నొక్కి వాటి స్థానాలు మార్చండి.')}</p>
    {removed&&<p role="alert">{t('This playing ID was removed. Choose a new nickname to play.','ఈ ఆట ఐడీ తొలగించబడింది. కొత్త పేరు ఎంచుకోండి.')}</p>}
    {player===null?null:!player?<form className="playerForm" onSubmit={createPlayer}>
      <label htmlFor="nickname">{t('Choose a nickname','మారుపేరు ఎంచుకోండి')}</label>
      <input id="nickname" name="nickname" required pattern=".*\S.*" maxLength={20} placeholder={t('Nickname','మారుపేరు')}/>
      <small>{t('Your ID and time appear on the public leaderboard. Progress is saved in this browser.','మీ ఐడీ, సమయం అందరికీ కనిపిస్తాయి. పురోగతి ఈ బ్రౌజర్‌లో ఉంటుంది.')}</small>
      <button className="btn btnGold">{t('Create playing ID','ఆట ఐడీ సృష్టించండి')}</button>
    </form>:<>
      <div className="playerLine">
        <strong>{t('Playing ID','ఆట ఐడీ')} · {player}</strong>
        <button className="btnSoft" onClick={()=>changePlayer('')}>{t('New player','కొత్త ఆటగాడు')}</button>
      </div>
      {!saved&&<p role="status">{t('This ID will last until you leave the game.','ఈ ఆట నుంచి బయటకు వెళ్లేవరకు మాత్రమే ఈ ఐడీ ఉంటుంది.')}</p>}
      <Campaign key={player} {...{player,t,tr,photos,onHidden}} onRemoved={()=>{
        try{localStorage.removeItem('rsy-puzzle:'+player)}catch{}
        changePlayer('')
        setRemoved(true)
      }}/>
    </>}
  </section>
}

function format(ms){
  return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+Math.floor(ms%1000/100)
}

async function api(url,body){
  const res=await fetch('/api/puzzle'+url,{cache:'no-store',signal:AbortSignal.timeout(9000),
    ...(body&&{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})})
  if(!res.ok)throw Object.assign(Error('Unavailable'),{status:res.status})
  return res.json()
}

function Campaign({player,photos,t,tr,onHidden,onRemoved}){
  const levels=rounds(photos)
  const key='rsy-puzzle:'+player
  const [done,setDone]=useState(()=>{
    try{
      const ids=JSON.parse(localStorage.getItem(key))
      if(Array.isArray(ids))return ids
    }catch{}
    return []
  })
  const [choice,choose]=useState(null)
  const [temporary,setTemporary]=useState(false)
  const [version,refresh]=useState(0)
  const {first,index,level,next}=campaignState(levels,done,choice)
  const [advance,setAdvance]=useState(false)
  const nextId=next?.id
  useEffect(()=>{
    if(!advance||!nextId)return
    const timer=setTimeout(()=>{
      setAdvance(false)
      choose(nextId)
    },5000)
    return ()=>clearTimeout(timer)
  },[advance,nextId])
  function selectRound(id){
    setAdvance(false)
    choose(id)
  }
  function complete(){
    setAdvance(index===first&&index<levels.length-1)
    choose(level.id)
    const updated=[...new Set([...done,level.id])]
    setDone(updated)
    try{localStorage.setItem(key,JSON.stringify(updated))}catch{setTemporary(true)}
  }
  return <>
    {temporary&&<p>{t('Progress could not be saved.','పురోగతి సేవ్ కాలేదు.')}</p>}
    <div className="puzzleLayout">
      <div className="playPanel">
        <label className="roundPick">
          <select aria-label={t('Round','రౌండ్')} value={level.id} onChange={e=>selectRound(e.target.value)}>
            {levels.map((p,i)=><option key={p.id} value={p.id} disabled={i!==first&&!done.includes(p.id)}>
              {done.includes(p.id)?'✓ ':i===first?'':'🔒 '}{t('Round','రౌండ్')} {i+1} / {levels.length} · {p.size} × {p.size}
            </option>)}
          </select>
          <strong>{t('Level','స్థాయి')} {index+1} / {levels.length}</strong>
        </label>
        <div className="levelTrack" aria-hidden="true"><i style={{width:100*levels.filter(p=>done.includes(p.id)).length/levels.length+'%'}}/></div>
        <Board number={index+1} advance={advance} key={level.id} {...{level,player,t,tr,complete,onHidden,onRemoved}} refresh={()=>refresh(v=>v+1)}
          cancelAdvance={()=>setAdvance(false)} next={next&&next.id!==level.id?()=>selectRound(next.id):null}/>
      </div>
      <aside className="puzzleRanks">
        <h3>🏆 {t('Leaderboard','ర్యాంకులు')}</h3>
        <Ranking {...{t,version,player}}/>
      </aside>
    </div>
  </>
}

function Board({number,advance,level,player,t,tr,complete,refresh,next,cancelAdvance,onHidden,onRemoved}){
  const {image,size,scoreId:id}=level
  const [phase,setPhase]=useState('idle')
  const [ready,setReady]=useState(false)
  const [failed,setFailed]=useState(false)
  const [tiles,setTiles]=useState([])
  const [pick,select]=useState(null)
  const [clock,tick]=useState(0)
  const [hint,showHint]=useState(false)
  const [status,report]=useState('')
  const game=useRef({})
  const dragging=useRef(null)
  const playing=phase==='play',won=phase==='won'
  // Keep each piece mounted in a fixed order. Only its board position changes.
  const positions=[]
  tiles.forEach((tile,index)=>{positions[tile]=index})
  useEffect(()=>{
    if(phase!=='preview'&&!playing)return
    const timer=setInterval(()=>{
      const elapsed=performance.now()-game.current.start
      tick(elapsed)
      if(elapsed>=0&&!playing)setPhase('play')
    },60)
    return ()=>clearInterval(timer)
  },[phase,playing])
  useEffect(()=>{
    if(!hint)return
    const timeout=setTimeout(()=>showHint(false),2500)
    return ()=>clearTimeout(timeout)
  },[hint])

  async function start(){
    cancelAdvance()
    setPhase('loading')
    report('')
    select(null)
    showHint(false)
    tick(0)
    let run
    try{run=await api('',{id,player})}
    catch(error){
      if(error.status===403)return onHidden()
      if(error.status===410)return onRemoved()
      run={tiles:shuffle(size)}
      report('offline')
    }
    game.current={...run,moves:[],start:performance.now()+5000}
    setTiles(run.tiles)
    tick(-5000)
    setPhase('preview')
  }
  async function move(a,b){
    if(!playing||hint||game.current.finished)return
    select(null)
    if(a===b)return
    const updated=swap(tiles,a,b)
    const run=game.current
    run.moves.push([a,b])
    setTiles(updated)
    if(!solved(updated))return
    run.finished=true
    const ms=Math.round(performance.now()-run.start)
    tick(ms)
    setPhase('won')
    complete()
    if(!run.token)return
    report('saving')
    try{
      await api('',{id,player,token:run.token,moves:run.moves,ms})
      if(game.current===run){report('saved');refresh()}
    }catch(error){
      if(error.status===410)return onRemoved()
      if(game.current===run)report('offline')
    }
  }
  return <>
    <div className="puzzleTools">
      <div><small>{t('Time','సమయం')}</small><b>{format(Math.max(0,clock))}</b></div>
      <div><small>{t('Moves','ప్రయత్నాలు')}</small><b>{game.current.moves?.length||0}</b></div>
      <button className="btnSoft" disabled={!playing||hint} onClick={()=>{select(null);showHint(true)}}>💡 {t('Hint','సూచన')}</button>
    </div>
    <div className="pictureBoard" data-phase={phase} style={{'--size':size}}>
      <img hidden={phase!=='preview'&&!won&&!hint} src={image} alt={tr(level,'title')} onLoad={()=>setReady(true)} onError={()=>setFailed(true)}/>
      {(phase==='idle'||phase==='loading')&&<div className="puzzleCover">
        <div className="tileMark" aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i}/>)}</div>
        <strong>{size} × {size} · {size*size} {t('pieces','ముక్కలు')}</strong>
        <p>{t('You’ll have 5 seconds to study the picture.','చిత్రాన్ని చూడటానికి 5 సెకన్లు ఉంటాయి.')}</p>
        {phase==='loading'&&<span role="status">{t('Preparing…','సిద్ధమవుతోంది…')}</span>}
        {phase==='idle'&&!failed&&<button className="btnGold" disabled={!ready} onClick={start}>
          {ready?t('Start round','రౌండ్ ప్రారంభించండి'):t('Loading…','లోడ్ అవుతోంది…')}
        </button>}
      </div>}
      {playing&&!hint&&positions.map((i,tile)=><button type="button" key={tile} style={{transform:'translate('+(i%size)*100+'%,'+Math.floor(i/size)*100+'%)'}}
        aria-label={t('Piece','ముక్క')+' '+(tile+1)} aria-pressed={pick===i}
        draggable onDragStart={()=>{dragging.current=i;select(i)}} onDragEnd={()=>{dragging.current=null}}
        onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(dragging.current!==null)move(dragging.current,i)}}
        onClick={()=>pick===null?select(i):move(pick,i)}>
        <img src={image} alt="" draggable={false} style={{width:size*100+'%',height:size*100+'%',
          left:-(tile%size)*100+'%',top:-Math.floor(tile/size)*100+'%'}}/>
      </button>)}
      {phase==='preview'&&<span key={Math.ceil(-clock/1000)} className="previewCount">{Math.max(1,Math.ceil(-clock/1000))}</span>}
      {won&&<div className="winPanel" role="status">
        <strong>{next?t('Level '+number+' complete!','స్థాయి '+number+' పూర్తి!'):t('All levels complete!','అన్ని స్థాయులు పూర్తి!')}</strong>
        <span>{totalTime(clock)} · {game.current.moves.length} {t('moves','ప్రయత్నాలు')}</span>
        <div><button className="btnSoft" onClick={start}>{t('Replay','మళ్లీ ఆడండి')}</button>
        {next&&<button className="btnGold" onClick={next}>{t('Next level','తదుపరి స్థాయి')} →</button>}</div>
        {advance&&<i className="advanceBar"/>}
      </div>}
      {won&&<div className="confetti" aria-hidden="true">{Array.from({length:48},(_,i)=>
        <i key={i} style={{left:(i*37%100)+'%',background:'hsl('+i*61+' 95% 60%)',animationDelay:(i%11)*.09+'s'}}/>)}</div>}
    </div>
    {failed?<p role="alert">{t('Image unavailable. Reload to retry.','చిత్రం అందుబాటులో లేదు.')}</p>:playing&&
      <div className="puzzleActions">
        <button className="btnSoft" disabled={!ready} onClick={start}>{t('Restart','మళ్లీ మొదలు')}</button>
      </div>}
    <small role="status">{{offline:t('Unranked game. Score not saved.','స్కోరు సేవ్ కాలేదు.'),saving:t('Saving time…','సేవ్ అవుతోంది…'),saved:t('Time saved','సమయం సేవ్ అయింది')}[status]}</small>
  </>
}

function Ranking({t,version,player}){
  const [scores,setScores]=useState(null)
  const [retry,reload]=useState(0)
  useEffect(()=>{
    let active=true
    function load(){
      api('?id=overall').then(data=>{if(active)setScores(data.top)})
        .catch(()=>{if(active)setScores(old=>old||false)})
    }
    load()
    const interval=setInterval(load,60000)
    return ()=>{active=false;clearInterval(interval)}
  },[version,retry])
  if(scores===null)return <p role="status">…</p>
  if(!scores)return <button className="btnSoft" onClick={()=>reload(n=>n+1)}>{t('Retry loading scores','మళ్లీ ప్రయత్నించండి')}</button>
  if(!scores.length)return <p className="noScores">{t('Finish a level to set the first time.','మొదటి స్థాయి పూర్తి చేసి స్కోరు నమోదు చేయండి.')}</p>
  const mine=scores.findIndex(row=>row.player===player)
  return <div className="rankRows">
    <table>
      <thead><tr><th>#</th><th>{t('Player','ఆటగాడు')}</th><th>{t('Levels','స్థాయులు')}</th><th>{t('Total time','మొత్తం సమయం')}</th></tr></thead>
      <tbody>{scores.map((row,i)=><tr key={row.player} aria-current={i===mine}>
        <td>{i<5?<RankBadge key={i} place={i+1}/>:i+1}</td><td>{row.player}</td><td>{row.levels}</td><td>{totalTime(row.ms)}</td>
      </tr>)}</tbody>
    </table>
  </div>
}

function RankBadge({place}){
  return <span className="rankBadge" data-place={place} style={{'--delay':(place-1)*110+'ms'}}>
    <svg viewBox="0 0 48 54" aria-hidden="true">
      <path fill="var(--rim)" d="M11 29 5 51l10-4 6 7 4-22 4 22 6-7 9 4-7-22Z"/>
      <path fill="var(--gem)" stroke="var(--rim)" strokeWidth="2" d="m24 2 6 4 7 1 3 7 5 5-2 7v7l-7 4-4 6-8-1-8 1-4-6-7-4v-7l-2-7 5-5 3-7 7-1Z"/>
      <circle cx="24" cy="23" r="15" fill="var(--rim)" stroke="#fff8d7" strokeWidth="1.5"/>
      <path fill="#fff" opacity=".22" d="M10 22A14 14 0 0 1 36 16L12 29Z"/>
    </svg>
    <b>{place}</b>
  </span>
}
