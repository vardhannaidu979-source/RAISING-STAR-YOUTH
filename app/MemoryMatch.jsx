import {useEffect,useState} from 'react'

function shuffle(cards){
  for(let i=cards.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[cards[i],cards[j]]=[cards[j],cards[i]]
  }
  return cards
}

export default function MemoryMatch({photos,t,tr}){
  const selected=photos.filter(p=>p.style==='memory')
  const pool=[...new Map((selected.length?selected:photos).filter(p=>p.image).map(p=>[p.image,p])).values()]
  return <section className="memory">
    <h2 className="ornament">{t('Memory Match','జ్ఞాపక ఆట')}</h2>
    <p className="sectionSub">{t('Flip two cards at a time. Find every pair in as few moves as possible.','ఒకేసారి రెండు కార్డులు తిప్పండి. తక్కువ ప్రయత్నాల్లో అన్ని జతలను కనుగొనండి.')}</p>
    {pool.length<2?<p role="status">{t('Waiting for two different photos from the admin.','ఆటకు నిర్వాహకులు రెండు వేర్వేరు ఫోటోలు ఇవ్వాలి.')}</p>:
      <Round key={JSON.stringify(pool.map(p=>p.image))} {...{pool,t,tr}}/>}
  </section>
}

function Round({pool,t,tr}){
  const [deck,setDeck]=useState([])
  const [round,setRound]=useState(0)
  const [open,setOpen]=useState([])
  const [matched,setMatched]=useState([])
  const [moves,setMoves]=useState(0)
  const [loaded,setLoaded]=useState(0)
  const [failed,setFailed]=useState(false)
  const won=deck.length>0&&matched.length*2===deck.length

  function start(){
    setRound(n=>n+1)
    const cards=shuffle([...pool]).slice(0,8)
    setDeck(shuffle([...cards,...cards]))
    setOpen([])
    setMatched([])
    setMoves(0)
    setLoaded(0)
    setFailed(false)
  }

  useEffect(()=>{
    if(open.length!==2)return
    const timer=setTimeout(()=>setOpen([]),950)
    return ()=>clearTimeout(timer)
  },[open])

  function flip(i){
    if(open.length===0)return setOpen([i])
    setMoves(m=>m+1)
    if(deck[open[0]].image===deck[i].image){
      setMatched([...matched,deck[i].image])
      setOpen([])
    }else setOpen([open[0],i])
  }

  if(!deck.length||failed)return <>
    {failed&&<p role="alert">{t('A photo could not load. Try another round.','ఫోటో లోడ్ కాలేదు. మళ్లీ ప్రయత్నించండి.')}</p>}
    <button className="btn btnGold" onClick={start}>{t('Start game','ఆట ప్రారంభించండి')} · {Math.min(pool.length,8)} {t('pairs','జతలు')}</button>
  </>
  const ready=loaded===deck.length
  return <>
    <div className="memoryStats">
      <strong role="status">{!ready?t('Loading…','లోడ్ అవుతోంది…'):won?t('You won!','మీరు గెలిచారు!'):matched.length+' / '+deck.length/2+' '+t('pairs','జతలు')} · {moves} {t('moves','ప్రయత్నాలు')}</strong>
      <button className="btn btnGold" onClick={start}>{won?t('Play again','మళ్లీ ఆడండి'):t('Restart','మళ్లీ మొదలుపెట్టండి')}</button>
    </div>
    <div key={round} className="memoryGrid" style={{'--cols':deck.length<=4?2:deck.length<=6?3:4}}>
      {deck.map((card,i)=>{
        const found=matched.includes(card.image)
        const visible=found||open.includes(i)
        return <button key={i} className={found?'found':''}
          disabled={!ready||visible||open.length===2}
          aria-label={[t('Card','కార్డు'),i+1,visible?tr(card,'title'):'',found?t('matched','జత కలిసింది'):''].join(' ')}
          onClick={()=>flip(i)}>
          <img key={card.image} src={card.image} alt="" hidden={!visible}
            onLoad={()=>setLoaded(n=>n+1)} onError={()=>setFailed(true)}/>
          {!visible&&<span>★</span>}
          {found&&<b>✓</b>}
        </button>
      })}
    </div>
  </>
}
