'use client';
// Ultimate dashboard: the browser computes every number while reading the file; this only draws them.
// Charts are pure SVG, no libraries. Interactive: hover/tap tooltips, click to filter, legend toggles, drag to zoom.
import {useState,useMemo,useCallback,useRef} from 'react';
import {inr} from '../lib/util';
import {num} from '../lib/profile';
import {Narrate} from './Ui';
const W=560,H=180,PX=34,PY=18;
// Colour-blind-safe palette (Okabe-Ito family); mid-tones read on both light and dark themes.
const PAL=['#0072B2','#E69F00','#009E73','#D55E00','#56B4E9','#CC79A7','#7570B3','#A6761D'];
const xr=(i,n)=>PX+(W-PX-8)*(n<2?.5:i/(n-1));
const yr=(v,mx)=>H-PY-(H-PY-14)*(mx>0?v/mx:0);
const xiAt=(e,n,rect)=>{const x=(e.clientX-rect.left)/rect.width*W;return Math.max(0,Math.min(n-1,Math.round((x-PX)/(W-PX-8)*(n-1))))};
// Shared hover/tap tooltip. Positioned HTML overlay so it also works on touch.
function useTip(){const[tip,setTip]=useState(null);
  const show=useCallback((e,html)=>{const box=e.currentTarget.closest('.chart');if(!box)return;const r=box.getBoundingClientRect();
    setTip({x:Math.min(r.width-10,Math.max(52,e.clientX-r.left)),y:Math.max(4,e.clientY-r.top-14),html})},[]);
  const hide=useCallback(()=>setTip(null),[]);
  return{tip,show,hide}}
const Tip=({tip})=>tip?<div className="tip" role="tooltip" style={{left:tip.x,top:tip.y}}>{tip.html}</div>:null;
const Ticks=({labels})=>{const n=labels.length,ev=Math.max(1,Math.ceil(n/6));
  return labels.map((l,i)=>i%ev===0||i===n-1?<text key={i} x={xr(i,n)} y={H-4} fontSize="9" textAnchor="middle" fill="var(--mute)">{l}</text>:null)};
const Axes=()=>(<><line x1={PX} y1={H-PY} x2={W-8} y2={H-PY} stroke="var(--line)"/><line x1={PX} y1={10} x2={PX} y2={H-PY} stroke="var(--line)"/></>);
// Area/line/bar over time with crosshair tooltip and drag-to-zoom.
function TimeChart({labels,vals,money,view,onZoom}){
  const{tip,show,hide}=useTip();const svg=useRef();const drag=useRef(null);const[sel,setSel]=useState(null);
  const n=vals.length,mx=Math.max(1,...vals);
  const pts=vals.map((v,i)=>[xr(i,n),yr(v,mx)]);
  const line=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
  const area=line+` L${pts[n-1][0].toFixed(1)},${H-PY} L${pts[0][0].toFixed(1)},${H-PY} Z`;
  const down=e=>{if(!onZoom||n<3)return;e.currentTarget.setPointerCapture(e.pointerId);drag.current={a:xiAt(e,n,svg.current.getBoundingClientRect()),b:null}};
  const move=e=>{const r=svg.current.getBoundingClientRect();const i=xiAt(e,n,r);
    if(drag.current){drag.current.b=i;setSel([Math.min(drag.current.a,i),Math.max(drag.current.a,i)]);hide()}
    else show(e,<><b>{labels[i]}</b><br/>{money?inr(vals[i]):num(vals[i])} {money?'':'rows'}</>)};
  const up=()=>{if(drag.current&&drag.current.b!=null&&Math.abs(drag.current.b-drag.current.a)>=1&&onZoom){onZoom(Math.min(drag.current.a,drag.current.b),Math.max(drag.current.a,drag.current.b))}
    drag.current=null;setSel(null)};
  const bw=(W-PX-8)/n;
  return(<div className="chart" style={{position:'relative'}}>
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} style={{width:'100%',height:'auto',touchAction:'pan-y',cursor:onZoom?'crosshair':'default'}}
      role="img" aria-label={(view==='bar'?'Bar chart':'Area chart')+' of '+(money?'amount':'rows')+' over time. Drag across it to zoom into a range.'}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={()=>{hide();if(drag.current){drag.current=null;setSel(null)}}}>
      <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={PAL[0]} stopOpacity=".35"/><stop offset="1" stopColor={PAL[0]} stopOpacity=".02"/></linearGradient></defs>
      <Axes/>
      {view==='bar'?vals.map((v,i)=>{const bh=(H-PY-14)*(v/mx);return(<rect key={i} className="grow" x={PX+i*bw+1} y={H-PY-bh} width={Math.max(1,bw-2)} height={bh} fill={PAL[i%PAL.length]} opacity={sel&&(i<sel[0]||i>sel[1])?.25:.85}/>)})
        :<><path d={area} fill="url(#ag)"/><path d={line} fill="none" stroke={PAL[0]} strokeWidth="2"/></>}
      {view!=='bar'&&pts.map((p,i)=><circle key={i} cx={p[0]} cy={p[1]} r="2.4" fill={PAL[0]} opacity={sel&&(i<sel[0]||i>sel[1])?.25:1}/>)}
      {sel&&<rect x={xr(sel[0],n)-(view==='bar'?bw/2:0)} y={8} width={Math.max(2,xr(sel[1],n)-xr(sel[0],n)+(view==='bar'?bw:0))} height={H-PY-8} fill={PAL[0]} opacity=".12" stroke={PAL[0]} strokeDasharray="3 2"/>}
      <text x={PX-4} y={14} fontSize="9" textAnchor="end" fill="var(--mute)">{money?inr(mx):num(mx)}</text>
      <Ticks labels={labels}/>
    </svg><Tip tip={tip}/></div>)}
