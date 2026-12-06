'use client';
import {useState,useMemo,useEffect} from 'react';
import {fileText} from '../lib/xlsx';
import {takeOpen} from '../lib/history';
import {sampleLeads,rankLeads,FIELDS,DEFAULT_TEMPLATE} from '../lib/sales';
import {MapPicker,useMapping} from './MapPicker';
import {downloadCsv} from '../lib/util';
import {SaveBtn,useAi,AiBox,AiNote,Kpi,useSort} from './Ui';
export default function Sales(){
  const sort=useSort();
  const [up,setUp]=useState(''),[text,setText]=useState(''),[rows,setRows]=useState([]),[sel,setSel]=useState(null),[tpl,setTpl]=useState(DEFAULT_TEMPLATE),[bad,setBad]=useState('');
  const m=useMapping(text,FIELDS);
  const ai=useAi();
  useEffect(()=>{const o=takeOpen('sales');if(o){setText(o.text);setTpl(o.tpl);setRows(rankLeads(o.text,o.map,o.tpl))}},[]);
  const [pend,setPend]=useState(0);
  useEffect(()=>{if(pend&&text.trim()){run(text);setPend(0)}},[pend,m.text]);
  const run=(t0,mp=m.map)=>{const t=t0===text?m.text:t0;ai.clear();setSel(null);setBad('');if(!t.trim()){setBad('Paste or upload a leads CSV first.');setRows([]);return}
    if((mp.name??-1)<0){setBad('Pick the column that holds the lead name.');setRows([]);return}
    try{const r=rankLeads(t,mp,tpl);setRows(r);if(!r.length)setBad('No rows found under the header line.')}catch{setBad('Could not read that file as a CSV.');setRows([])}};
  const c=k=>rows.filter(x=>x.pri===k).length;
  return(<><h2>Sales: lead follow-up</h2>
  <p className="lead">Leads ranked by stage, recency, budget fit and engagement, each with a draft follow-up. Nothing is sent.</p>
  <div className="grid"><div className="card">
    <label>Leads CSV (any columns, first line = headers)</label>
    <textarea value={text} placeholder={"name,stage,days_since_contact,budget\nAsha Rao,Proposal,3,50000"} onChange={e=>setText(e.target.value)}/>
    <MapPicker fields={FIELDS} m={m}/>
    <label style={{marginTop:10}}>Follow-up template ({'{first_name} {opener} {topic} {next_step}'})</label><input value={tpl} onChange={e=>setTpl(e.target.value)}/>
    <button className="g" disabled={ai.busy||!tpl.trim()} onClick={()=>ai.run('sales','Template: '+tpl)}>{ai.busy?'Working...':'Improve template with AI'}</button>
    <AiNote what="only the follow-up template text above"/>
    <button className="g" onClick={()=>{if(text.trim()&&!confirm("Replace your leads with the sample?"))return;const t=sampleLeads();setText(t);run(t,{name:0,country:1,stage:2,days:3,budget:4,opens:5,topic:6})}}>Try with 200 sample leads</button>
    <button className="p" onClick={()=>run(text)}>Rank</button>
    <label style={{marginTop:14}}>Upload CSV or Excel (.xlsx)</label><input type="file" accept=".csv,.txt,.xlsx" onChange={async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const t=await fileText(f);setText(t);setRows([]);setPend(1);setUp(f.name+' loaded'+(/\.xlsx$/i.test(f.name)?' (first sheet)':'')+'. Ranked with the columns found. Check the mapping and press Rank again if one is wrong.')}catch(x){setUp('Could not read that file: '+(x.message||'unknown error'))}}}/>{up&&<div className="note">{up}</div>}
    <p className="note">Sample leads (optional) are randomly generated, not real people. Your file is read in your browser. Scoring is rules (stage, recency, engagement, budget vs your median), not AI.</p></div>
  <div>{rows.length>60&&<div className="note" style={{marginBottom:10}}>Showing the top 60 of {rows.length}. Export CSV has all of them.</div>}
    {rows.length>0&&<div className="kpis"><Kpi v={rows.length} l="leads"/><Kpi v={c('Call today')} l="call today"/><Kpi v={c('Message this week')} l="message this week"/><Kpi v={c('Nurture')} l="nurture"/></div>}
    <div className="card scroll"><AiBox ai={ai}/>
    {rows.length?<table className="stack"><thead><tr><th>#</th>{sort.th('n','Lead')}{sort.th('st','Stage')}{sort.th('s','Score')}{sort.th('p','Priority')}<th>Draft follow-up</th></tr></thead><tbody>
      {sort.apply(rows.slice(0,60),{n:o=>o.name,st:o=>o.stage||'',s:o=>o.score,p:o=>o.pri}).map((o,i)=>(<tr key={i}>
        <td>{rows.indexOf(o)+1}</td><td>{o.name}<br/><small style={{color:'var(--mute)'}}>{[o.country,o.days!=null&&o.days+'d ago'].filter(Boolean).join(' · ')}</small></td><td>{o.stage}</td><td><b>{o.score}</b></td>
        <td><span className={'pill '+(o.pri==='Nurture'?'g':o.pri==='Call today'?'':'w')}>{o.pri}</span></td><td className="msg">{o.msg}</td></tr>))}</tbody></table>:<span style={{color:bad?'var(--warn)':'var(--mute)'}}>{bad||'Paste or upload your leads, check the column mapping, then Rank.'}</span>}
    </div>
    {rows.length>0&&<button className="g" onClick={()=>downloadCsv('call-list.csv',[['rank','name','country','stage','score','priority','draft'],...rows.map((o,i)=>[i+1,o.name,o.country,o.stage,o.score,o.pri,o.msg])])}>Export all {rows.length} as CSV</button>}
    {rows.length>0&&<SaveBtn tab="sales" build={()=>({payload:{text:m.text,tpl,map:m.map},title:`Ranked ${rows.length} leads`,summary:`${c('Call today')} call today, ${c('Message this week')} this week, ${c('Nurture')} nurture`})}/>}
  </div></div></>);
}
