'use client';
import {useEffect,useRef,useState} from 'react';
// Shows the real uploaded file in its own format, entirely in this browser tab. Nothing is uploaded.
// PDF: the browser's own PDF viewer in a frame (pdf.js page drawing where the browser has no PDF viewer, e.g. most phones).
// Word .docx: rendered with its fonts, headings, lists and tables (docx-preview). Text: shown as plain text.
// Object URLs and rendered pages are released when the panel closes.
export default function Preview({row,file,onClose}){
  const box=useRef(null),closeBtn=useRef(null);
  const [msg,setMsg]=useState(''),[url,setUrl]=useState(''),[fallback,setFallback]=useState(''),[plain,setPlain]=useState(null),[how,setHow]=useState('');
  useEffect(()=>{
    const k=e=>{if(e.key==='Escape')onClose()};document.addEventListener('keydown',k);
    const prev=document.activeElement;closeBtn.current&&closeBtn.current.focus();
    const ov=document.body.style.overflow;document.body.style.overflow='hidden';
    return()=>{document.removeEventListener('keydown',k);document.body.style.overflow=ov;prev&&prev.focus&&prev.focus()}},[]);
  useEffect(()=>{
    let dead=false,doc=null,u='';const tasks=[],cleanup=[];const el=box.current;
    (async()=>{try{
      if(!file){return}
      if(file.kind==='pdf'){
        const native=typeof navigator!=='undefined'&&navigator.pdfViewerEnabled&&!/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
        if(native){u=URL.createObjectURL(file.file);setUrl(u);setHow('pdf-native');return}
        setHow('pdf-pages');setMsg('Opening PDF...');
        const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
        doc=await pdfjs.getDocument({data:new Uint8Array(await file.file.arrayBuffer())}).promise;
        const n=Math.min(doc.numPages,30),w=Math.max(260,Math.min((el?.clientWidth||600)-4,900)),dpr=Math.min(window.devicePixelRatio||1,2);
        for(let i=1;i<=n&&!dead;i++){
          const pg=await doc.getPage(i),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:w/v0.width*dpr});
          const c=document.createElement('canvas');c.width=v.width;c.height=v.height;c.style.width=Math.floor(v.width/dpr)+'px';c.style.height=Math.floor(v.height/dpr)+'px';c.setAttribute('role','img');c.setAttribute('aria-label','Page '+i+' of '+doc.numPages);
          if(dead)return;el.appendChild(c);const t=pg.render({canvasContext:c.getContext('2d'),viewport:v});tasks.push(t);await t.promise;setMsg('')}
        if(!dead)setMsg(doc.numPages>30?'Showing the first 30 of '+doc.numPages+' pages.':'');return}
      if(file.kind==='docx'){
        setHow('docx');setMsg('Opening document...');
        const {renderAsync}=await import('docx-preview');
        await renderAsync(await file.file.arrayBuffer(),el,undefined,{className:'docx',inWrapper:true,breakPages:true,ignoreLastRenderedPageBreak:true,experimental:false});
        if(!dead){setMsg('');const wr=el.querySelector('.docx-wrapper'),sec=el.querySelector('section.docx');
          if(wr&&sec){const fit=()=>{wr.style.zoom='';const sw=sec.offsetWidth,cw=el.clientWidth-8;if(sw>cw&&cw>0)wr.style.zoom=String(cw/sw)};fit();window.addEventListener('resize',fit);cleanup.push(()=>window.removeEventListener('resize',fit))}}return}
      setHow('text');setPlain(await file.file.text());
    }catch(x){if(!dead){setMsg('');setFallback(file&&file.kind==='pdf'?'This PDF could not be drawn here':'This file could not be rendered here');if(el)el.innerHTML=''}}})();
    return()=>{dead=true;tasks.forEach(t=>{try{t.cancel()}catch(e){}});try{doc&&doc.destroy()}catch(e){}if(u)URL.revokeObjectURL(u);cleanup.forEach(f=>f());if(el)el.innerHTML=''}},[]);
  const noFile=!file;
  const showText=noFile||fallback;
  return(<div className="pv-back" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div className="pv" role="dialog" aria-modal="true" aria-label={'Resume preview: '+row.name}>
      <div className="pv-h"><div><b>{row.name}</b><div className="note" style={{margin:'2px 0 0',border:0,padding:0}}>Score <b>{row.s}</b> · {row.dec}{file?' · '+file.name:' · pasted text'}</div></div>
        <div style={{display:'flex',gap:8,alignItems:'center'}}>{url&&<a href={url} target="_blank" rel="noopener" style={{fontSize:12}}>Open in new tab</a>}<button ref={closeBtn} className="g" style={{margin:0}} onClick={onClose}>Close</button></div></div>
      <div className="pv-w">{row.flag&&<div className="note" style={{color:'var(--warn)',marginTop:0}}><b>{row.flag}</b></div>}
        {msg&&<div className="note" style={{marginTop:0}}>{msg}</div>}
        {noFile&&<div className="note" style={{marginTop:0}}>This resume was pasted or reopened from a saved run, so the original file is not available. Showing its text.</div>}
        {fallback&&<div className="note" style={{marginTop:0,color:'var(--warn)'}}>{fallback}, so this is the text the screening read instead.</div>}
        {how==='pdf-native'&&url&&<iframe className="pv-frame" src={url} title={'PDF: '+file.name}/>}
        <div ref={box} className={how==='docx'?'pv-docx':'pv-pages'}/>
        {how==='text'&&plain!==null&&(plain.trim()?<pre className="pv-t">{plain}</pre>:<div className="note">This file is empty.</div>)}
        {showText&&(row.text&&row.text.trim()?<pre className="pv-t">{row.text}</pre>:<div className="note">No readable text in this resume (a scanned image?), so there is nothing to show as text.</div>)}
      </div>
      <div className="note" style={{margin:'8px 0 0'}}>Shown in your browser only. Nothing is uploaded. Closing this releases the file from memory.</div>
    </div></div>);
}