// Stacked area: months x top category labels, legend toggles series.
function StackedArea({stack}){
  const{tip,show,hide}=useTip();const[off,setOff]=useState({});
  const names=[...stack.labels,'Other'];
  const on=names.map((_,i)=>!off[i]);
  const ms=stack.months,n=ms.length;
  const cum=ms.map(m=>{let a=0;return names.map((_,i)=>on[i]?(a+=(i<stack.labels.length?m.vals[i]:m.other)):a)});
  const mx=Math.max(1,...cum.map(c=>c[c.length-1]));
  const y=v=>H-PY-(H-PY-14)*(v/mx);
  const svg=useRef();
  const move=e=>{const r=svg.current.getBoundingClientRect();const i=xiAt(e,n,r);const m=ms[i];
    show(e,<><b>{m.k}</b><br/>{names.map((nm,j)=>on[j]?<span key={j}><i className="dotc" style={{background:PAL[j%PAL.length]}}/>{nm}: {num(j<stack.labels.length?m.vals[j]:m.other)}<br/></span>:null)}</>)};
  return(<div className="chart" style={{position:'relative'}}>
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} style={{width:'100%',height:'auto'}} role="img" aria-label={`Stacked area chart of rows per month split by ${stack.name}`} onPointerMove={move} onPointerLeave={hide}>
      <Axes/>
      {names.map((nm,si)=>{if(!on[si])return null;
        const top=cum.map((c,i)=>xr(i,n).toFixed(1)+','+y(c[si]).toFixed(1));
        const base=cum.map((c,i)=>xr(i,n).toFixed(1)+','+y(si>0?c[si-1]:0).toFixed(1)).reverse();
        return(<path key={si} className="fadein" d={'M'+top.join(' L')+' L'+base.join(' L')+' Z'} fill={PAL[si%PAL.length]} opacity=".78" onClick={()=>setOff(o=>({...o,[si]:!o[si]}))} style={{cursor:'pointer'}}/>)})}
      <text x={PX-4} y={14} fontSize="9" textAnchor="end" fill="var(--mute)">{num(mx)}</text>
      <Ticks labels={ms.map(m=>m.k)}/>
    </svg><Tip tip={tip}/>
    <Legend names={names} off={off} toggle={i=>setOff(o=>({...o,[i]:!o[i]}))}/></div>)}
const Legend=({names,off,toggle,onPick,pick})=>(<div className="legend">{names.map((nm,i)=>(<button key={i} type="button" className={"lg"+(off&&off[i]?' off':'')+(pick===nm?' on':'')} onClick={()=>toggle?toggle(i):onPick(pick===nm?null:nm)} aria-pressed={pick===nm||(off?!off[i]:true)}>
  <i className="dotc" style={{background:PAL[i%PAL.length]}}/>{nm.length>18?nm.slice(0,17)+'…':nm}</button>))}</div>);
