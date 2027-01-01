import React, {useEffect, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Pencil, Trash2} from 'lucide-react'
import {Calculator, Bookmark, Database, RotateCcw, SlidersHorizontal, ChevronDown, ArrowRight, TrendingUp, Check, ChartNoAxesCombined, Info} from 'lucide-react'
import {initial, calculate, values} from './model'
import {browserEntries} from './browserStorage'
import './style.css'

const money = n => n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const signed = n => (n > 0 ? '+' : '') + money(n)
const derived = n => Number.isFinite(n) ? n.toLocaleString('en-US',{maximumFractionDigits:8}) : ''
const endpoint = '/api/calculations'
const rows = [
  ['Total shares','shares'],['Buy commission','buyFee'],['Actual buy','actualBuy'],
  ['Sell amount','gross'],['Sell commission','sellFee'],['Actual sell','actualSell'],
  ['Other charges + tax','deductions'],['After tax','afterTax'],['Break-even sell price','breakEven']
]

function Summary({result:r}) {
  return <section className="panel summary">
    <div className="hero" aria-live="polite">
      <svg viewBox="0 0 300 160" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({length:29},(_,i) => <path key={i} d={`M0 ${155+i*2} C105 ${175-i*4} 115 ${20+i*6} 205 ${73+i*3} S270 ${5+i*5} 320 ${-20+i*4}`}/>)}
      </svg>
      <div><TrendingUp/> Net profit</div>
      <strong className={r?.profit<0?'negative':''}>{r?signed(r.profit):'0.00'}</strong>
      <div><b className={r?.profit<0?'negative':''}>{r?signed(r.percent):'0.00'}%</b> on amount invested</div>
    </div>
    <div className="breakdown">
      <h2>Profit breakdown</h2>
      <dl>{rows.map(([label,key])=><div key={key}><dt>{label}</dt><dd>{r?money(r[key]):'—'}</dd></div>)}</dl>
    </div>
  </section>
}

function Field({label, value, set, hint='0.00', percent=false, negative=false}) {
  const [focus, setFocus] = useState(false)
  const display = focus ? value.replaceAll(',','') : value.replace(/^[0-9]+/,s=>s.replace(/\B(?=(\d{3})+(?!\d))/g,','))
  return <label>{label}<span className="input">
    <input inputMode={negative?'text':'decimal'} autoComplete="off" placeholder={hint} value={display}
      onFocus={()=>setFocus(true)} onBlur={()=>setFocus(false)}
      onChange={e=>{
        const v=e.target.value.replaceAll(',','').trim()
        if (v.length<=24 && /^-?\d*\.?\d*$/.test(v) && (negative || !v.startsWith('-'))) set(v)
      }}/>
    {percent && <span>%</span>}
  </span></label>
}

