'use client';
import {useState,useEffect,useRef} from 'react';
import {buildMsg,leadKey} from '../lib/sales';
export default function SalesRunner({queue,idx,st,tpl,channel,setChannel,tone,setTone,onAct,onClose,onJump}){
  const o=queue[idx],k=o&&leadKey(o),s=o&&(st[k]||{});
  const draft0=o?(s.draftEdit||buildMsg(o,tpl,channel,tone).text):'';
  const [draft,setDraft]=useState(draft0),[note,setNote]=useState(s.note||''),[copied,setCopied]=useState(false);
  const closeBtn=useRef(null);
  useEffect(()=>{setDraft(draft0);setNote(s.note||'');setCopied(false)},[k,channel,tone]);
  useEffect(()=>{closeBtn.current&&closeBtn.current.focus()},[]);
  useEffect(()=>{const f=e=>{if(e.key==='Escape')onClose()};document.addEventListener('keydown',f);return()=>document.removeEventListener('keydown',f)},[]);
  if(!o)return null;
  const act=t=>onAct(t,o,{note,draft});
  const copy=async()=>{try{await navigator.clipboard.writeText(draft)}catch{const t=document.createElement('textarea');t.value=draft;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove()}setCopied(true);act('sent')};
  return(<div className="pv-back" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
   <div className="pv hrd" role="dialog" aria-modal="true" aria-label="Follow-up batch runner">
    <div className="pv-h"><div><b style={{fontSize:17}}>Follow-up batch</b><div className="note" style={{margin:'2px 0 0',border:0,padding:0}}>{idx+1} of {queue.length} in this queue{queue.length>1&&<> · <button className="linkb" onClick={()=>onJump(idx-1)} disabled={idx<=0}>Prev</button> <button className="linkb" onClick={()=>onJump(idx+1)} disabled={idx>=queue.length-1}>Next</button></>}</div></div>
     <button ref={closeBtn} className="g" style={{margin:0}} onClick={onClose}>Close</button></div>
    <div className="pv-w">
     <div className="hrc" style={{marginTop:0}}>
      <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}><b style={{fontSize:16}}>{o.name}</b><span className={'pill '+(o.pri==='Nurture'?'g':o.pri==='Call today'?'':'w')}>{o.pri}</span><span className="pill g">score {o.score}</span>{s.status&&s.status!=='Pending'&&<span className="pill w">{s.status}</span>}</div>
      <div className="note" style={{border:0,padding:0,margin:'4px 0 0'}}>{[o.country,o.stage,o.days!=null&&'last touch '+o.days+'d ago',!isNaN(o.bud)&&o.bud!=null&&'budget '+o.bud,!isNaN(o.op)&&'opens '+o.op,s.attempts?`attempts ${s.attempts}`:''].filter(Boolean).join(' · ')}</div>
      <div className="hrtools" style={{margin:'10px 0 6px'}}>
        {Object.entries({wa:'WhatsApp / Short',email:'Email',call:'Call Script'}).map(([kk,l])=>(<button key={kk} type="button" className={'g tgl'+(channel===kk?' on':'')} aria-pressed={channel===kk} onClick={()=>setChannel(kk)}>{l}</button>))}
        <select aria-label="Tone" value={tone} onChange={e=>setTone(e.target.value)} style={{width:'auto',margin:0}}>
          <option value="urgent">Urgent nudges</option><option value="value">Value & deadline reminder</option><option value="friendly">Friendly check-in</option></select></div>
      <label htmlFor="rd">Draft ({channel==='email'?'email':channel==='call'?'call script':'WhatsApp message'}), edit before sending</label>
      <textarea id="rd" style={{minHeight:channel==='wa'?90:150,fontFamily:'inherit',fontSize:13}} value={draft} onChange={e=>setDraft(e.target.value)}/>
      <div className="hrtools" style={{marginTop:8}}>
        <button className="p" style={{margin:0}} aria-label="Copy the draft to your clipboard and mark this lead contacted. Nothing is sent." onClick={copy}>{copied?'Copied & marked contacted':'Copy & Mark Sent'}</button>
        <button className="g" style={{margin:0}} onClick={()=>act('contacted')}>Mark Contacted</button>
        <button className="g" style={{margin:0}} onClick={()=>act('booked')}>Booked / Positive</button>
        <button className="g" style={{margin:0}} onClick={()=>act('snooze')}>Snooze (+3 days)</button>
        <button className="g" style={{margin:0}} onClick={()=>act('skip')}>Skip</button></div>
      <label htmlFor="rn" style={{marginTop:10}}>Follow-up note (saved with this lead and the run)</label>
      <input id="rn" value={note} onChange={e=>setNote(e.target.value)} onBlur={()=>act('note')} placeholder="What happened, what they asked, what to say next..."/>
      <p className="note" style={{marginTop:10}}>Copy & Mark Sent copies the text to your clipboard, marks the lead contacted, sets the next follow-up date and moves to the next lead. It does not send anything: you paste the text yourself into WhatsApp, email or your dialer.</p>
     </div>
    </div>
   </div></div>);
}