// Donut of category shares. Legend click filters, hover shows share.
function Donut({items,total,onPick,pick}){
  const{tip,show,hide}=useTip();
  const top=items.slice(0,7),rest=total-top.reduce((a,x)=>a+x.count,0);
  const segs=[...top.map(t=>({label:t.label,count:t.count})),...(rest>0?[{label:'Everything else',count:rest,other:1}]:[])];
  const R=64,C=2*Math.PI*R;let acc=0;
  const parts=segs.map((s,i)=>{const frac=total>0?s.count/total:0;const seg={...s,i,frac,off:acc};acc+=frac;return seg});
  const act=pick?parts.find(p=>p.label===pick):null;
  return(<div className="chart donutwrap" style={{position:'relative'}}>
    <svg viewBox="0 0 200 200" style={{width:'min(220px,60%)',height:'auto'}} role="img" aria-label="Donut chart of category shares. Choose a slice to filter.">
      {parts.map(p=>(<circle key={p.i} className="fadein" cx="100" cy="100" r={R} fill="none" strokeWidth={pick===p.label?34:26}
        stroke={p.other?'var(--dot)':PAL[p.i%PAL.length]} strokeDasharray={`${(p.frac*C).toFixed(2)} ${C.toFixed(2)}`} strokeDashoffset={(-p.off*C+C/4).toFixed(2)}
        opacity={pick&&pick!==p.label?0.25:1} style={{cursor:p.other?'default':'pointer',transition:'stroke-width .2s'}}
        tabIndex={p.other?-1:0} role={p.other?undefined:'button'} aria-label={p.other?undefined:`${p.label}: ${p.count.toLocaleString('en-IN')} rows, ${(p.frac*100).toFixed(1)} percent. Activate to filter.`}
        onKeyDown={e=>{if(!p.other&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onPick(pick===p.label?null:p.label)}}}
        onPointerMove={e=>show(e,<><b>{p.label}</b><br/>{p.count.toLocaleString('en-IN')} rows ({(p.frac*100).toFixed(1)}%)</>)} onPointerLeave={hide}
        onClick={()=>!p.other&&onPick(pick===p.label?null:p.label)}>
          <title>{p.label}: {p.count.toLocaleString('en-IN')} rows ({(p.frac*100).toFixed(1)}%)</title></circle>))}
      <text x="100" y="96" textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--ink)">{act?num(act.count):total.toLocaleString('en-IN')}</text>
      <text x="100" y="112" textAnchor="middle" fontSize="9" fill="var(--mute)">{act?(act.frac*100).toFixed(1)+'% of rows':'rows'}</text>
    </svg><Tip tip={tip}/></div>)}
// Pareto: ranked bars + cumulative share line.
function Pareto({items,total,onPick,pick}){
  const{tip,show,hide}=useTip();
  const mx=Math.max(1,...items.map(x=>x.count));const n=items.length;const bw=(W-PX-8)/n;
  let acc=0;const cumv=items.map(x=>{acc+=x.count;return acc/total});
  return(<div className="chart" style={{position:'relative'}}>
    <svg viewBox={`0 0 ${W} ${H}`} style={{width:'100%',height:'auto'}} role="img" aria-label="Pareto chart: ranked categories with cumulative share line">
      <Axes/>
      {items.map((it,i)=>{const bh=(H-PY-14)*(it.count/mx);return(<g key={i} tabIndex={0} role="button" style={{cursor:'pointer'}}
        aria-label={`${it.label}: ${it.count.toLocaleString('en-IN')} rows, cumulative ${(cumv[i]*100).toFixed(0)} percent. Activate to filter.`}
        onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onPick(pick===it.label?null:it.label)}}}
        onClick={()=>onPick(pick===it.label?null:it.label)}
        onPointerMove={e=>show(e,<><b>{it.label}</b><br/>{it.count.toLocaleString('en-IN')} rows ({(it.count/total*100).toFixed(1)}%)<br/>cumulative {(cumv[i]*100).toFixed(0)}%</>)} onPointerLeave={hide}>
        <rect className="grow" x={PX+i*bw+2} y={H-PY-bh} width={Math.max(1,bw-4)} height={bh} fill={PAL[i%PAL.length]} opacity={pick&&pick!==it.label?.3:.9} rx="2"/>
        <title>{it.label}: {it.count.toLocaleString('en-IN')} rows</title></g>)})}
      <path d={cumv.map((c,i)=>(i?'L':'M')+xr(i,n).toFixed(1)+','+(H-PY-(H-PY-14)*c).toFixed(1)).join(' ')} fill="none" stroke="var(--ink)" strokeWidth="1.6" strokeDasharray="1 0" opacity=".7"/>
      {cumv.map((c,i)=><circle key={i} cx={xr(i,n)} cy={H-PY-(H-PY-14)*c} r="2.2" fill="var(--ink)" opacity=".7"/>)}
      <text x={PX-4} y={14} fontSize="9" textAnchor="end" fill="var(--mute)">{num(mx)}</text>
      <Ticks labels={items.map(x=>x.label.length>8?x.label.slice(0,7)+'…':x.label)}/>
    </svg><Tip tip={tip}/></div>)}
