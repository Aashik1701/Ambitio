'use client';
import {useEffect,useState} from 'react';
import {generateIdeas,EXAMPLE_BRIEF,GOALS} from '../lib/marketing';
import {sampleLeads,rankLeads} from '../lib/sales';
import {SAMPLE_JD,SAMPLE_RESUMES,screen} from '../lib/hr';
import {sampleLedger,summarise} from '../lib/finance';
import {inr} from '../lib/util';
import {listRuns,getRunInputs,deleteRun,stashOpen} from '../lib/history';
import {Kpi} from './Ui';
export default function Overview({go}){
  const [d,setD]=useState(null),[h,setH]=useState({mode:'local',runs:[]}),[health,setHealth]=useState(null);
  useEffect(()=>{const f=()=>listRuns().then(setH);f();window.addEventListener('ops-session',f);fetch('/api/health').then(r=>r.json()).then(setHealth).catch(()=>{});return()=>window.removeEventListener('ops-session',f)},[]);
  useEffect(()=>{fetch('/api/health').then(r=>r.json()).then(setHealth).catch(()=>{})},[]);
  const TK={marketing:'mk',sales:'sl',hr:'hr',finance:'fn'};const [msg,setMsg]=useState('');
  const open=async r=>{const p=await getRunInputs(r);if(!p){setMsg('Inputs for that run were not stored.');return}stashOpen(r.tab,p);go(TK[r.tab])};
  const del=async r=>{if(!confirm('Delete this saved run?'))return;const ok=await deleteRun(r);setMsg(ok?'Deleted.':'Could not delete that run.');listRuns().then(setH)};
  const load=()=>{const L=rankLeads(sampleLeads(),{name:0,country:1,stage:2,days:3,budget:4,opens:5,topic:6}),R=screen(SAMPLE_JD,SAMPLE_RESUMES),F=summarise(sampleLedger(),{date:0,category:1,vendor:2,amount:3,status:4});
    setD({ideas:generateIdeas(EXAMPLE_BRIEF,GOALS[0]).length,calls:L.filter(x=>x.pri==='Call today').length,leads:L.length,short:R.filter(x=>x.dec==='Shortlist').length,human:R.filter(x=>x.dec==='Human review').length,res:R.length,tot:F.tot,flags:F.outliers.length+F.dups.length})};
  const DOORS=[['mk','Marketing','Describe the brand','30 posts planned for the month, week by week.'],['sl','Sales','Drop in your leads','Who to call today, and what to say.'],['hr','HR','Upload the resumes','Scored, explained, with the real file one click away.'],['fn','Finance','Upload any spreadsheet','It works out what it is and explains it in plain words.']];
  return(<><section className="hero"><p className="eyebrow">Ops Desk for Ambitio</p><h2>Bring a real file. Get a clear answer.</h2>
  <p className="lead">Four everyday jobs, one place. Each tool reads what you give it, shows its working, and says plainly when a person should take a look.</p>
  <div className="doors">{DOORS.map(([k,n,t,d],i)=>(<button key={k} className="door" style={{'--i':i}} onClick={()=>go(k)}><span className="dn">{String(i+1).padStart(2,'0')}</span><b>{n}</b><span className="dt">{t}</span><span className="dd">{d}</span><span className="go" aria-hidden="true">Start →</span></button>))}</div></section>
  <div className="note" style={{marginTop:12,marginBottom:12}}>Want a look first? This runs all four tools on made-up sample data. Your own files always come first.</div>
  <button className="p" style={{marginTop:0}} onClick={load}>Run all four on sample data</button>
  <div className="kpis" style={{marginTop:16}}>
    <Kpi v={d?d.ideas:'-'} l="content ideas (marketing)"/><Kpi v={d?`${d.calls} of ${d.leads}`:'-'} l="leads to call today (sales)"/>
    <Kpi v={d?`${d.short} + ${d.human}`:'-'} l={`shortlisted + human review of ${d?d.res:'12'} (HR)`}/><Kpi v={d?`${d.flags}`:'-'} l={`finance flags on ${d?inr(d.tot):'ledger'}`}/></div>
  <div className="grid" style={{gridTemplateColumns:'1fr 1fr'}}>
    <div className="card"><b>Saved runs ({h.runs.length})</b><div className="note" style={{marginTop:6}}>{h.mode==='supabase'?'Stored in your Supabase account. Only you can see them.':'Stored in this browser only (guest mode). Sign in to keep them in your account.'}</div>
      {msg&&<div className="note" style={{marginTop:6}}>{msg}</div>}
      {h.runs.length?<table><tbody>{h.runs.map(r=>(<tr key={r.id}><td><span className="pill g">{r.tab}</span></td><td>{r.title}<br/><small style={{color:'var(--mute)'}}>{r.summary}</small></td><td style={{whiteSpace:'nowrap'}}><small>{new Date(r.created_at).toLocaleString()}</small><br/>{r.has_inputs&&<a href="#" onClick={e=>{e.preventDefault();open(r)}}>Open</a>}{r.has_inputs&&' · '}<a href="#" onClick={e=>{e.preventDefault();del(r)}}>Delete</a></td></tr>))}</tbody></table>:<p style={{color:'var(--mute)'}}>Nothing saved yet. Run a tool and click Save this run.</p>}</div>
    <div className="card"><b>Status</b>{health?<table><tbody>
      <tr><td>App</td><td><span className="pill">ok</span></td></tr>
      <tr><td>Saved runs</td><td><span className={'pill '+(health.db==='connected'?'':'g')}>{health.db==='connected'?'in your account':'in this browser'}</span></td></tr>
      <tr><td>AI polish</td><td><span className={'pill '+(health.ai?'':'g')}>{health.ai?'on':'off (rules only)'}</span></td></tr></tbody></table>:<p style={{color:'var(--mute)'}}>Checking...</p>}
      <p className="note">Everything works without the database and AI. They add saved history and rewritten text.</p></div></div></>);
}
