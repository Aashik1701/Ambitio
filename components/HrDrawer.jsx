'use client';
import {useEffect,useRef,useMemo} from 'react';
import {canon} from '../lib/hrparse';
import {DLAB} from '../lib/hr';
const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const tc=k=>k.replace(/\b[a-z]/g,x=>x.toUpperCase()).replace('Sql','SQL').replace('Llm','LLM').replace('Crm','CRM').replace('Api','API');
function Hl({text,row}){
  const parts=useMemo(()=>{const demo=new Set(row.demo.flatMap(k=>canon(k).al)),lst=new Set(row.listed.flatMap(k=>canon(k).al).filter(a=>!demo.has(a)));
    const al=[...new Set([...demo,...lst])].sort((a,b)=>b.length-a.length);
    const metric='(?:[\\u20b9$]\\s?\\d[\\d,.]*\\s?(?:k|m|lakh|crore)?)|(?:\\b\\d[\\d,.]*\\s?(?:%|x\\b|k\\+?\\b|ms\\b|users?|customers?|leads?|hours?|hrs?|days?|requests?|records?|candidates?|students?|lakh|crore)\\b)';
    const re=new RegExp('(?<![a-z0-9+#])('+(al.length?al.map(esc).join('|')+'|':'')+metric+')(?=s?(?:es)?(?![a-z0-9+#]))','gi');
    const out=[];let last=0;for(const m of text.matchAll(re)){if(m.index>last)out.push(text.slice(last,m.index));const w=m[0].toLowerCase(),cls=demo.has(w)?'hl-d':lst.has(w)?'hl-l':'hl-m';out.push(<mark key={m.index} className={cls}>{m[0]}</mark>);last=m.index+m[0].length}
    out.push(text.slice(last));return out},[text,row]);
  return <pre className="pv-t hl">{parts}</pre>;
}
export const Bar=({l,v,max,hint})=>(<div className="sbar"><span>{l}</span><div className="bg" aria-hidden><div className="bar" style={{width:Math.min(100,v/max*100)+'%'}}/></div><b>{v}<small>/{max}</small></b><small className="hint">{hint}</small></div>);
export default function HrDrawer({row,idx,total,ov,setOv,onPrev,onNext,onClose,hasFile,onOriginal,DEC}){
  const closeBtn=useRef(null),f=row.facts,eff=ov.dec||row.dec;
  useEffect(()=>{const k=e=>{if(e.key==='Escape')onClose();else if(!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){if(e.key==='ArrowLeft')onPrev();if(e.key==='ArrowRight')onNext()}};document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k)});
  useEffect(()=>{const prev=document.activeElement;closeBtn.current&&closeBtn.current.focus();const ov0=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=ov0;prev&&prev.focus&&prev.focus()}},[]);
  return(<div className="pv-back" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
   <div className="pv hrd" role="dialog" aria-modal="true" aria-label={'Candidate: '+row.disp}>
    <div className="pv-h"><div><b style={{fontSize:17}}>{row.disp}</b><div className="note" style={{margin:'2px 0 0',border:0,padding:0}}>Score <b>{row.s}</b> · <span className={'pill '+(eff==='Shortlist'?'':eff==='Human review'?'w':'g')}>{DLAB(eff)}</span>{ov.dec&&<> (overridden, system said {DLAB(row.dec)})</>} · {idx>=0?`${idx+1} of ${total} in this list`:'not in the current filter'}</div></div>
     <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}><button className="g" style={{margin:0}} onClick={onPrev} disabled={idx<=0} aria-label="Previous candidate">Prev</button><button className="g" style={{margin:0}} onClick={onNext} disabled={idx<0||idx>=total-1} aria-label="Next candidate">Next</button><button ref={closeBtn} className="g" style={{margin:0}} onClick={onClose}>Close</button></div></div>
    <div className="pv-w">
     {(row.reasons.length>0)&&<div className="note" style={{color:'var(--warn)',marginTop:0,borderColor:'var(--warnline)'}}><b>Why a human should look:</b> {row.reasons.join(' ')}</div>}
     <div className="hrgrid">
      <section className="hrc"><h4>Extracted facts</h4><p className="note fx">Read from the resume text only. Nothing is guessed.</p>
        <dl className="kv"><dt>Name</dt><dd>{f.name||'-'}{f.nameFrom&&<small> ({f.nameFrom})</small>}</dd>
        <dt>Email</dt><dd>{f.email||<i>not found</i>}</dd><dt>Phone</dt><dd>{f.phone||<i>not found</i>}</dd><dt>Location</dt><dd>{f.location||<i>not found</i>}</dd>
        <dt>Links</dt><dd>{f.links.length?f.links.map((l,i)=><span key={i}>{i>0&&', '}{l.kind}: {l.url}</span>):<i>none found</i>}</dd>
        <dt>Experience</dt><dd>{f.exp} <small>({f.expNote})</small></dd>
        <dt>Education</dt><dd>{f.edu||<i>not found</i>}{f.institution&&!f.edu.includes(f.institution)?<> <small>({f.institution})</small></>:''}{f.gradYear&&<small> · graduation {f.gradYear}</small>}</dd>
        <dt>Key numbers</dt><dd>{f.metrics.length?f.metrics.map((m,i)=><div key={i}><b>{m.metric}</b> <small>in "{m.quote}"</small></div>):<i>no numbers or results found</i>}</dd></dl>
        {row.pages>0&&<p className="note fx">{row.pages} page{row.pages>1?'s':''} read{row.ocr?' with OCR (may contain mistakes)':''}.</p>}</section>
      <section className="hrc"><h4>Fit and evidence</h4>
        {row.noJd?<p className="note fx">No job description was given, so this is ranked on evidence only.</p>:<>
        <Bar l="Must-have match" v={row.parts.must} max={60} hint={`${row.m.length} of ${row.must} must-haves found`}/>
        <Bar l="Practical evidence" v={row.parts.evid} max={25} hint="projects, work, numbers, shipped"/>
        <Bar l="Nice-to-have" v={row.parts.bonus} max={15} hint={row.niceAll?`${row.n.length} of ${row.niceAll}`:'none listed'}/></>}
        <div className="chips"><b>Shown in work or projects:</b> {row.demo.length?row.demo.map(k=><span key={k} className="chip ok">{tc(k)}</span>):<i>none</i>}</div>
        <div className="chips"><b>Only listed or marked basic:</b> {row.listed.length?row.listed.map(k=><span key={k} className="chip wk">{tc(k)}</span>):<i>none</i>}</div>
        <div className="chips"><b>Missing must-haves:</b> {row.mi.length?row.mi.map(k=><span key={k} className="chip no">{tc(k)}</span>):<i>none</i>}</div>
        {row.n.length>0&&<div className="chips"><b>Nice-to-have found:</b> {row.n.map(k=><span key={k} className="chip ok">{tc(k)}</span>)}</div>}
        <h5>Why it fits, in their words</h5>{row.why.length?<ul className="qs">{row.why.map((w,i)=><li key={i}><b>{w.head}</b><q>{w.quote}</q></li>)}</ul>:<p className="note fx">No skill from the role is shown in a project or job in this resume.</p>}
        <h5>Evidence found</h5>{f.evidence.length?<ul className="qs">{f.evidence.slice(0,5).map((e,i)=><li key={i}><b>{e.kind}{e.deployed?' · shipped':''}{e.metric?' · '+e.metric:''}</b><q>{e.quote}</q></li>)}</ul>:<p className="note fx">No project, internship or work description found.</p>}
        <h5>Gaps</h5>{row.gaps.length?<ul>{row.gaps.map((g,i)=><li key={i}>{g}</li>)}</ul>:<p className="note fx">No gaps against the must-haves.</p>}
        {row.risks.length>0&&<><h5>Flags and risks</h5><div>{row.risks.map((x,i)=><span key={i} className="pill w" style={{marginRight:6}}>{x}</span>)}</div></>}</section>
     </div>
     <section className="hrc" style={{marginTop:12}}><h4>Recruiter controls</h4>
       <label htmlFor="ovd">Decision</label><select id="ovd" value={ov.dec||''} onChange={e=>setOv({...ov,dec:e.target.value||undefined})}><option value="">Keep system suggestion ({DLAB(row.dec)})</option>{DEC.filter(d=>d!==row.dec).map(d=><option key={d} value={d}>Override to {DLAB(d)}</option>)}</select>
       <label htmlFor="ovn">Recruiter notes (kept in this tab and in a saved run, never sent to AI)</label><textarea id="ovn" style={{minHeight:70,fontFamily:'inherit',fontSize:13}} value={ov.note||''} onChange={e=>setOv({...ov,note:e.target.value})} placeholder="Why you agree or disagree, next step, who to ask..."/>
       <div>{hasFile&&<button className="g" onClick={onOriginal}>View original file</button>}<span className="note" style={{border:0,padding:0}}>Arrow keys move between candidates.</span></div></section>
     <section className="hrc" style={{marginTop:12}}><h4>Full resume text</h4><p className="note fx"><mark className="hl-d">shown in work</mark> <mark className="hl-l">only listed</mark> <mark className="hl-m">numbers</mark></p>
       {row.text.trim()?<Hl text={row.text} row={row}/>:<div className="note">No readable text in this resume (a scanned image?).</div>}</section>
    </div>
    <div className="note" style={{margin:'8px 0 0'}}>Shown in your browser only. Nothing is uploaded and no AI is used here.</div>
   </div></div>);
}