// Box-and-whisker per number column.
function BoxPlot({c}){
  const{tip,show,hide}=useTip();
  const x=v=>PX+(W-PX-8)*(c.max>c.min?(v-c.min)/(c.max-c.min):.5);
  const mid=24;
  return(<div className="chart" style={{position:'relative'}}>
    <svg viewBox={`0 0 ${W} 48`} style={{width:'100%',height:'auto'}} role="img" aria-label={`Box plot for ${c.name}: typical ${num(c.median)}, middle half ${num(c.q1)} to ${num(c.q3)}, range ${num(c.min)} to ${num(c.max)}`}
      onPointerMove={e=>show(e,<><b>{c.name}</b><br/>min {num(c.min)} · p25 {num(c.q1)} · median {num(c.median)}<br/>p75 {num(c.q3)} · max {num(c.max)}{c.overShare>0?<> · {c.overShare}% above {num(c.fence)}</>:null}</>)} onPointerLeave={hide}>
      <line x1={x(c.min)} y1={mid} x2={x(c.max)} y2={mid} stroke="var(--mute)" strokeWidth="1.2"/>
      <line x1={x(c.min)} y1={mid-7} x2={x(c.min)} y2={mid+7} stroke="var(--mute)" strokeWidth="1.2"/>
      <line x1={x(c.max)} y1={mid-7} x2={x(c.max)} y2={mid+7} stroke="var(--mute)" strokeWidth="1.2"/>
      {c.fence<c.max&&<line x1={x(c.fence)} y1={mid-10} x2={x(c.fence)} y2={mid+10} stroke={PAL[3]} strokeWidth="1.4" strokeDasharray="3 2"/>}
      <rect className="grow" x={x(c.q1)} y={mid-10} width={Math.max(2,x(c.q3)-x(c.q1))} height={20} fill={PAL[0]} opacity=".28" stroke={PAL[0]} rx="3"/>
      <line x1={x(c.median)} y1={mid-10} x2={x(c.median)} y2={mid+10} stroke={PAL[0]} strokeWidth="2.6"/>
      <text x={x(c.min)} y={44} fontSize="9" textAnchor="middle" fill="var(--mute)">{num(c.min)}</text>
      <text x={x(c.max)} y={44} fontSize="9" textAnchor="middle" fill="var(--mute)">{num(c.max)}</text>
      <text x={x(c.median)} y={8} fontSize="9" textAnchor="middle" fill="var(--mute)">{num(c.median)}</text>
    </svg><Tip tip={tip}/></div>)}
// Histogram with hover tooltips.
function Hist({h,name}){
  const{tip,show,hide}=useTip();
  const mx=Math.max(1,...h.counts);const n=h.counts.length;const bw=(W-PX-8)/n;
  return(<div className="chart" style={{position:'relative'}}>
    <svg viewBox={`0 0 ${W} 150`} style={{width:'100%',height:'auto'}} role="img" aria-label={`Histogram of ${name}`}>
      <line x1={PX} y1={150-PY} x2={W-8} y2={150-PY} stroke="var(--line)"/>
      {h.counts.map((v,i)=>{const bh=(150-PY-14)*(v/mx);return(<rect key={i} className="grow" x={PX+i*bw+1} y={150-PY-bh} width={Math.max(1,bw-2)} height={bh} fill={PAL[4]} opacity=".85"
        onPointerMove={e=>show(e,<>{num(h.lo+h.w*i)} to {num(h.lo+h.w*(i+1))}<br/><b>{v.toLocaleString('en-IN')}</b> rows</>)} onPointerLeave={hide}>
        <title>{num(h.lo+h.w*i)} to {num(h.lo+h.w*(i+1))}: {v.toLocaleString('en-IN')} rows</title></rect>)})}
      <text x={PX-4} y={14} fontSize="9" textAnchor="end" fill="var(--mute)">{num(mx)}</text>
      <Ticks labels={h.counts.map((_,i)=>num(h.lo+h.w*i))}/>
    </svg><Tip tip={tip}/></div>)}
