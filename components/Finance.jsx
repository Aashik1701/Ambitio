'use client';
import {useState,useEffect} from 'react';
import {fileText} from '../lib/xlsx';
import {takeOpen} from '../lib/history';
import {sampleLedger,summarise,FIELDS} from '../lib/finance';
import {MapPicker,useMapping} from './MapPicker';
import {inr} from '../lib/util';
import {profileSheet,profileText,explainRules,kind,num} from '../lib/profile';
import {SaveBtn,useAi,AiBox,AiNote,Kpi,Narrate} from './Ui';
const Bars=({items})=>{const m=Math.max(1,...items.map(x=>x[1]));return(<table><tbody>{items.map(([k,v])=>(<tr key={k}><td>{k}</td><td style={{width:'42%'}}><div className="bg"><div className="bar" style={{width:`${v/m*100}%`}}/></div></td><td>{inr(v)}</td></tr>))}</tbody></table>)};
export default function Finance(){
  const [up,setUp]=useState(''),[text,setText]=useState(''),[s,setS]=useState(null),[bad,setBad]=useState(false),[prof,setProf]=useState(null),[auto,setAuto]=useState(false);
  const ai=useAi(),m=useMapping(text,FIELDS);
  useEffect(()=>{const o=takeOpen('finance');if(o){setText(o.text);setS(summarise(o.text,o.map));setProf(profileSheet(o.text))}},[]);
  const [pend,setPend]=useState(0);
  useEffect(()=>{if(pend&&text.trim()){run(text,m.map,true);setPend(0)}},[pend,m.text]);
  const aggOf=s=>`Total spend ${inr(s.tot)} across ${s.rows.length} entries in ${s.ms.length} months. Largest category is ${Math.round(s.cats[0][1]/s.tot*100)}% of spend. `+(s.ms.length>1?`Latest month is ${((s.ms.at(-1)[1]-s.ms.at(-2)[1])/(s.ms.at(-2)[1]||1)*100).toFixed(1)}% vs the month before. `:'')+`${s.outliers.length} unusually large entries, ${s.dups.length} possible duplicates, ${s.pend.length} pending worth ${inr(s.pendAmt)}.`;
  const run=(t0,mp=m.map,auto=false)=>{const t=t0===text?m.text:t0;ai.clear();const p=profileSheet(t);setProf(p);
    if(!p){setS(null);setBad(true);return}
    setBad(false);let r=null;if((mp.date??-1)>=0&&(mp.amount??-1)>=0){try{r=summarise(t,mp)}catch{r=null}}
    setS(r);if(auto)ai.run('sheet',profileText(p,r?aggOf(r):''))};
  const lines=s&&[
    `You spent ${inr(s.tot)} across ${s.rows.length} entries in ${s.ms.length} months. ${s.cats[0][0]} is the largest line at ${Math.round(s.cats[0][1]/s.tot*100)}%.`,
    s.ms.length>1&&(()=>{const l=s.ms.at(-1),p=s.ms.at(-2),ch=(l[1]-p[1])/p[1]*100;return p[1]>0?`${l[0]} was ${inr(l[1])}, ${ch>=0?'up':'down'} ${Math.abs(ch).toFixed(1)}% on ${p[0]}.`:`${l[0]} was ${inr(l[1])}.`})(),
    s.outliers.length?`${s.outliers.length} entr${s.outliers.length>1?'ies look':'y looks'} unusually large for their category (e.g. ${s.outliers[0].v||s.outliers[0].c} ${inr(s.outliers[0].a)} on ${s.outliers[0].d}).`:'No unusual spikes found.',
    s.dups.length?`${s.dups.length} possible duplicate payment${s.dups.length>1?'s':''} (same date, vendor and amount).`:'No duplicates found.',
    s.skipped>0&&`${s.skipped} row${s.skipped>1?'s were':' was'} skipped because the date or amount could not be read.`,
    s.credits>0&&`${s.credits} money-in row${s.credits>1?'s':''} (opposite sign, ${inr(s.creditAmt)}) left out of the spend totals.`,
    s.pend.length&&`${s.pend.length} ${s.pend.length>1?'entries':'entry'} worth ${inr(s.pendAmt)} ${s.pend.length>1?'are':'is'} still pending.`].filter(Boolean);
  return(<><h2>Finance: spreadsheet summary</h2>
  <p className="lead">Drop in any spreadsheet. The tool works out what it is, reads the columns, the period and the totals, and explains it in plain words for someone who does not work in finance.</p>
  <div className="grid"><div className="card">
    <label>Upload CSV or Excel (.xlsx), it explains itself</label><input type="file" accept=".csv,.txt,.xlsx" onChange={async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const t=await fileText(f);setText(t);setS(null);setProf(null);setBad(false);setPend(1);setUp(f.name+' loaded'+(/\.xlsx$/i.test(f.name)?' (first sheet)':'')+'. Reading it now.')}catch(x){setUp('Could not read that file: '+(x.message||'unknown error'))}}}/>{up&&<div className="note">{up}</div>}
    <AiNote auto what={'only column names and computed numbers such as totals, ranges and counts (no rows, no cell values, no names from inside the sheet)'}/>
    <label style={{marginTop:14}}>Or paste CSV (first line = headers)</label><textarea value={text} placeholder={"date,category,vendor,amount\n2026-11-09,Software,AWS,12000"} onChange={e=>setText(e.target.value)}/>
    <details style={{marginTop:8}}><summary>Spend analysis columns (auto-detected, change if wrong)</summary><MapPicker fields={FIELDS} m={m}/></details>
    <button className="g" onClick={()=>{if(text.trim()&&!confirm("Replace your ledger with the sample?"))return;const t=sampleLedger();setText(t);run(t,{date:0,category:1,vendor:2,amount:3,status:4},true)}}>Try with a sample ledger</button>
    <button className="p" onClick={()=>run(text,m.map,true)}>Explain this sheet</button>
    <button className="g" disabled={!prof||ai.busy} onClick={()=>ai.run('sheet',profileText(prof,s?aggOf(s):''))}>{ai.busy?'Working...':'Explain again with AI'}</button>
    <SaveBtn tab="finance" disabled={!s} build={()=>({payload:{text:m.text,map:m.map},title:`Ledger summary ${s.rows.length} entries`,summary:`${inr(s.tot)} total, ${s.outliers.length} outliers, ${s.dups.length} duplicates`})}/>
    <p className="note">The sample ledger (optional) is made up. Needs a date and an amount column; dates like 2026-11-09 or 09/11/2026 (day first) are read. Spend is treated as positive, and a statement of all negatives is flipped. The file is read in your browser. The sheet profile and the explanation are worked out here; only the numbers described in the AI note go to AI.</p></div>
  <div>{bad&&<div className="card">This does not look like a table. It needs a header row and at least one row of data below it. Check the file or paste it again.</div>}
  {prof&&<div className="card" style={{marginBottom:14}} aria-live="polite"><b>What this sheet is</b>
    {ai.busy&&<div className="think" role="status"><i/><i/><i/> Reading the columns and numbers, then writing it up for you...</div>}
    {!ai.busy&&ai.out&&ai.out.ok&&<><div className="tag">Explained by AI from the sheet's column names and totals</div><div className="ai" style={{marginTop:6}}><Narrate text={ai.out.text}/></div></>}
    {!ai.busy&&!(ai.out&&ai.out.ok)&&<><div className="tag">{ai.out?'AI did not answer, so this is the rules-based explanation':'Rules-based explanation (press Explain again for the AI version)'}</div><ul style={{margin:'8px 0 0',paddingLeft:18}}>{explainRules(prof).map((l,i)=><li key={i}>{l}</li>)}</ul></>}
    <details style={{marginTop:10}}><summary>Columns found ({prof.cols.length})</summary><div className="scroll" style={{maxHeight:260}}><table><thead><tr><th>Column</th><th>Looks like</th><th>Filled</th><th>Detail</th></tr></thead><tbody>{prof.cols.map(c=>(<tr key={c.name}><td>{c.name}</td><td>{kind[c.type]}</td><td>{Math.round(c.filled/prof.rows*100)}%</td><td className="msg">{c.type==='number'?`total ${num(c.sum)}, median ${num(c.median)}`:c.type==='date'?`${c.min} to ${c.max}`:c.type==='category'?c.distinct===1?"one value":`${c.distinct} labels`:c.type==='id'?'all different':c.type==='text'?`${c.distinct} different`:''}</td></tr>))}</tbody></table></div></details></div>}
  {s&&<><div className="kpis"><Kpi v={inr(s.tot)} l="total"/><Kpi v={s.outliers.length} l="outliers"/><Kpi v={s.dups.length} l="duplicates"/><Kpi v={inr(s.pendAmt)} l="pending"/></div>
    <div className="card" style={{marginBottom:14}}><b>Spend readout (rules)</b><ul style={{margin:'8px 0 0',paddingLeft:18}}>{lines.map((l,i)=><li key={i}>{l}</li>)}</ul></div>
    <div className="grid" style={{gridTemplateColumns:'1fr 1fr'}}><div className="card"><b>By category</b><Bars items={s.cats}/></div><div className="card"><b>By month</b><Bars items={s.ms}/></div></div>
    <div className="card" style={{marginTop:14}}><b>Needs a look</b><table><thead><tr><th>Date</th><th>Category</th><th>Vendor</th><th>Amount</th><th>Flag</th></tr></thead><tbody>
      {s.outliers.map((x,i)=><tr key={'o'+i}><td>{x.d}</td><td>{x.c}</td><td>{x.v}</td><td>{inr(x.a)}</td><td><span className="pill w">Outlier</span></td></tr>)}
      {s.dups.map((x,i)=><tr key={'d'+i}><td>{x.d}</td><td>{x.c}</td><td>{x.v}</td><td>{inr(x.a)}</td><td><span className="pill w">Duplicate</span></td></tr>)}</tbody></table></div></>}
  {!prof&&!bad&&<div className="card" style={{color:'var(--mute)'}}>Upload a spreadsheet and it explains itself here. No mapping, no extra clicks.</div>}</div></div></>);
}
