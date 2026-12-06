'use client';
import {useState,useEffect} from 'react';
import {takeOpen} from '../lib/history';
import {GOALS,PLATFORMS,EXAMPLE_BRIEF,generateIdeas,briefOk} from '../lib/marketing';
import {downloadCsv} from '../lib/util';
import {SaveBtn,useAi,AiBox,AiNote} from './Ui';
const F=[['biz','Business or product name *','e.g. Acme Accounting'],['audience','Who are you talking to? *','e.g. small business owners in Pune'],['outcome','What do customers get? *','e.g. clean books and no tax surprises'],['objection','Biggest objection you hear','e.g. I already have an accountant'],['offer','Your offer or next step','e.g. a free 20-minute books review']];
export default function Marketing(){
  const [b,setB]=useState({biz:'',audience:'',outcome:'',objection:'',offer:''}),[g,setG]=useState(GOALS[0]),[p,setP]=useState(PLATFORMS[0]),[rows,setRows]=useState([]),[err,setErr]=useState('');
  const ai=useAi();
  useEffect(()=>{const o=takeOpen('marketing');if(o){setB(o.b);setG(o.g);setP(o.p);setRows(generateIdeas(o.b,o.g))}},[]);
  const go=(bb=b)=>{ai.clear();if(!briefOk(bb)){setErr('Fill in the three starred fields first.');setRows([]);return}setErr('');setRows(generateIdeas(bb,g))};
  const brief=`Business: ${b.biz}\nAudience: ${b.audience}\nCustomer outcome: ${b.outcome}\nObjection: ${b.objection}\nOffer: ${b.offer}\nPlatform: ${p}\nGoal: ${g}`;
  return(<><h2>Marketing: 30 content ideas</h2>
  <p className="lead">Describe your business in a few lines. Get a month of posts spread across proof, education, money, community and conversion, ready to export.</p>
  <div className="grid"><div className="card">
    {F.map(([k,l,ph])=>(<div key={k}><label>{l}</label><input value={b[k]} placeholder={ph} onChange={e=>setB({...b,[k]:e.target.value})}/></div>))}
    <label>Goal this month</label><select value={g} onChange={e=>setG(e.target.value)}>{GOALS.map(x=><option key={x}>{x}</option>)}</select>
    <label>Platform</label><select value={p} onChange={e=>setP(e.target.value)}>{PLATFORMS.map(x=><option key={x}>{x}</option>)}</select>
    <button className="p" onClick={()=>go()}>Generate 30 ideas</button>
    <button className="g" onClick={()=>{setB(EXAMPLE_BRIEF);go(EXAMPLE_BRIEF)}}>Fill with an example</button>
    <button className="g" disabled={!rows.length} onClick={()=>downloadCsv('content-calendar.csv',[['slot','platform','pillar','format','idea','cta'],...rows.map(r=>[r.slot,p,r.pillar,r.format,r.idea,r.cta])])}>Export CSV</button>
    <button className="g" disabled={!rows.length||ai.busy} onClick={()=>ai.run('marketing',brief+'\nIdeas:\n'+rows.map((r,i)=>`${i+1}. ${r.idea}`).join('\n'))}>{ai.busy?'Working...':'Sharpen with AI'}</button>
    <SaveBtn tab="marketing" disabled={!rows.length} build={()=>({payload:{b,g,p},title:`30 ideas: ${b.biz||'brand'} on ${p}`,summary:`${b.audience}; goal: ${g}`.slice(0,400)})}/>
    <AiNote what="the brief you typed above and the 30 generated ideas"/>
    {err&&<div style={{color:'var(--warn)',marginTop:8,fontSize:13}}>{err}</div>}
    <p className="note">The 30 ideas are filled from a template bank using your brief, so they are structured but generic, not written by AI. "Sharpen with AI" rewrites the hooks for your brand when an AI key is configured.</p></div>
  <div className="card scroll"><AiBox ai={ai}/>{rows.length?rows.map((r,i)=>(<div className="idea" key={i}><b>{i+1}. {r.idea}</b><br/><small>{r.slot} · {p} · {r.pillar} · {r.format} · CTA: {r.cta}</small></div>)):<span style={{color:'var(--mute)'}}>Fill in the brief and press generate.</span>}</div></div></>);
}