// Weekday x month heatmap.
function WdHeat({wdMo}){
  const{tip,show,hide}=useTip();
  const mx=Math.max(1,...wdMo.flatMap(m=>m.d));const days=['S','M','T','W','T','F','S'];
  const rows=wdMo.slice(-18),rh=14,x0=52;
  return(<div className="chart" style={{position:'relative'}}>
    <svg viewBox={`0 0 ${W} ${rows.length*rh+22}`} style={{width:'100%',height:'auto'}} role="img" aria-label="Heatmap of rows by weekday and month">
      {rows.map((m,i)=>(<g key={m.k}>
        <text x={x0-4} y={i*rh+20} fontSize="8.5" textAnchor="end" fill="var(--mute)">{m.k.slice(2)}</text>
        {m.d.map((v,j)=>(<rect key={j} x={x0+j*((W-x0-6)/7)+1} y={i*rh+12} width={(W-x0-6)/7-2} height={rh-2} rx="2"
          fill={PAL[0]} opacity={v?(.15+.85*v/mx):.04} style={{cursor:'default'}}
          onPointerMove={e=>show(e,<><b>{m.k}</b>, {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][j]}<br/>{v.toLocaleString('en-IN')} rows</>)} onPointerLeave={hide}>
            <title>{m.k} {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][j]}: {v.toLocaleString('en-IN')} rows</title></rect>))}
      </g>))}
      {days.map((d,j)=><text key={'x'+j} x={x0+j*((W-x0-6)/7)+(W-x0-6)/14} y={9} fontSize="8.5" textAnchor="middle" fill="var(--mute)">{d}</text>)}
    </svg><Tip tip={tip}/>
    {wdMo.length>18&&<div className="note" style={{marginTop:4}}>Showing the latest 18 months of {wdMo.length}.</div>}</div>)}
// Waterfall of month-over-month amount change. Blue up, orange down (no red/green).
function Waterfall({months}){
  const{tip,show,hide}=useTip();
  const steps=months.map((m,i)=>({k:m.k,v:i===0?m.s:m.s-months[i-1].s,tot:m.s}));
  let run=0;const bars=steps.map((s,i)=>{const a=run;run=i===0?s.v:run+s.v;return{...s,from:i===0?0:a,to:run}});
  const mx=Math.max(1,...bars.map(b=>Math.max(b.from,b.to)));
  const bw=(W-PX-8)/bars.length;
  const y=v=>H-PY-(H-PY-14)*(Math.max(0,v)/mx);
  return(<div className="chart" style={{position:'relative'}}>
    <svg viewBox={`0 0 ${W} ${H}`} style={{width:'100%',height:'auto'}} role="img" aria-label="Waterfall chart of month over month change in amount">
      <Axes/>
      {bars.map((b,i)=>{const up=b.v>=0;return(<rect key={i} className="grow" x={PX+i*bw+2} y={y(Math.max(b.from,b.to))} width={Math.max(1,bw-4)} height={Math.max(1.5,Math.abs(y(b.from)-y(b.to)))} fill={up?PAL[0]:PAL[1]} opacity=".88" rx="2"
        onPointerMove={e=>show(e,<><b>{b.k}</b><br/>{i===0?'starts at':(up?'+':'')+inr(b.v)}<br/>total {inr(b.tot)}</>)} onPointerLeave={hide}>
        <title>{b.k}: {i===0?'starts at '+inr(b.v):(up?'+':'')+inr(b.v)+' (total '+inr(b.tot)+')'}</title></rect>)})}
      <text x={PX-4} y={14} fontSize="9" textAnchor="end" fill="var(--mute)">{inr(mx)}</text>
      <Ticks labels={months.map(m=>m.k)}/>
    </svg><Tip tip={tip}/></div>)}
