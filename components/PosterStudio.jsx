'use client';
import {useRef,useEffect,useState} from 'react';
import {RATIOS,PTHEMES,TEMPLATES,drawPoster,downloadPng} from '../lib/poster';
import {posterFrom} from '../lib/marketing';
export default function PosterStudio({rows,brief,poster,setPoster,posters}){
  const ref=useRef(null),[copied,setCopied]=useState(false);
  useEffect(()=>{if(ref.current)drawPoster(ref.current,poster)},[poster]);
  const set=(k,v)=>{setCopied(false);setPoster({...poster,[k]:v})};
  const load=day=>{const idea=rows.find(r=>r.day===+day);if(!idea)return;setPoster({...poster,...posterFrom(idea,brief),day:idea.day})};
  const reset=()=>{const idea=rows.find(r=>r.day===poster.day);setPoster({...poster,...posterFrom(idea,brief)})};
  const caption=()=>{const t=[poster.headline,'',...String(poster.subtext||'').split('\n').filter(Boolean),'',poster.cta+(poster.brand?' - '+poster.brand:'')].join('\n');
    try{navigator.clipboard.writeText(t)}catch{const x=document.createElement('textarea');x.value=t;document.body.appendChild(x);x.select();document.execCommand('copy');x.remove()}
    setCopied(true);setTimeout(()=>setCopied(false),1500)};
  const savedCount=Object.keys(posters||{}).length;
  return(<div className="pstudio">
    <div className="ps-ctl">
      <label>Load from idea</label>
      <select aria-label="Load from idea" value={poster.day||''} onChange={e=>load(e.target.value)}>
        <option value="">Pick one of the 30 ideas...</option>
        {rows.map(r=><option key={r.day} value={r.day}>Day {r.day} · {r.pillar} · {r.idea.slice(0,44)}</option>)}
      </select>
      <label>Aspect ratio</label>
      <select aria-label="Aspect ratio" value={poster.ratio} onChange={e=>set('ratio',e.target.value)}>
        {Object.entries(RATIOS).map(([k,[w,h]])=><option key={k} value={k}>{k} ({w}x{h})</option>)}
      </select>
      <label>Template</label>
      <select aria-label="Poster template" value={poster.template} onChange={e=>set('template',e.target.value)}>
        {TEMPLATES.map(t=><option key={t}>{t}</option>)}
      </select>
      <label>Theme preset</label>
      <select aria-label="Theme preset" value={poster.theme} onChange={e=>set('theme',e.target.value)}>
        {Object.keys(PTHEMES).map(t=><option key={t}>{t}</option>)}
      </select>
      <label>Eyebrow / badge</label><input aria-label="Eyebrow or badge" value={poster.eyebrow} onChange={e=>set('eyebrow',e.target.value)}/>
      <label>Main headline</label><textarea aria-label="Main headline" style={{minHeight:54}} value={poster.headline} onChange={e=>set('headline',e.target.value)}/>
      <label>Supporting subtext / bullets (one per line)</label><textarea aria-label="Supporting subtext or bullets" style={{minHeight:70}} value={poster.subtext} onChange={e=>set('subtext',e.target.value)}/>
      <label>CTA button text</label><input aria-label="CTA button text" value={poster.cta} onChange={e=>set('cta',e.target.value)}/>
      <label>Brand name</label><input aria-label="Brand name" value={poster.brand} onChange={e=>set('brand',e.target.value)}/>
      <div className="hrtools" style={{margin:'10px 0 0'}}>
        <button className="g" style={{margin:0}} onClick={reset}>Reset Layout</button>
      </div>
      {savedCount>0&&<p className="note" style={{border:0,padding:0}}>{savedCount} idea{savedCount===1?'':'s'} customised in this session and included in Save this run.</p>}
    </div>
    <div className="ps-view">
      <canvas ref={ref} className="ps-canvas" aria-label="Poster preview"/>
      <div className="hrtools" style={{margin:'10px 0 0'}}>
        <button className="p" style={{margin:0}} onClick={()=>downloadPng(ref.current,`poster-${(poster.ratio||'4:5 Portrait').split(' ')[0].replace(':','x')}-day${poster.day||'x'}.png`)}>Download PNG</button>
        <button className="g" style={{margin:0}} onClick={caption}>{copied?'Caption copied':'Copy Caption'}</button>
      </div>
      <p className="note" style={{border:0,padding:0}}>Rendered on a real canvas at full export resolution ({(RATIOS[poster.ratio]||[]).join(' x ')} px). The PNG downloads from your browser; nothing is uploaded.</p>
    </div>
  </div>);
}
