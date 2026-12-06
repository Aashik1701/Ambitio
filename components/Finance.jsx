'use client';
import {useState,useEffect} from 'react';
import {fileText} from '../lib/xlsx';
import {takeOpen} from '../lib/history';
import {sampleLedger,summarise,FIELDS} from '../lib/finance';
import {MapPicker,useMapping} from './MapPicker';
import {inr} from '../lib/util';
import {SaveBtn,useAi,AiBox,AiNote,Kpi} from './Ui';
const Bars=({items})=>{const m=Math.max(1,...items.map(x=>x[1]));return(<table><tbody>{items.map(([k,v])=>(<tr key={k}><td>{k}</td><td style={{width:'42%'}}><div className="bg"><div className="bar" style={{width:`${v/m*100}%`}}/></div></td><td>{inr(v)}</td></tr>))}</tbody></table>)};
export default function Finance(){
  const [up,setUp]=useState(''),[text,setText]=useState(''),[s,setS]=useState(null),[bad,setBad]=useState(false);
  const ai=useAi(),m=useMapping(text,FIELDS);
  useEffect(()=>{const o=takeOpen('finance');if(o){setText(o.text);setS(summarise(o.text,o.map))}},[]);
  const [pend,setPend]=useState(0);
  useEffect(()=>{if(pend&&text.trim()){run(text);setPend(0)}},[pend,m.text]);
  const run=(t0,mp=m.map)=>{const t=t0===text?m.text:t0;ai.clear();if(!t.trim()||(mp.date??-1)<0||(mp.amount??-1)<0){setS(null);setBad(true);return}const r=summarise(t,mp);setS(r);setBad(!r)};
  const lines=s&&[
    `You spent ${inr(s.tot)} across ${s.rows.length} entries in ${s.ms.length} months. ${s.cats[0][0]} is the largest line at ${Math.round(s.cats[0][1]/s.tot*100)}%.`,
    s.ms.length>1&&(()=>{const l=s.ms.at(-1),p=s.ms.at(-2),ch=(l[1]-p[1])/p[1]*100;return p[1]>0?`${l[0]} was ${inr(l[1])}, ${ch>=0?'up':'down'} ${Math.abs(ch).toFixed(1)}% on ${p[0]}.`:`${l[0]} was ${inr(l[1])}.`})(),
    s.outliers.length?`${s.outliers.length} entr${s.outliers.length>1?'ies look':'y looks'} unusually large for their category (e.g. ${s.outliers[0].v||s.outliers[0].c} ${inr(s.outliers[0].a)} on ${s.outliers[0].d}).`:'No unusual spikes found.',
    s.dups.length?`${s.dups.length} possible duplicate payment${s.dups.length>1?'s':''} (same date, vendor and amount).`:'No duplicates found.',
    s.skipped>0&&`${s.skipped} row${s.skipped>1?'s were':' was'} skipped because the date or amount could not be read.`,
    s.credits>0&&`${s.credits} money-in row${s.credits>1?'s':''} (opposite sign, ${inr(s.creditAmt)}) left out of the spend totals.`,
    s.pend.length&&`${s.pend.length} ${s.pend.length>1?'entries':'entry'} worth ${inr(s.pendAmt)} ${s.pend.length>1?'are':'is'} still pending.`].filter(Boolean);
  const agg=s?`Total spend ${inr(s.tot)} across ${s.rows.length} entries in ${s.ms.length} months. Largest category is ${Math.round(s.cats[0][1]/s.tot*100)}% of spend. `+(s.ms.length>1?`Latest month is ${((s.ms.at(-1)[1]-s.ms.at(-2)[1])/(s.ms.at(-2)[1]||1)*100).toFixed(1)}% vs the month before. `:'')+`${s.outliers.length} unusually large entries, ${s.dups.length} possible duplicates, ${s.pend.length} pending worth ${inr(s.pendAmt)}.`:'';
  return(<><h2>Finance: spreadsheet summary</h2>
  <p className="lead">Turn a buried spreadsheet into a one-page readout: totals, categories, trend, outliers and duplicates.</p>
  <div className="grid"><div className="card">
    <label>Ledger CSV (any columns, first line = headers)</label><textarea value={text} placeholder={"date,category,vendor,amount\n2026-11-09,Software,AWS,12000"} onChange={e=>setText(e.target.value)}/>
    <MapPicker fields={FIELDS} m={m}/>
    <button className="g" onClick={()=>{if(text.trim()&&!confirm("Replace your ledger with the sample?"))return;const t=sampleLedger();setText(t);run(t,{date:0,category:1,vendor:2,amount:3,status:4})}}>Try with a sample ledger</button>
    <button className="p" onClick={()=>run(text)}>Summarise</button>
    <button className="g" disabled={!s||ai.busy} onClick={()=>ai.run('finance',agg)}>{ai.busy?'Working...':'Readout with AI'}</button>
    {s&&<AiNote what={'only these totals: "'+agg+'" (no vendor or category names, no rows)'}/>}
    <SaveBtn tab="finance" disabled={!s} build={()=>({payload:{text:m.text,map:m.map},title:`Ledger summary ${s.rows.length} entries`,summary:`${inr(s.tot)} total, ${s.outliers.length} outliers, ${s.dups.length} duplicates`})}/>
    <label style={{marginTop:14}}>Upload CSV or Excel (.xlsx)</label><input type="file" accept=".csv,.txt,.xlsx" onChange={async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const t=await fileText(f);setText(t);setS(null);setBad(false);setPend(1);setUp(f.name+' loaded'+(/\.xlsx$/i.test(f.name)?' (first sheet)':'')+'. Summarised with the columns found. Check the mapping and press Summarise again if one is wrong.')}catch(x){setUp('Could not read that file: '+(x.message||'unknown error'))}}}/>{up&&<div className="note">{up}</div>}
    <p className="note">The sample ledger (optional) is made up. Needs a date and an amount column; dates like 2026-11-09 or 09/11/2026 (day first) are read. Spend is treated as positive, and a statement of all negatives is flipped. Rules only, no AI. The file is read in your browser; only the totals shown in the note go to AI, and only when you click the AI button.</p></div>
  <div>{bad&&<div className="card">Could not read any rows. Check that the Date and Amount columns are mapped and the file has amounts (a bank export with debits as negatives is fine).</div>}
  {s&&<><div className="kpis"><Kpi v={inr(s.tot)} l="total"/><Kpi v={s.outliers.length} l="outliers"/><Kpi v={s.dups.length} l="duplicates"/><Kpi v={inr(s.pendAmt)} l="pending"/></div>
    <div className="card" style={{marginBottom:14}}><b>Readout</b><AiBox ai={ai}/><ul style={{margin:'8px 0 0',paddingLeft:18}}>{lines.map((l,i)=><li key={i}>{l}</li>)}</ul></div>
    <div className="grid" style={{gridTemplateColumns:'1fr 1fr'}}><div className="card"><b>By category</b><Bars items={s.cats}/></div><div className="card"><b>By month</b><Bars items={s.ms}/></div></div>
    <div className="card" style={{marginTop:14}}><b>Needs a look</b><table><thead><tr><th>Date</th><th>Category</th><th>Vendor</th><th>Amount</th><th>Flag</th></tr></thead><tbody>
      {s.outliers.map((x,i)=><tr key={'o'+i}><td>{x.d}</td><td>{x.c}</td><td>{x.v}</td><td>{inr(x.a)}</td><td><span className="pill w">Outlier</span></td></tr>)}
      {s.dups.map((x,i)=><tr key={'d'+i}><td>{x.d}</td><td>{x.c}</td><td>{x.v}</td><td>{inr(x.a)}</td><td><span className="pill w">Duplicate</span></td></tr>)}</tbody></table></div></>}
  {!s&&!bad&&<div className="card" style={{color:'var(--mute)'}}>Paste or upload your ledger, check the column mapping, then press Summarise.</div>}</div></div></>);
}