const Spark=({vals})=>{const mx=Math.max(1,...vals),n=vals.length;
  const d=vals.map((v,i)=>(i?'L':'M')+(i/(n-1)*76+2).toFixed(1)+','+(20-(mx>0?v/mx:0)*16).toFixed(1)).join(' ');
  return(<svg width="80" height="22" aria-hidden="true" style={{display:'block',marginTop:3}}><path d={d} fill="none" stroke={PAL[0]} strokeWidth="1.6"/></svg>)};
const CatBars=({items,onPick,pick,total})=>{const mx=Math.max(1,...items.map(x=>x.count));
  return(<table><tbody>{items.map((it,i)=>(<tr key={it.label} style={{cursor:'pointer'}} onClick={()=>onPick(it.label===pick?null:it.label)}
    onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onPick(it.label===pick?null:it.label)}}} tabIndex={0} role="button"
    aria-label={`${it.label}: ${it.count.toLocaleString('en-IN')} rows, ${(it.count/total*100).toFixed(1)} percent. Activate to filter.`}>
    <td style={{maxWidth:140,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}} title={it.label}><i className="dotc" style={{background:PAL[i%PAL.length]}}/>{it.label}</td>
    <td style={{width:'46%'}}><div className="bg"><div className="bar grow" style={{width:`${it.count/mx*100}%`,background:PAL[i%PAL.length],opacity:pick&&pick!==it.label?.3:1}}/></div></td>
    <td>{it.count.toLocaleString('en-IN')}</td></tr>))}</tbody></table>)};
const Heat=({cols,m})=>(<table><thead><tr><th></th>{cols.map(c=><th key={c} style={{fontSize:11}}>{c.length>10?c.slice(0,9)+'…':c}</th>)}</tr></thead>
  <tbody>{m.map((row,i)=>(<tr key={i}><td style={{fontSize:11}}>{cols[i]}</td>{row.map((v,j)=>(<td key={j} style={{textAlign:'center',background:i===j?'transparent':v>=0?`rgba(0,114,178,${Math.abs(v)*.55})`:`rgba(213,94,0,${Math.abs(v)*.55})`,color:Math.abs(v)>.6?'#fff':'inherit'}} title={`${cols[i]} vs ${cols[j]}: ${v}`}>{i===j?'—':v.toFixed(2)}</td>))}</tr>))}</tbody></table>);
const Scatter=({pts})=>{const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const sx=v=>PX+(W-PX-8)*(x1>x0?(v-x0)/(x1-x0):.5),sy=v=>H-PY-(H-PY-14)*(y1>y0?(v-y0)/(y1-y0):.5);
  return(<svg viewBox={`0 0 ${W} ${H}`} style={{width:'100%',height:'auto'}} role="img" aria-label="Scatter plot of a row sample">
    <Axes/>
    {pts.map((p,i)=><circle key={i} cx={sx(p[0])} cy={sy(p[1])} r="1.8" fill={PAL[5]} opacity={.45}/>)}
    <text x={PX-4} y={14} fontSize="9" textAnchor="end" fill="var(--mute)">{num(y1)}</text>
    <text x={W-8} y={H-4} fontSize="9" textAnchor="end" fill="var(--mute)">{num(x1)}</text>
  </svg>)};
