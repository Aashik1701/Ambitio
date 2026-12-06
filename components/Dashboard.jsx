'use client';
// Ultimate dashboard: the browser computes every number while reading the file; this only draws them.
// Charts are pure SVG, no libraries. Best view is auto-chosen and switchable.
import {useState,useMemo} from 'react';
import {inr} from '../lib/util';
import {num} from '../lib/profile';
import {Narrate} from './Ui';
const W=560,H=180,PX=34,PY=18;
const xr=(i,n)=>PX+(W-PX-8)*(n<2?.5:i/(n-1));
const yr=(v,mx)=>H-PY-(H-PY-14)*(mx>0?v/mx:0);
const Ticks=({labels})=>{const n=labels.length,ev=Math.max(1,Math.ceil(n/6));
  return labels.map((l,i)=>i%ev===0||i===n-1?<text key={i} x={xr(i,n)} y={H-4} fontSize="9" textAnchor="middle" fill="var(--mute)">{l}</text>:null)};
const LineChart=({labels,vals,money})=>{const mx=Math.max(1,...vals);
  const d=vals.map((v,i)=>(i?'L':'M')+xr(i,vals.length).toFixed(1)+','+yr(v,mx).toFixed(1)).join(' ');
  return(<svg viewBox={`0 0 ${W} ${H}`} style={{width:'100%',height:'auto'}} role="img" aria-label="Trend over time">
    <line x1={PX} y1={H-PY} x2={W-8} y2={H-PY} stroke="var(--line)"/>
    <line x1={PX} y1={10} x2={PX} y2={H-PY} stroke="var(--line)"/>
    <path d={d} fill="none" stroke="var(--acc,#4f6ef7)" strokeWidth="2"/>
    {vals.map((v,i)=><circle key={i} cx={xr(i,vals.length)} cy={yr(v,mx)} r="2.4" fill="var(--acc,#4f6ef7)"><title>{labels[i]}: {money?inr(v):num(v)}</title></circle>)}
    <text x={PX-4} y={14} fontSize="9" textAnchor="end" fill="var(--mute)">{money?inr(mx):num(mx)}</text>
    <Ticks labels={labels}/>
  </svg>)};
const BarChart=({labels,vals,money,h})=>{const mx=Math.max(1,...vals);const n=vals.length;
  const bw=(W-PX-8)/n;
  return(<svg viewBox={`0 0 ${W} ${h||H}`} style={{width:'100%',height:'auto'}} role="img" aria-label="Bar chart">
    <line x1={PX} y1={(h||H)-PY} x2={W-8} y2={(h||H)-PY} stroke="var(--line)"/>
    {vals.map((v,i)=>{const bh=((h||H)-PY-14)*(v/mx);return(<rect key={i} x={PX+i*bw+1} y={(h||H)-PY-bh} width={Math.max(1,bw-2)} height={bh} fill="var(--acc,#4f6ef7)" opacity={.85}><title>{labels[i]}: {money?inr(v):num(v)}</title></rect>)})}
    <text x={PX-4} y={14} fontSize="9" textAnchor="end" fill="var(--mute)">{money?inr(mx):num(mx)}</text>
    <Ticks labels={labels}/>
  </svg>)};
const CatBars=({items,onPick,pick})=>{const mx=Math.max(1,...items.map(x=>x.count));
  return(<table><tbody>{items.map(it=>(<tr key={it.label} style={{cursor:'pointer'}} onClick={()=>onPick(it.label===pick?null:it.label)}>
    <td style={{maxWidth:140,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}} title={it.label}>{it.label}</td>
    <td style={{width:'46%'}}><div className="bg"><div className="bar" style={{width:`${it.count/mx*100}%`}}/></div></td>
    <td>{it.count.toLocaleString('en-IN')}</td></tr>))}</tbody></table>)};
const Heat=({cols,m})=>(<table><thead><tr><th></th>{cols.map(c=><th key={c} style={{fontSize:11}}>{c.length>10?c.slice(0,9)+'…':c}</th>)}</tr></thead>
  <tbody>{m.map((row,i)=>(<tr key={i}><td style={{fontSize:11}}>{cols[i]}</td>{row.map((v,j)=>(<td key={j} style={{textAlign:'center',background:i===j?'transparent':`rgba(79,110,247,${Math.abs(v)*.55})`,color:Math.abs(v)>.6?'#fff':'inherit'}} title={`${cols[i]} vs ${cols[j]}: ${v}`}>{i===j?'—':v.toFixed(2)}</td>))}</tr>))}</tbody></table>);
