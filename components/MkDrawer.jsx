'use client';
import {useState,useEffect,useRef} from 'react';
import {hooksFor,draftFor,STATUSES} from '../lib/marketing';
export default function MkDrawer({idea,brief,voice,platform,status,note,draft,onStatus,onNote,onDraft,onPoster,onClose}){
  const hooks=hooksFor(idea,brief,voice);
  const [hk,setHk]=useState(0),[copied,setCopied]=useState(''),[txt,setTxt]=useState(draft||draftFor(idea,brief,hooks[0])),[nt,setNt]=useState(note||'');
  const closeRef=useRef(null);
  useEffect(()=>{closeRef.current&&closeRef.current.focus()},[]);
  useEffect(()=>{const f=e=>{if(e.key==='Escape')onClose()};document.addEventListener('keydown',f);return()=>document.removeEventListener('keydown',f)},[]);
  useEffect(()=>{setTxt(draftFor(idea,brief,hooks[hk]))},[hk]);
  const copy=(what,label)=>{try{navigator.clipboard.writeText(what)}catch{const x=document.createElement('textarea');x.value=what;document.body.appendChild(x);x.select();document.execCommand('copy');x.remove()}setCopied(label);setTimeout(()=>setCopied(''),1400)};
  return(<div className="pv-back" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
   <div className="pv hrd" role="dialog" aria-modal="true" aria-label={'Draft post for day '+idea.day}>
    <div className="pv-h"><div><b style={{fontSize:17}}>Day {idea.day} · {idea.pillar}</b><div className="note" style={{margin:'2px 0 0',border:0,padding:0}}>{idea.format} · {platform} · Week {idea.week}</div></div>
     <button ref={closeRef} className="g" style={{margin:0}} onClick={onClose}>Close</button></div>
    <div className="pv-w">
     <div className="hrc" style={{marginTop:0}}>
      <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}><b style={{fontSize:15}}>{idea.idea}</b></div>
      <div className="hrtools" style={{margin:'10px 0 6px'}}>
        {STATUSES.map(s=>(<button key={s} type="button" className={'g tgl'+(status===s?' on':'')} aria-pressed={status===s} onClick={()=>onStatus(s)}>{s}</button>))}</div>
      <h4>Hooks (pick one)</h4>
      {hooks.map((h,i)=>(<div key={i} className="mkhook">
        <label style={{display:'flex',gap:8,alignItems:'flex-start',cursor:'pointer'}}>
          <input type="radio" name="mkhook" checked={hk===i} onChange={()=>setHk(i)} style={{marginTop:3}}/>
          <span>{h}</span></label>
        <button className="linkb" style={{fontSize:12}} onClick={()=>copy(h,'h'+i)}>{copied==='h'+i?'Copied':'Copy hook'}</button></div>))}
      <label htmlFor="mkd" style={{marginTop:10}}>Ready-to-paste {platform} copy (edit before posting)</label>
      <textarea id="mkd" style={{minHeight:150,fontFamily:'inherit',fontSize:13}} value={txt} onChange={e=>{setTxt(e.target.value);onDraft(e.target.value)}}/>
      <div className="hrtools" style={{marginTop:8}}>
        <button className="p" style={{margin:0}} onClick={()=>copy(txt,'d')}>{copied==='d'?'Copied':'Copy draft'}</button>
        <button className="g" style={{margin:0}} onClick={()=>copy(idea.cta,'c')}>{copied==='c'?'Copied':'Copy CTA'}</button>
        <button className="g" style={{margin:0}} onClick={onPoster}>Create Poster</button></div>
      <label htmlFor="mkn" style={{marginTop:10}}>Note for this day (saved with the run)</label>
      <input id="mkn" value={nt} onChange={e=>setNt(e.target.value)} onBlur={()=>onNote(nt)} placeholder="Angle, asset link, who posts it..."/>
      <p className="note" style={{marginTop:10}}>Hooks and copy are rules-based from your brief. Copying puts text on your clipboard; nothing is posted anywhere.</p>
     </div>
    </div>
   </div></div>);
}