// Rules-based insights from the computed aggregates. Numbers only.
export function dashInsights(p){
  const v=p.viz,out=[];
  if(!v)return out;
  if(v.months&&v.months.length>=3){const ms=v.months,a=ms.at(-1),b=ms.at(-2);
    const bits=[];
    if(b.c>0)bits.push(`${a.c.toLocaleString('en-IN')} rows, ${a.c>=b.c?'up':'down'} ${Math.abs((a.c-b.c)/b.c*100).toFixed(0)}% by row count`);
    if(a.s&&b.s)bits.push(`${inr(a.s)} total amount, ${a.s>=b.s?'up':'down'} ${Math.abs((a.s-b.s)/b.s*100).toFixed(1)}% by amount`);
    if(bits.length)out.push(`Latest month ${a.k} vs ${b.k}: ${bits.join('; ')}.`);
    const pk=ms.reduce((x,y)=>y.c>x.c?y:x);out.push(`Busiest month is ${pk.k} with ${pk.c.toLocaleString('en-IN')} rows.`)}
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
  const [view,setView]=useState('auto'),[measure,setMeasure]=useState('count'),[from,setFrom]=useState(''),[to,setTo]=useState(''),[pick,setPick]=useState(null),[catView,setCatView]=useState({});
  const months=useMemo(()=>{if(!v?.months)return null;return v.months.filter(m=>(!from||m.k>=from)&&(!to||m.k<=to))},[v,from,to]);
  const ins=useMemo(()=>dashInsights(prof),[prof]);
  if(!v)return null;
  const allMonths=v.months||[];
  const hasTime=allMonths.length>=2,hasDays=v.days&&v.days.length>=3,showRange=allMonths.length>4;
  const canStack=v.stack&&v.stack.months.length>=2,canWater=months&&months.some(m=>m.s)&&months.length>=3;
  const timeView=view==='auto'?(hasTime?'area':hasDays?'days':'bar'):view;
  // Cross-filter: a picked category that the stack tracks re-filters the time chart.
  const filt=canStack&&pick&&v.stack.labels.includes(pick)?pick:null;
  const mvals=!hasTime?[]:filt?v.stack.months.filter(m=>(!from||m.k>=from)&&(!to||m.k<=to)).map(m=>m.vals[v.stack.labels.indexOf(pick)])
    :(measure==='sum'&&months.some(m=>m.s)?months.map(m=>m.s):months.map(m=>m.c));
  const money=!filt&&measure==='sum'&&months?.some(m=>m.s);
  const zoom=(a,b)=>{const src=filt?v.stack.months.filter(m=>(!from||m.k>=from)&&(!to||m.k<=to)):months;if(src&&src[a]&&src[b]){setFrom(src[a].k);setTo(src[b].k)}};
  const exportTxt=()=>{const t=[`Insights export - ${head||'spreadsheet'}`,`Rows: ${prof.rows.toLocaleString('en-IN')}, columns: ${prof.cols.length+prof.extra}${prof.span?`, period ${prof.span.min} to ${prof.span.max}`:''}.`,'',...ins.map((x,i)=>`${i+1}. ${x}`)].join('\n');
    const b=new Blob([t],{type:'text/plain'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='insights.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
  return(<div className="card dash" style={{marginBottom:14}}>
    <b>Dashboard</b> <span className="tag">auto-built from the columns</span>
    {pick&&<span className="pill" style={{marginLeft:8}}>filtered: {pick} <button type="button" onClick={()=>setPick(null)} aria-label="Clear the filter" style={{all:'unset',cursor:'pointer',marginLeft:4,fontWeight:700}}>×</button></span>}
    <div className="kpis" style={{marginTop:10}}>
      <div className="kpi"><b>{prof.rows.toLocaleString('en-IN')}</b><span>rows</span></div>
      <div className="kpi"><b>{prof.cols.length+prof.extra}</b><span>columns</span></div>
      {prof.span&&<div className="kpi"><b style={{fontSize:15}}>{prof.span.min} → {prof.span.max}</b><span>period</span>{v.months&&v.months.length>1&&<Spark vals={v.months.map(m=>m.c)}/>}</div>}
      {prof.dupRows>0&&<div className="kpi"><b>{prof.dupRows.toLocaleString('en-IN')}</b><span>duplicates</span></div>}
    </div>
    {hasTime&&<div style={{marginTop:12}}>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',marginBottom:6}}>
        <b style={{fontSize:13}}>Over time ({v.dateCol})</b>
        <select style={{width:"auto"}} value={view} onChange={e=>setView(e.target.value)} aria-label="Chart style">
          <option value="auto">Best view (auto)</option><option value="area">Area</option><option value="line">Line</option><option value="bar">Bars</option>{hasDays&&<option value="days">Daily</option>}{canStack&&<option value="stacked">Stacked by {v.stack.name}</option>}{canWater&&<option value="waterfall">Change per month</option>}
        </select>
        {months.some(m=>m.s)&&!filt?<select style={{width:"auto"}} value={measure} onChange={e=>setMeasure(e.target.value)} aria-label="Measure"><option value="count">Row count</option><option value="sum">Amount</option></select>:null}
        {showRange&&<><select style={{width:"auto"}} value={from} onChange={e=>setFrom(e.target.value)} aria-label="From month"><option value="">From</option>{allMonths.map(m=><option key={m.k} value={m.k}>{m.k}</option>)}</select>
        <select style={{width:"auto"}} value={to} onChange={e=>setTo(e.target.value)} aria-label="To month"><option value="">To</option>{allMonths.map(m=><option key={m.k} value={m.k}>{m.k}</option>)}</select>
        {(from||to)&&<button type="button" className="g" style={{margin:0,padding:'4px 10px',fontSize:12}} onClick={()=>{setFrom('');setTo('')}}>Reset range</button>}</>}
        {showRange&&<span className="note" style={{margin:0,border:0,padding:0}}>or drag across the chart to zoom</span>}
      </div>
      {months.length===0?<div className="note">No months in this range. Widen it or press Reset range.</div>
      :timeView==='days'&&hasDays?<TimeChart labels={v.days.map(d=>d.k.slice(5))} vals={v.days.map(d=>d.c)} view="bar"/>
        :timeView==='stacked'&&canStack?<StackedArea stack={v.stack}/>
        :timeView==='waterfall'&&canWater?<Waterfall months={months}/>
        :<TimeChart labels={filt?v.stack.months.filter(m=>(!from||m.k>=from)&&(!to||m.k<=to)).map(m=>m.k):months.map(m=>m.k)} vals={mvals} money={money} view={timeView==='bar'?'bar':'area'} onZoom={showRange?zoom:null}/>}
    </div>}
    {v.wdMo&&v.wdMo.length>=2&&<details style={{marginTop:10}}><summary>Weekday x month heatmap</summary><WdHeat wdMo={v.wdMo}/></details>}
    {!v.wdMo&&v.weekday&&v.weekday.some(x=>x>0)&&<details style={{marginTop:10}}><summary>By weekday</summary><TimeChart labels={['Sun','Mon','Tue','Wed','Thu','Fri','Sat']} vals={v.weekday} view="bar"/></details>}
    {v.cats?.length>0&&<div style={{marginTop:12}}><b style={{fontSize:13}}>Breakdown</b> <span className="note" style={{display:'inline',margin:0,border:0,padding:0}}>click a slice, bar or legend to filter the time chart</span>
      <div className="grid" style={{gridTemplateColumns:v.cats.length>1?'1fr 1fr':'1fr',marginTop:6}}>
        {v.cats.map((c,ci)=>{const cv=catView[c.name]||(ci===0?'pareto':'donut');
          return(<div key={c.name}><div className="note" style={{marginBottom:4}}>{c.name} · {c.distinct} labels
            <select style={{width:'auto',marginLeft:6,padding:'2px 6px',fontSize:11}} value={cv} onChange={e=>setCatView(o=>({...o,[c.name]:e.target.value}))} aria-label={`Chart style for ${c.name}`}>
              <option value="pareto">Pareto</option><option value="donut">Donut</option><option value="bars">Ranked bars</option></select></div>
            {cv==='donut'?<><Donut items={c.top} total={prof.rows} onPick={setPick} pick={pick}/><Legend names={c.top.map(t=>t.label)} onPick={setPick} pick={pick}/></>
              :cv==='pareto'?<Pareto items={c.top} total={prof.rows} onPick={setPick} pick={pick}/>
              :<CatBars items={c.top} onPick={setPick} pick={pick} total={prof.rows}/>}
            {pick&&c.top.some(t=>t.label===pick)&&<div className="note">“{pick}” appears in {(c.top.find(t=>t.label===pick).count/prof.rows*100).toFixed(1)}% of all rows.{filt?' The time chart above now shows only these rows.':''}</div>}</div>)})}
      </div></div>}
    {v.numCols?.length>0&&<div style={{marginTop:12}}><b style={{fontSize:13}}>Distribution</b>
      <div className="grid" style={{gridTemplateColumns:v.numCols.length>1?'1fr 1fr':'1fr',marginTop:6}}>
        {v.numCols.map(c=>(<div key={c.name}><div className="note" style={{marginBottom:4}}>{c.name} · typical {num(c.median)}, range {num(c.min)} to {num(c.max)}</div><BoxPlot c={c}/><Hist h={c.hist} name={c.name}/></div>))}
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
    {v.extremes?.length>0&&<details style={{marginTop:10}}><summary>Largest rows (not sent to AI)</summary>
      <table><tbody>{v.extremes.map((r,i)=>(<tr key={i}>{r.slice(0,6).map((c,j)=><td key={j} style={{fontSize:12}}>{c}</td>)}</tr>))}</tbody></table></details>}
    <div className="note" style={{marginTop:10}}>Every number above is computed in your browser while the file is read. Category labels and the largest rows are not sent to AI; the AI (when used) sees only column names and aggregate numbers.</div>
  </div>);
}
