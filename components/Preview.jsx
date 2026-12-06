'use client';
import {useEffect,useRef,useState} from 'react';
// Resume preview. PDFs are drawn to canvases with pdf.js, docx/txt/pasted resumes show their extracted text.
// Everything stays in this browser tab. Nothing is uploaded, and nothing is kept after the panel closes.
export default function Preview({row,file,onClose}){
  const box=useRef(null),[msg,setMsg]=useState(''),closeBtn=useRef(null);
  const isPdf=file&&file.kind==='pdf';
  useEffect(()=>{
    const k=e=>{if(e.key==='Escape')onClose()};
    document.addEventListener('keydown',k);const prev=document.activeElement;closeBtn.current&&closeBtn.current.focus();
    const bodyOv=document.body.style.overflow;document.body.style.overflow='hidden';
    return()=>{document.removeEventListener('keydown',k);document.body.style.overflow=bodyOv;prev&&prev.focus&&prev.focus()}},[]);
  useEffect(()=>{
    if(!isPdf)return;let dead=false,doc=null;const tasks=[];
    (async()=>{try{
      setMsg('Opening PDF...');
      const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
      doc=await pdfjs.getDocument({data:new Uint8Array(await file.file.arrayBuffer())}).promise;
      const n=Math.min(doc.numPages,8),w=Math.max(260,Math.min((box.current?.clientWidth||600)-4,900)),dpr=Math.min(window.devicePixelRatio||1,2);
      for(let i=1;i<=n&&!dead;i++){
        const pg=await doc.getPage(i),v0=pg.getViewport({scale:1}),sc=w/v0.width,v=pg.getViewport({scale:sc*dpr});
        const c=document.createElement('canvas');c.width=v.width;c.height=v.height;c.style.width=Math.floor(v.width/dpr)+'px';c.style.height=Math.floor(v.height/dpr)+'px';c.setAttribute('role','img');c.setAttribute('aria-label','Page '+i+' of '+doc.numPages);
        if(dead)return;box.current.appendChild(c);
        const t=pg.render({canvasContext:c.getContext('2d'),viewport:v});tasks.push(t);await t.promise;setMsg('')}
      if(!dead)setMsg(doc.numPages>8?'Showing the first 8 of '+doc.numPages+' pages (the screening also reads 8).':'')
    }catch(x){if(!dead)setMsg('Could not draw this PDF here. Showing the text the screening read instead.');if(!dead)setFallback(true)}})();
    return()=>{dead=true;tasks.forEach(t=>{try{t.cancel()}catch(e){}});try{doc&&doc.destroy()}catch(e){}if(box.current)box.current.innerHTML=''}},[]);
  const [fallback,setFallback]=useState(false);
  const showText=!isPdf||fallback;
  return(<div className="pv-back" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div className="pv" role="dialog" aria-modal="true" aria-label={'Resume preview: '+row.name}>
      <div className="pv-h"><div><b>{row.name}</b><div className="note" style={{margin:'2px 0 0',border:0,padding:0}}>Score <b>{row.s}</b> · {row.dec}{file?' · '+file.name:' · pasted text'}</div></div>
        <button ref={closeBtn} className="g" style={{margin:0}} onClick={onClose}>Close</button></div>
      <div className="pv-w">{row.flag&&<div className="note" style={{color:'var(--warn)',marginTop:0}}><b>{row.flag}</b></div>}
        {msg&&<div className="note" style={{marginTop:0}}>{msg}</div>}
        <div ref={box} className="pv-pages"/>
        {showText&&(row.text&&row.text.trim()?<pre className="pv-t">{row.text}</pre>:<div className="note">No readable text in this resume (a scanned image?), so there is nothing to show as text.</div>)}
      </div>
      <div className="note" style={{margin:'8px 0 0'}}>Shown in your browser only. Nothing is uploaded. Closing this clears it from memory.</div>
    </div></div>);
}