const Scatter=({pts})=>{const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const sx=v=>PX+(W-PX-8)*(x1>x0?(v-x0)/(x1-x0):.5),sy=v=>H-PY-(H-PY-14)*(y1>y0?(v-y0)/(y1-y0):.5);
  return(<svg viewBox={`0 0 ${W} ${H}`} style={{width:'100%',height:'auto'}} role="img" aria-label="Scatter plot">
    <line x1={PX} y1={H-PY} x2={W-8} y2={H-PY} stroke="var(--line)"/><line x1={PX} y1={10} x2={PX} y2={H-PY} stroke="var(--line)"/>
    {pts.map((p,i)=><circle key={i} cx={sx(p[0])} cy={sy(p[1])} r="1.8" fill="var(--acc,#4f6ef7)" opacity={.45}/>)}
    <text x={PX-4} y={14} fontSize="9" textAnchor="end" fill="var(--mute)">{num(y1)}</text>
    <text x={W-8} y={H-4} fontSize="9" textAnchor="end" fill="var(--mute)">{num(x1)}</text>
  </svg>)};
const Hist=({h})=><BarChart labels={h.counts.map((_,i)=>num(h.lo+h.w*i))} vals={h.counts}/>;
// Rules-based insights from the computed aggregates. Numbers only.
export function dashInsights(p){
  const v=p.viz,out=[];
  if(!v)return out;
  if(v.months&&v.months.length>=3){const ms=v.months,a=ms.at(-1),b=ms.at(-2);
    if(b.c>0)out.push(`Latest month ${a.k} has ${a.c.toLocaleString('en-IN')} rows, ${a.c>=b.c?'up':'down'} ${Math.abs((a.c-b.c)/b.c*100).toFixed(0)}% on ${b.k}.`);
    const pk=ms.reduce((x,y)=>y.c>x.c?y:x);out.push(`Busiest month is ${pk.k} with ${pk.c.toLocaleString('en-IN')} rows.`);
    if(a.s&&b.s)out.push(`By amount, ${a.k} totals ${inr(a.s)} vs ${inr(b.s)} in ${b.k}.`)}
  if(v.weekday){const names=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];const mx=Math.max(...v.weekday),i=v.weekday.indexOf(mx),tot=v.weekday.reduce((a,b)=>a+b,0);
    if(tot>0&&mx/tot>.2)out.push(`${names[i]}s stand out: ${Math.round(mx/tot*100)}% of all rows land on a ${names[i]}.`)}
  if(v.cats)for(const c of v.cats){const t=c.top[0],sum=c.top.reduce((a,x)=>a+x.count,0);
    if(t&&sum>0){const sh=Math.round(t.count/p.rows*100);if(sh>=40)out.push(`"${c.name}" is concentrated: one label covers ${sh}% of rows.`);
      else out.push(`"${c.name}" splits across ${c.distinct} labels; the biggest covers ${sh}% of rows.`)}}
  if(v.numCols)for(const c of v.numCols){if(c.overShare>0)out.push(`"${c.name}": about ${c.overShare}% of sampled rows sit above the usual range (over ${num(c.fence)}), worth a look as outliers.`);
    if(c.max>0&&c.median>0&&c.max/c.median>50)out.push(`"${c.name}" is very skewed: the largest value is ${Math.round(c.max/c.median)}x the typical row.`)}
  if(v.corr){const {cols,m}=v.corr;for(let i=0;i<cols.length;i++)for(let j=i+1;j<cols.length;j++){const r=m[i][j];
    if(Math.abs(r)>=.7)out.push(`"${cols[i]}" and "${cols[j]}" move together strongly (r=${r.toFixed(2)}).`)}}
  if(p.dupRows)out.push(`${p.dupRows.toLocaleString('en-IN')} exact duplicate row${p.dupRows>1?'s':''} found.`);
  const blanks=p.cols.filter(c=>c.blank>p.rows*.1&&c.type!=='empty');
  if(blanks.length)out.push(`Missing data: ${blanks.slice(0,3).map(c=>`"${c.name}" is blank in ${Math.round(c.blank/p.rows*100)}% of rows`).join('; ')}.`);
  return out.slice(0,10);
}
// What the AI may see: aggregate numbers only, no label text, no row values.
export function dashText(p,limit=3000){
  const v=p.viz,L=[];
  if(!v)return'';
  if(v.months&&v.months.length)L.push(`Rows per month: ${v.months.map(m=>`${m.k}:${m.c}${m.s?` (sum ${Math.round(m.s)})`:''}`).join(', ')}.`);
  if(v.weekday)L.push(`Rows by weekday (Sun-Sat): ${v.weekday.join(', ')}.`);
  if(v.cats)for(const c of v.cats)L.push(`Category column "${c.name}" (${c.distinct} labels), top label shares of rows in %: ${c.top.slice(0,5).map(t=>Math.round(t.count/p.rows*100)).join(', ')}. (Label names withheld.)`);
  if(v.numCols)for(const c of v.numCols)L.push(`Number column "${c.name}": min ${Math.round(c.min*100)/100}, p25 ${Math.round(c.q1*100)/100}, median ${Math.round(c.median*100)/100}, p75 ${Math.round(c.q3*100)/100}, max ${Math.round(c.max*100)/100}, about ${c.overShare}% above the upper fence ${Math.round(c.fence*100)/100}.`);
  if(v.corr)L.push(`Correlations among [${v.corr.cols.join(', ')}]: ${v.corr.m.map(r=>r.join('/')).join(' ')}.`);
  return L.join('\n').slice(0,limit);
}
export default function Dashboard({prof,head,aiDash,onAiDash}){
  const v=prof.viz;
  const [view,setView]=useState('auto'),[measure,setMeasure]=useState('count'),[from,setFrom]=useState(''),[to,setTo]=useState(''),[pick,setPick]=useState(null);
  const months=useMemo(()=>{if(!v?.months)return null;return v.months.filter(m=>(!from||m.k>=from)&&(!to||m.k<=to))},[v,from,to]);
  const ins=useMemo(()=>dashInsights(prof),[prof]);
  if(!v)return null;
  const hasTime=months&&months.length>=2,hasDays=v.days&&v.days.length>=3;
  const timeView=view==='auto'?(hasTime?'line':hasDays?'days':'bar'):view;
  const mvals=months?(measure==='sum'&&months.some(m=>m.s)?months.map(m=>m.s):months.map(m=>m.c)):[];
  const money=measure==='sum'&&months?.some(m=>m.s);
  const exportTxt=()=>{const t=[`Insights export - ${head||'spreadsheet'}`,`Rows: ${prof.rows.toLocaleString('en-IN')}, columns: ${prof.cols.length+prof.extra}${prof.span?`, period ${prof.span.min} to ${prof.span.max}`:''}.`,'',...ins.map((x,i)=>`${i+1}. ${x}`)].join('\n');
    const b=new Blob([t],{type:'text/plain'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='insights.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
  return(<div className="card" style={{marginBottom:14}}>
    <b>Dashboard</b> <span className="tag">auto-built from the columns</span>
    <div className="kpis" style={{marginTop:10}}>
      <div className="kpi"><b>{prof.rows.toLocaleString('en-IN')}</b><span>rows</span></div>
      <div className="kpi"><b>{prof.cols.length+prof.extra}</b><span>columns</span></div>
      {prof.span&&<div className="kpi"><b style={{fontSize:15}}>{prof.span.min} → {prof.span.max}</b><span>period</span></div>}
      {prof.dupRows>0&&<div className="kpi"><b>{prof.dupRows.toLocaleString('en-IN')}</b><span>duplicates</span></div>}
    </div>
    {hasTime&&<div style={{marginTop:12}}>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',marginBottom:6}}>
        <b style={{fontSize:13}}>Over time ({v.dateCol})</b>
        <select style={{width:"auto"}} value={view} onChange={e=>setView(e.target.value)} aria-label="Chart style">
          <option value="auto">Best view (auto)</option><option value="line">Line</option><option value="bar">Bars</option>{hasDays&&<option value="days">Daily</option>}
        </select>
        {months.some(m=>m.s)?<select style={{width:"auto"}} value={measure} onChange={e=>setMeasure(e.target.value)} aria-label="Measure"><option value="count">Row count</option><option value="sum">Amount</option></select>:null}
        {months.length>4&&<><select style={{width:"auto"}} value={from} onChange={e=>setFrom(e.target.value)} aria-label="From month"><option value="">From</option>{v.months.map(m=><option key={m.k} value={m.k}>{m.k}</option>)}</select>
        <select style={{width:"auto"}} value={to} onChange={e=>setTo(e.target.value)} aria-label="To month"><option value="">To</option>{v.months.map(m=><option key={m.k} value={m.k}>{m.k}</option>)}</select></>}
      </div>
      {timeView==='days'&&hasDays?<BarChart labels={v.days.map(d=>d.k.slice(5))} vals={v.days.map(d=>d.c)}/>
        :timeView==='bar'?<BarChart labels={months.map(m=>m.k)} vals={mvals} money={money}/>
        :<LineChart labels={months.map(m=>m.k)} vals={mvals} money={money}/>}
    </div>}
    {v.weekday&&v.weekday.some(x=>x>0)&&<details style={{marginTop:10}}><summary>By weekday</summary><BarChart h={150} labels={['Sun','Mon','Tue','Wed','Thu','Fri','Sat']} vals={v.weekday}/></details>}
    {v.cats?.length>0&&<div style={{marginTop:12}}><b style={{fontSize:13}}>Breakdown</b>
      <div className="grid" style={{gridTemplateColumns:v.cats.length>1?'1fr 1fr':'1fr',marginTop:6}}>
        {v.cats.map(c=>(<div key={c.name}><div className="note" style={{marginBottom:4}}>{c.name} · {c.distinct} labels</div><CatBars items={c.top} onPick={setPick} pick={pick}/>
          {pick&&c.top.some(t=>t.label===pick)&&<div className="note">“{pick}” appears in {(c.top.find(t=>t.label===pick).count/prof.rows*100).toFixed(1)}% of all rows.</div>}</div>))}
      </div></div>}
    {v.numCols?.length>0&&<div style={{marginTop:12}}><b style={{fontSize:13}}>Distribution</b>
      <div className="grid" style={{gridTemplateColumns:v.numCols.length>1?'1fr 1fr':'1fr',marginTop:6}}>
        {v.numCols.map(c=>(<div key={c.name}><div className="note" style={{marginBottom:4}}>{c.name} · typical {num(c.median)}, range {num(c.min)} to {num(c.max)}</div><Hist h={c.hist}/></div>))}
      </div></div>}
    {v.corr&&v.corr.cols.length>1&&<details style={{marginTop:10}}><summary>How the number columns relate</summary><Heat cols={v.corr.cols} m={v.corr.m}/></details>}
    {v.scatter?.length>100&&v.numCols?.length>1&&<details style={{marginTop:10}}><summary>Scatter: {v.numCols[0].name} vs {v.numCols[1].name} (sample of {v.scatter.length.toLocaleString('en-IN')} rows)</summary><Scatter pts={v.scatter}/></details>}
    {onAiDash&&<div style={{marginTop:12}}><b style={{fontSize:13}}>AI pattern read</b>
      {aiDash.busy&&<div className="think" role="status"><i/><i/><i/> Reading the aggregate numbers...</div>}
      {!aiDash.busy&&aiDash.out&&aiDash.out.ok&&<><div className="tag">Written by AI from aggregate numbers only (no rows, no labels)</div><div className="ai" style={{marginTop:6}}><Narrate text={aiDash.out.text}/></div></>}
      {!aiDash.busy&&!(aiDash.out&&aiDash.out.ok)&&<div className="note">{aiDash.out?'AI did not answer, so the rules insights below still stand.':'Optional. Sends only aggregate numbers (counts, totals, ranges, shares) with column names to Groq, or to Google Gemini if Groq is busy. No rows, no label names, nothing typed inside cells.'}</div>}
      <button className="g" onClick={onAiDash} disabled={aiDash.busy}>{aiDash.busy?'Working...':(aiDash.out&&aiDash.out.ok?'Read again with AI':'AI pattern read')}</button></div>}
    {ins.length>0&&<div style={{marginTop:12}}><b style={{fontSize:13}}>Insights (rules)</b>
      <ul style={{margin:'6px 0 0',paddingLeft:18}}>{ins.map((x,i)=><li key={i}>{x}</li>)}</ul>
      <button className="g" style={{marginTop:8}} onClick={exportTxt}>Export insights (.txt)</button></div>}
    {v.extremes?.length>0&&<details style={{marginTop:10}}><summary>Largest rows (kept on this device only)</summary>
      <table><tbody>{v.extremes.map((r,i)=>(<tr key={i}>{r.slice(0,6).map((c,j)=><td key={j} style={{fontSize:12}}>{c}</td>)}</tr>))}</tbody></table></details>}
    <div className="note" style={{marginTop:10}}>Every number above is computed in your browser while the file is read. Category labels and the largest rows never leave this device; the AI (when used) sees only column names and aggregate numbers.</div>
  </div>);
}