function App(){
  const [d,setData]=useState(initial)
  const [entries,setEntries]=useState([])
  const [history,setHistory]=useState(false)
  const [status,setStatus]=useState('loading')
  const [saved,setSaved]=useState(false)
  const r=calculate(d)
  const v=values(d)
  const [current,setCurrent]=useState(null)
  const [editing,setEditing]=useState(false)
  const [error,setError]=useState('')
  const busy=['loading','saving','deleting'].includes(status)

  useEffect(()=>{
    const request=STATIC_SITE ? browserEntries('GET') : fetch(endpoint).then(res=>{
      if(!res.ok) throw Error()
      return res.json()
    })
    request.then(items=>{
      setEntries(items)
      if(items.length) load(items[0])
      setStatus('ready')
    }).catch(()=>setStatus('offline'))
  },[])

  function load(item,update=false){
    setCurrent(item)
    setEditing(update)
    setError('')
    setData(item.inputs)
    setSaved(true)
    setHistory(false)
  }
  function edit(patch){
    setData({...d,...patch})
    setSaved(false)
  }
  async function changeEntry(method,entry){
    if(STATIC_SITE) return browserEntries(method,entry,d)
    const headers={'Content-Type':'application/json'}
    if(entry) headers['If-Match']=entry.saved
    const res=await fetch(entry ? endpoint+'/'+entry.id : endpoint,{
      method,headers,body:method==='DELETE'?undefined:JSON.stringify(d)
    })
    if(res.status===412) throw Error('This calculation changed or was deleted. Reload to refresh the list.')
    if(!res.ok) throw Error('Could not apply changes. Check the local server and try again.')
    return res.json()
  }
  async function remove(item){
    const name=item.inputs.name.trim() || 'Calculation #'+item.id
    if(busy || !window.confirm('Permanently delete “'+name+'” saved '+new Date(item.saved).toLocaleString()+'?')) return
    setStatus('deleting')
    setError('')
    try{
      await changeEntry('DELETE',item)
      setEntries(entries.filter(row=>row.id!==item.id))
      if(current?.id===item.id){
        setCurrent(null)
        setEditing(false)
        if(saved) setData(initial)
        setSaved(false)
      }
    }catch(err){setError(err.message)}
    finally{setStatus('ready')}
  }
  async function save(e){
    e.preventDefault()
    if(!r || busy || saved) return
    setStatus('saving')
    try{
      const item=await changeEntry(editing?'PUT':'POST',editing?current:null)
      setEntries([item,...entries.filter(row=>row.id!==item.id)])
      load(item)
      if(editing) setHistory(true)
    }catch(err){setError(err.message)}
    finally{setStatus('ready')}
  }
  function linked(key,label,group,hint){
    const field=group==='basis'?'quantity':'exit'
    const raw=d[field]
    const valid=+d.buy>0 && /\d/.test(raw)
    return <Field label={label} hint={hint} percent={key==='increase'} negative={key==='increase'}
      value={d[group]===key?raw:valid?derived(v[key]):''} set={value=>edit({[group]:key,[field]:value})}/>
  }
  const badRates=d.buyCom>100 || d.sellCom>=100 || +d.tax + +d.other>=100
  return <>
    <header><div className="wrap bar">
      <div className="brand"><span>Z<TrendingUp/></span> Z Stock Profit</div>
      <nav>
        <button disabled={busy} aria-pressed={!history} onClick={()=>setHistory(false)}><Calculator/>Calculator</button>
        <button disabled={busy} aria-pressed={history} onClick={()=>setHistory(true)}><Bookmark/>Saved <small>{entries.length}</small></button>
      </nav>
      <div className="local"><Database/>{status==='offline'?'Storage unavailable':status==='loading'?'Connecting…':STATIC_SITE?'This browser':'Local SQLite'}</div>
    </div></header>
    <main className="wrap">
      <h1>{history?'Saved calculations':'Stock profit calculator'}</h1>
      <p>{history?'Open a calculation to save a copy, or choose Edit to update it.':'Estimate your net profit, return and break-even price.'}</p>
      {status==='offline' && <p role="alert">Could not load saved calculations. Reload to retry.</p>}
      {error && <p role="alert">{error}</p>}
      {STATIC_SITE && history && <p>Saved only in this browser. Clearing site data removes these calculations.</p>}
      {history ? <section className="panel history">
        {!entries.length && <div className="empty"><Bookmark/><h2>No saved calculations yet</h2><button onClick={()=>setHistory(false)}>Open calculator <ArrowRight/></button></div>}
        {entries.map(item=>{
          const result=calculate(item.inputs)
          return <div className="saved-row" key={item.id}>
          <button className="record" disabled={busy} onClick={()=>load(item)}>
            <span>{item.inputs.name.trim()||'Calculation #'+item.id}<small>{new Date(item.saved).toLocaleString()}</small></span>
            <span>{derived(+item.inputs.buy)} → {derived(result.sell)}<small>Price change {signed(result.increase)}%</small></span>
            <span className={result.profit<0?'loss':'gain'}>{signed(result.profit)}<small>Net profit</small></span><ArrowRight/>
          </button>
          <div className="actions">
            <button disabled={busy} onClick={()=>load(item,true)}><Pencil/>Edit</button>
            <button disabled={busy} className="delete" onClick={()=>remove(item)}><Trash2/>Delete</button>
          </div>
          </div>
        })}
      </section> : <div className="layout">
        <form className="panel" onSubmit={save}>
          <fieldset disabled={busy}>
            <div className="title"><h2><ChartNoAxesCombined/>{editing?'Edit calculation':'Trade details'}</h2>
              {editing ? <button type="button" onClick={()=>{load(current);setHistory(true)}}>Cancel</button> :
              <button type="button" onClick={()=>edit(initial)}><RotateCcw/>Clear all</button>}
            </div>
            <label>Stock or calculation name <em>(optional)</em>
              <input placeholder="e.g. AAPL" maxLength={80} value={d.name} onChange={e=>edit({name:e.target.value})}/>
            </label>
            <div className="pair">
              {linked('amount','Amount invested','basis','200,000')}
              <Field label="Buy price per share" value={d.buy} set={buy=>edit({buy})} hint="4.30"/>
            </div>
            {linked('shares','Total shares','basis','Calculated from amount and buy price')}
            <div className="pair">
              {linked('sell','Sell price per share','target','4.60')}
              {linked('increase','Price increase','target','6.98')}
            </div>
            <p className="hint"><Info/>Enter a sell price or percentage change. Either updates the other.</p>
            <details>
              <summary><SlidersHorizontal/>Commission, charges and tax<ChevronDown/></summary>
              <div className="pair">{Object.entries({buyCom:'Buy commission',sellCom:'Sell commission',other:'Other charges',tax:'Tax'}).map(([key,label])=>
                <Field key={key} label={label} percent value={d[key]} set={value=>edit({[key]:value})}/>)}</div>
              <p>Other charges and tax apply after sell commission. Buy commission affects actual buy only and is excluded from net profit.</p>
            </details>
            {badRates && <p role="alert">Buy commission cannot exceed 100%. Sell commission and combined charges plus tax must each be below 100%.</p>}
            {!r && !badRates && d.quantity && d.buy && d.exit && <p role="alert">Enter positive trade values and fill in every rate. Use 0 for no fee.</p>}
            <button className="save" disabled={!r || saved || status==='offline'}>{editing?<Pencil/>:saved?<Check/>:<Bookmark/>}{status==='saving'?'Saving…':editing?'Save changes':saved?'Saved':'Save calculation'}</button>
          </fieldset>
        </form>
        <Summary result={r}/>
      </div>}
    </main>
  </>
}
createRoot(document.getElementById('root')).render(<App/>)
