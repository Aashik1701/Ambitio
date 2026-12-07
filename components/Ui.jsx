'use client';
import {useState,useEffect} from 'react';
export function useAi(out0=null){
  const [busy,setBusy]=useState(false),[out,setOut]=useState(out0);
  async function run(task,input){
    setBusy(true);setOut(null);
    try{const r=await fetch('/api/ai',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({task,input})});
      const j=await r.json();setOut(j.text?{ok:true,text:j.text}:{ok:false,text:'The AI did not answer (no key set, a rate limit, or a network error). Try again in a minute. The rules output above is unaffected.'})}
    catch{setOut({ok:false,text:'AI call failed. Rules output above still stands.'})}
    setBusy(false)}
  return {busy,out,run,clear:()=>setOut(null)};
}
const still=()=>typeof window==='undefined'||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function useCount(v){const [x,setX]=useState(v);
  useEffect(()=>{if(typeof v!=='number'||!isFinite(v)||still()){setX(v);return}let raf,t0;const d=700,f=t=>{t0=t0||t;const k=Math.min(1,(t-t0)/d);setX(Math.round(v*(1-Math.pow(1-k,3))));if(k<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f);return()=>cancelAnimationFrame(raf)},[v]);return x}
export const Kpi=({v,l})=>{const x=useCount(v);return(<div className="kpi"><b aria-label={String(v)}>{x}</b><span>{l}</span></div>)};
// Renders **bold** from AI text without HTML injection.
export const rich=t=>String(t).split(/\*\*(.+?)\*\*/g).map((p,i)=>i%2?<b key={i}>{p}</b>:p);
// Words appear one after another so a result reads like it is being explained. Full text is always there for screen readers, and for people who prefer reduced motion.
export function Narrate({text}){
  const words=String(text).split(/(\s+)/),[n,setN]=useState(still()?words.length:0);
  useEffect(()=>{if(still()){setN(words.length);return}setN(0);const step=Math.max(1,Math.ceil(words.length/70));let i=0;const id=setInterval(()=>{i+=step;setN(i);if(i>=words.length)clearInterval(id)},22);return()=>clearInterval(id)},[text]);
  const shown=words.slice(0,n).join('');
  return(<><span className="sr-only">{rich(text)}</span><span aria-hidden="true">{rich(shown)}{n<words.length&&<span className="caret"/>}</span></>)}
export function readFiles(e,cb){[...e.target.files].forEach(f=>{const r=new FileReader();r.onload=()=>cb(r.result,f.name);r.readAsText(f)})}
export const AiBox=({ai})=>ai.out?(<div className="ai" style={ai.out.ok?{}:{background:'var(--warnbg)',borderColor:'var(--warnline)'}}>{ai.out.ok?<Narrate text={ai.out.text}/>:ai.out.text}</div>):null;
import {saveRun} from '../lib/history';
export function SaveBtn({tab,build,disabled,done,onSaved}){
  const [toast,setToast]=useState('');
  useEffect(()=>{if(!toast)return;const id=setTimeout(()=>setToast(''),6000);return()=>clearTimeout(id)},[toast]);
  const save=async()=>{const r=await saveRun({tab,...build()});
    setToast((r.mode==='supabase'?'Saved to your account. Find it on Overview > Saved runs.':'Saved to this browser. Find it on Overview > Saved runs.')+(r.inputs?' Your inputs are saved too, so you can reopen it from there.':r.big?' Inputs were too large to store, only the summary was saved.':''));
    onSaved&&onSaved()};
  return(<><button className="g" disabled={disabled||done} onClick={save}>{done?'Already saved':'Save this run'}</button>
    {toast&&<div className="note" role="status" style={{position:'fixed',right:16,bottom:16,maxWidth:320,zIndex:60,background:'var(--card)',margin:0}}>{toast}</div>}</>);
}
export const AiNote=({what,auto})=>(<div className="note" style={{background:'var(--warnbg)',borderColor:'var(--warnline)'}}><b>{auto?'Automatic AI step:':'Before you click:'}</b> {auto?'when you upload a sheet, this sends':'this sends'} {what} to Groq (free tier), or to Google Gemini if Groq is busy. Groq says it does not keep inputs by default. Google may use free-tier inputs to improve its products. AI can add details that are not true, so read the result before using it. Do not include confidential or personal data. Uploaded files and table rows are never sent to AI. Everything else on this page runs in your browser.</div>);

export function ThemeToggle({floating}){
  const [m,setM]=useState('auto');
  useEffect(()=>{setM(localStorage.getItem('ops-theme')||'auto')},[]);
  const next={auto:'light',light:'dark',dark:'auto'};
  function go(){const n=next[m];setM(n);if(n==='auto'){localStorage.removeItem('ops-theme');document.documentElement.removeAttribute('data-theme')}else{localStorage.setItem('ops-theme',n);document.documentElement.setAttribute('data-theme',n)}}
  const label={auto:'Theme: dark (default)',light:'Theme: light',dark:'Theme: dark'}[m];
  return(<button className="themebtn" style={floating?{position:'fixed',top:12,right:12,margin:0,background:'var(--card)',zIndex:10}:undefined} onClick={go} aria-label={label+'. Tap to change.'}>{label}</button>);
}
// Sortable column header: a real button, so keyboard and screen readers work. Click again to reverse, third click restores the ranked order.
export function useSort(){const [s,setS]=useState(null);
  const th=(key,label)=>{const on=s&&s.k===key;return(<th aria-sort={on?(s.d>0?'ascending':'descending'):'none'}><button type="button" className="sortb" onClick={()=>setS(p=>!p||p.k!==key?{k:key,d:1}:p.d===1?{k:key,d:-1}:null)}>{label}{on?(s.d>0?' ▲':' ▼'):''}</button></th>)};
  const apply=(rows,get)=>{if(!s)return rows;const g=get[s.k];return [...rows].sort((a,b)=>{const x=g(a),y=g(b);return (typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),undefined,{numeric:true,sensitivity:'base'}))*s.d})};
  return{th,apply}}
