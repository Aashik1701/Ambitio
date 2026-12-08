'use client';
import {useState,useMemo,useEffect} from 'react';
import {fileText} from '../lib/xlsx';
import {takeOpen} from '../lib/history';
import {sampleLeads,rankLeads,FIELDS,DEFAULT_TEMPLATE,buildMsg,leadKey,ruleDate,CHANNELS,TONES} from '../lib/sales';
import {MapPicker,useMapping} from './MapPicker';
import {downloadCsv} from '../lib/util';
import {SaveBtn,useAi,AiBox,AiNote,Kpi,useSort} from './Ui';
import SalesRunner from './SalesRunner';
const PILLS=['All','Call today','Message this week','Nurture','Follow-up done','Snoozed'];
const DONE=st=>st==='Contacted'||st==='Replied / Booked';
const todayIso=()=>new Date().toISOString().slice(0,10);
export default function Sales(){
  const sort=useSort();
  const [up,setUp]=useState(''),[text,setText]=useState(''),[rows,setRows]=useState([]),[tpl,setTpl]=useState(DEFAULT_TEMPLATE),[bad,setBad]=useState('');
  const [st,setSt]=useState({}),[channel,setChannel]=useState('wa'),[tone,setTone]=useState('friendly'),[auto,setAuto]=useState(false);
  const [flt,setFlt]=useState('All'),[q,setQ]=useState(''),[ps,setPs]=useState(50),[pg,setPg]=useState(0),[xp,setXp]=useState(null),[dups,setDups]=useState(0),[dupList,setDupList]=useState([]);
  const [runr,setRunr]=useState(null),[batch,setBatch]=useState('25'),[bq,setBq]=useState('Call today');
  const m=useMapping(text,FIELDS);
  const ai=useAi();
  useEffect(()=>{const o=takeOpen('sales');if(o){setText(o.text);setTpl(o.tpl);if(o.st)setSt(o.st);if(o.channel)setChannel(o.channel);if(o.tone)setTone(o.tone);setRows(rankLeads(o.text,o.map,o.tpl))}},[]);
  const [pend,setPend]=useState(0);
  useEffect(()=>{if(pend&&text.trim()){run(text);setPend(0)}},[pend,m.text]);
  const run=(t0,mp=m.map)=>{const t=t0===text?m.text:t0;ai.clear();setBad('');
    if(!t.trim()){setBad('Paste or upload a leads CSV first.');setRows([]);return}
    if((mp.name??-1)<0){setBad('Pick the column that holds the lead name.');setRows([]);return}
    try{const r=rankLeads(t,mp,tpl);setRows(r);if(!r.length)setBad('No rows found under the header line.');setDups(r.dups||0);setDupList(r.dupList||[])}catch{setBad('Could not read that file as a CSV.');setRows([]);setDups(0);setDupList([])}};
  // --- follow-up state machine ---
  const eff=o=>st[leadKey(o)]||{status:'Pending',attempts:0};
  const isPend=o=>!DONE(eff(o).status)&&eff(o).status!=='Snoozed';
  const nextOf=o=>{const s=eff(o);if(s.nextFollowUp)return s.nextFollowUp;if(s.status==='Replied / Booked')return '';return ruleDate(o.pri)};
  const act=(type,o,{note,draft}={})=>{const k=leadKey(o),now=new Date().toISOString();
    setSt(p=>{const c={...p[k]}||{status:'Pending',attempts:0};
      if(type==='sent'||type==='contacted'){c.status='Contacted';c.attempts=(c.attempts||0)+1;c.lastActionAt=now;c.nextFollowUp=ruleDate(o.pri)}
      else if(type==='booked'){c.status='Replied / Booked';c.attempts=(c.attempts||0)+1;c.lastActionAt=now;c.nextFollowUp=''}
      else if(type==='snooze'){c.status='Snoozed';c.lastActionAt=now;const d=new Date();d.setDate(d.getDate()+3);c.nextFollowUp=d.toISOString().slice(0,10)}
      if(note!==undefined&&note!==(c.note||''))c.note=note;
      if(draft!==undefined)c.draftEdit=draft;
      return{...p,[k]:c}});
    if(type==='note')return;
    if(runr){const q=runr.queue;const ni=q.findIndex((x,i)=>i>runr.idx&&isPend(x)&&leadKey(x)!==leadKey(o));
      if(type!=='skip'&&ni>=0)setRunr({...runr,idx:ni});
      else if(type==='skip'&&runr.idx<q.length-1)setRunr({...runr,idx:runr.idx+1});
      else if(ni<0&&type!=='skip')setRunr(null)}};
  // --- filtering ---
  const shown=useMemo(()=>{const qq=q.trim().toLowerCase();return rows.filter(o=>{const s=eff(o).status;
    if(flt==='Call today'&&!(o.pri==='Call today'&&isPend(o)))return false;
    if(flt==='Message this week'&&!(o.pri==='Message this week'&&isPend(o)))return false;
    if(flt==='Nurture'&&!(o.pri==='Nurture'&&isPend(o)))return false;
    if(flt==='Follow-up done'&&!DONE(s))return false;
    if(flt==='Snoozed'&&s!=='Snoozed')return false;
    if(qq&&!(o.name+' '+o.country+' '+o.topic+' '+o.stage).toLowerCase().includes(qq))return false;
    return true})},[rows,flt,q,st]);
  useEffect(()=>{setPg(0)},[flt,q,ps,rows.length]);
  const pages=Math.max(1,Math.ceil(shown.length/ps)),pageRows=sort.apply(shown,{n:o=>o.name,s:o=>o.score,l:o=>o.days??999}).slice(pg*ps,pg*ps+ps);
  const pendN=k=>rows.filter(o=>o.pri===k&&isPend(o)).length;
  const doneN=rows.filter(o=>DONE(eff(o).status)).length,snzN=rows.filter(o=>eff(o).status==='Snoozed').length;
  const kb=(k,l,v)=>(<button type="button" className={'kpib'+(flt===k?' on':'')} aria-pressed={flt===k} onClick={()=>setFlt(f=>f===k?'All':k)} aria-label={`${l}: ${v}. Click to filter the list.`}><Kpi v={v} l={l}/></button>);
  const msgOf=o=>{const s=st[leadKey(o)];return s&&s.draftEdit?s.draftEdit:buildMsg(o,tpl,channel,tone).text};
  const startBatch=()=>{let pool=rows.filter(o=>isPend(o)&&(bq==='All pending'||o.pri===bq));
    const n=batch==='All'?pool.length:+batch;pool=pool.slice(0,n);
    if(!pool.length){setBad('No pending leads in that bucket.');return}
    setRunr({queue:pool,idx:0})};
  const csv=()=>{const list=shown;downloadCsv('follow-up.csv',[['# '+dups+' duplicate row'+(dups===1?'':'s')+' skipped on import'+(dups?' ('+dupList.map(x=>x.name+' - '+x.why).join('; ')+')':'')],['rank','name','country','stage','score','score_breakdown','priority_bucket','follow_up_status','last_action_at','next_followup_date','attempt_count','draft_message','rep_note'],
    ...list.map(o=>{const s=eff(o);return[rows.indexOf(o)+1,o.name,o.country,o.stage,o.score,`Stage +${o.parts.stage}, Budget fit +${o.parts.budget}, Engagement +${o.parts.engage}, Recency +${o.parts.recency}`,o.pri,s.status,s.lastActionAt?s.lastActionAt.slice(0,10):'',nextOf(o),s.attempts||0,msgOf(o),s.note||'']})])};
  const dt=o=>o.days==null?'-':o.days===0?'today':o.days+'d ago';
  return(<><h2>Sales: lead follow-up</h2>
  <p className="lead">Rank your leads, draft the follow-up for each channel, then work through the queue in a batch. Nothing is sent by this page.</p>
  <div className="grid"><div className="card">
    <details open><summary><b>Import & mapping</b></summary>
    <label>Leads CSV (any columns, first line = headers)</label>
    <textarea value={text} placeholder={"name,stage,days_since_contact,budget\nAsha Rao,Proposal,3,50000"} onChange={e=>setText(e.target.value)}/>
    <MapPicker fields={FIELDS} m={m}/>
    <label style={{marginTop:10}}>Upload CSV or Excel (.xlsx)</label><input type="file" accept=".csv,.txt,.xlsx" onChange={async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const t=await fileText(f);setText(t);setRows([]);setSt({});setPend(1);setUp(f.name+' loaded'+(/\.xlsx$/i.test(f.name)?' (first sheet)':'')+'. Ranked with the columns found. Check the mapping and press Rank again if one is wrong.')}catch(x){setUp('Could not read that file: '+(x.message||'unknown error'))}}}/>{up&&<div className="note">{up}</div>}
    <button className="g" onClick={()=>{if(text.trim()&&!confirm("Replace your leads with the sample?"))return;const t=sampleLeads();setText(t);setSt({});run(t,{name:0,country:1,stage:2,days:3,budget:4,opens:5,topic:6})}}>Try with 200 sample leads</button>
    <button className="p" onClick={()=>run(text)}>Rank</button>
    <p className="note">Sample leads (optional) are randomly generated, not real people. Your file is read in your browser. Scoring is rules (stage, recency, engagement, budget vs your median), not AI. Saving a run stores it in this browser as a guest, or in your account when signed in - delete it any time in Profile.</p></details>
    <details open><summary><b>Template & cadence</b></summary>
    <label style={{marginTop:10}}>Follow-up template</label><input value={tpl} onChange={e=>setTpl(e.target.value)}/>
    <p className="note" style={{border:0,padding:0,margin:'4px 0 0'}}>Variables: {'{first_name} {name} {country} {intake} {stage} {budget} {days_since_contact} {opener} {topic} {next_step}'}. Missing values fall back to safe words.</p>
    <label style={{marginTop:10}}>Channel</label><div className="hrtools" style={{margin:0}}>
      {Object.entries(CHANNELS).map(([k,l])=>(<button key={k} type="button" className={'g tgl'+(channel===k?' on':'')} aria-pressed={channel===k} onClick={()=>setChannel(k)}>{l}</button>))}</div>
    <label style={{marginTop:10}}>Tone / cadence</label><select aria-label="Tone" value={tone} onChange={e=>setTone(e.target.value)}>
      {Object.entries(TONES).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select>
    <button className="g" disabled={ai.busy||!tpl.trim()} onClick={()=>ai.run('sales','Template: '+tpl)}>{ai.busy?'Working...':'Improve template with AI'}</button>
    <AiNote what="only the follow-up template text above"/>
    <div className="note" style={{marginTop:10}}><b>Auto-schedule rule:</b> Call today = today, Message this week = in 2 days, Nurture = in 7 days. Snoozing a lead sets +3 days. These dates go into the CSV export.</div></details>
  </div>
  <div>{rows.length>0&&<>
    <div className="kpis"><span className="kpib static"><Kpi v={rows.length} l="total leads"/></span>{kb('Call today','call today',pendN('Call today'))}{kb('Message this week','message this week',pendN('Message this week'))}{kb('Nurture','nurture',pendN('Nurture'))}{kb('Follow-up done','contacted / done',doneN)}{snzN>0&&kb('Snoozed','snoozed',snzN)}</div>
    <div className="note" style={{margin:'0 0 10px'}} role="status">{dups>0?<details><summary style={{cursor:'pointer'}}>{dups} duplicate row{dups>1?'s':''} skipped</summary><ul style={{margin:'6px 0 0',paddingLeft:18}}>{dupList.map((x,i)=>(<li key={i}>{x.name} - {x.why}</li>))}</ul></details>:'0 duplicate rows skipped'}</div>
    <div className="hrtools"><input type="search" aria-label="Search leads" placeholder="Search name, country, intake or stage" value={q} onChange={e=>setQ(e.target.value)}/>
      {PILLS.map(k=>(<button key={k} type="button" className={'g tgl'+(flt===k?' on':'')} aria-pressed={flt===k} onClick={()=>setFlt(k)}>{k}</button>))}
      <span style={{flex:1}}/>
      <select aria-label="Batch bucket" value={bq} onChange={e=>setBq(e.target.value)} style={{width:'auto',margin:0}}><option>Call today</option><option>Message this week</option><option>Nurture</option><option>All pending</option></select>
      <select aria-label="Batch size" value={batch} onChange={e=>setBatch(e.target.value)} style={{width:'auto',margin:0}}><option>10</option><option>25</option><option>50</option><option>All</option></select>
      <button className="p" style={{margin:0}} onClick={startBatch}>Start Follow-Up Batch</button></div>
    <div className="note" style={{margin:'0 0 10px'}}><b>Scoring:</b> stage (max 40) + budget fit vs your median (max 20) + engagement (max 15) + recency (max 12). Ties break on engagement, then the 2-7 day follow-up window. Click a score for the breakdown. Call today = 62+, Message this week = 38+, Nurture = below 38. These are suggestions, not final decisions.</div>
    <div className="card scroll"><AiBox ai={ai}/>
    {shown.length?<table className="stack slt"><thead><tr><th>#</th>{sort.th('n','Lead')}<th>Stage</th>{sort.th('s','Score & priority')}{sort.th('l','Last touch')}<th>Draft follow-up</th><th>Actions</th></tr></thead><tbody>
      {pageRows.map((o,i)=>{const s=eff(o),k=leadKey(o);return(<tr key={k}>
        <td className="num">{rows.indexOf(o)+1}</td>
        <td><b>{o.name}</b><br/><span className="sub">{[o.country,o.topic].filter(Boolean).join(' · ')}</span>{s.status!=='Pending'&&<span><br/><span className={'pill '+(DONE(s.status)?'':'w')} style={{marginTop:3}}>{s.status}{s.attempts?` · ${s.attempts}x`:''}</span></span>}</td>
        <td>{o.stage}<br/><span className="sub">{nextOf(o)&&!DONE(s.status)?'next '+nextOf(o):''}</span></td>
        <td className="num"><button type="button" className="linkb" aria-label={'Score breakdown for '+o.name} onClick={()=>setXp(x=>x===k?null:k)}><b>{o.score}</b></button><br/><span className={'pill '+(o.pri==='Nurture'?'g':o.pri==='Call today'?'':'w')}>{o.pri}</span>
          {xp===k&&<span className="sub" style={{display:'block',marginTop:4}}>Stage +{o.parts.stage} · Budget fit +{o.parts.budget} · Engagement +{o.parts.engage} · Recency +{o.parts.recency}</span>}</td>
        <td className="num">{dt(o)}</td>
        <td className="msg">{msgOf(o)}{s.note&&<span className="sub" style={{display:"block"}}><b>Note:</b> {s.note}</span>}</td>
        <td><button className="g" style={{margin:0,padding:'4px 10px'}} aria-label={'Open follow-up for '+o.name} onClick={()=>setRunr({queue:[o,...rows.filter(x=>isPend(x)&&leadKey(x)!==k)],idx:0})}>Open</button></td></tr>)})}</tbody></table>
      :<span style={{color:'var(--mute)'}}>{rows.length?'No leads match this filter.':'Paste or upload your leads, check the column mapping, then Rank.'}</span>}
    {shown.length>0&&<div className="pgn"><button className="g" disabled={pg<=0} onClick={()=>setPg(p=>p-1)}>Prev page</button>
      <span className="note" style={{border:0,padding:0,margin:0}}>{pg*ps+1}-{Math.min(shown.length,(pg+1)*ps)} of {shown.length}{flt!=='All'||q?` (filtered from ${rows.length})`:''}</span>
      <button className="g" disabled={pg>=pages-1} onClick={()=>setPg(p=>p+1)}>Next page</button>
      <select aria-label="Leads per page" value={ps} onChange={e=>setPs(+e.target.value)} style={{width:'auto',margin:0}}><option value={25}>25 / page</option><option value={50}>50 / page</option><option value={100}>100 / page</option></select></div>}
    </div>
    <div className="hrtools"><button className="g" style={{margin:0}} onClick={csv}>Export CSV ({shown.length} shown)</button>
    <SaveBtn tab="sales" disabled={!rows.length} build={()=>({payload:{text:m.text,tpl,map:m.map,st,channel,tone},title:`Ranked ${rows.length} leads`,summary:`${pendN('Call today')} call today, ${pendN('Message this week')} this week, ${pendN('Nurture')} nurture, ${doneN} done`})}/></div>
  </>}
  {!rows.length&&<div className="card scroll"><span style={{color:bad?'var(--warn)':'var(--mute)'}}>{bad||'Paste or upload your leads, check the column mapping, then Rank.'}</span></div>}
  </div></div>
  {runr&&runr.queue[runr.idx]&&<SalesRunner queue={runr.queue} idx={runr.idx} st={st} tpl={tpl} channel={channel} setChannel={setChannel} tone={tone} setTone={setTone} onClose={()=>setRunr(null)} onJump={i=>setRunr({...runr,idx:Math.max(0,Math.min(runr.queue.length-1,i))})} onAct={act}/>}
  </>);
}
