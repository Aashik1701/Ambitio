'use client';
import {useRef,useEffect,useLayoutEffect,useState} from 'react';
import {RATIOS,PTHEMES,TEMPLATES,FONTS,VARIANTS,LAYER_KEYS,drawPoster,downloadPng} from '../lib/poster';
import {posterFrom} from '../lib/marketing';
const FIELD={badge:'eyebrow',headline:'headline',body:'subtext',cta:'cta',brand:'brand'};
const HIT_ORDER=['cta','badge','brand','headline','body'];
export default function PosterStudio({rows,brief,poster,setPoster,posters}){
  const ref=useRef(null),wrapRef=useRef(null);
  const [tab,setTab]=useState('design'),[zoom,setZoom]=useState('fit');
  const [boxes,setBoxes]=useState({}),[disp,setDisp]=useState({w:0,h:0});
  const [sel,setSel]=useState(null),[edit,setEdit]=useState(null),[copied,setCopied]=useState(false);
  const dragRef=useRef(null),histRef=useRef({past:[],future:[],lastPush:0});
  useEffect(()=>{if(ref.current){const bb=drawPoster(ref.current,poster)||{};setBoxes(bb);try{window.__psboxes=bb}catch{}}},[poster]);
  useLayoutEffect(()=>{const m=()=>{if(ref.current){const r=ref.current.getBoundingClientRect();setDisp({w:r.width,h:r.height})}};m();
    window.addEventListener('resize',m);return()=>window.removeEventListener('resize',m)},[poster,zoom,boxes]);
  const pushHist=(force)=>{const h=histRef.current,now=Date.now();if(!force&&now-h.lastPush<700)return;h.lastPush=now;h.past.push(JSON.stringify(poster));if(h.past.length>60)h.past.shift();h.future=[]};
  const apply=np=>{pushHist();setSel(null);setEdit(null);setPoster(np)};
  const set=(k,v)=>apply({...poster,[k]:v});
  const undo=()=>{const h=histRef.current;if(!h.past.length)return;h.future.push(JSON.stringify(poster));setPoster(JSON.parse(h.past.pop()))};
  const redo=()=>{const h=histRef.current;if(!h.future.length)return;h.past.push(JSON.stringify(poster));setPoster(JSON.parse(h.future.pop()))};
  const load=day=>{const idea=rows.find(r=>r.day===+day);if(!idea)return;apply({...poster,...posterFrom(idea,brief),offsets:{},day:idea.day})};
  const reset=()=>{const idea=rows.find(r=>r.day===poster.day);apply({...poster,...(idea?posterFrom(idea,brief):{}),offsets:{},scale:1,density:1,layers:{},customAccent:null,customBg:null})};
  const caption=()=>{const t=[poster.headline,'',...String(poster.subtext||'').split('\n').filter(Boolean),'',poster.cta+(poster.brand?' - '+poster.brand:'')].join('\n');
    try{navigator.clipboard.writeText(t)}catch{const x=document.createElement('textarea');x.value=t;document.body.appendChild(x);x.select();document.execCommand('copy');x.remove()}
    setCopied(true);setTimeout(()=>setCopied(false),1500)};
  const [W,H]=RATIOS[poster.ratio]||RATIOS['4:5 Feed'];
  const k=disp.w&&W?disp.w/W:1;
  const toCanvas=e=>{const r=ref.current.getBoundingClientRect();return{x:(e.clientX-r.left)*(ref.current.width/r.width),y:(e.clientY-r.top)*(ref.current.height/r.height)}};
  const hit=pt=>{for(const key of HIT_ORDER){const b=boxes[key];if(b&&pt.x>=b.x-8&&pt.x<=b.x+b.w+8&&pt.y>=b.y-8&&pt.y<=b.y+b.h+8)return key}return null};
  const down=e=>{if(!ref.current)return;const pt=toCanvas(e);const key=hit(pt);setSel(key);setEdit(null);
    if(key){pushHist(true);dragRef.current={key,sx:pt.x,sy:pt.y,ox:(poster.offsets?.[key]?.x)||0,oy:(poster.offsets?.[key]?.y)||0};try{ref.current.setPointerCapture&&ref.current.setPointerCapture(e.pointerId)}catch{}}};
  const move=e=>{const d=dragRef.current;if(!d)return;const pt=toCanvas(e);
    setPoster({...poster,offsets:{...(poster.offsets||{}),[d.key]:{x:Math.round(d.ox+pt.x-d.sx),y:Math.round(d.oy+pt.y-d.sy)}}})};
  const up=()=>{dragRef.current=null};
  const dbl=e=>{const key=hit(toCanvas(e));if(key&&FIELD[key]){setSel(key);setEdit(key)}};
  const nudge=e=>{if(!sel||edit)return;const step=e.shiftKey?10:2;let dx=0,dy=0;
    if(e.key==='ArrowLeft')dx=-step;else if(e.key==='ArrowRight')dx=step;else if(e.key==='ArrowUp')dy=-step;else if(e.key==='ArrowDown')dy=step;else return;
    e.preventDefault();pushHist();
    setPoster({...poster,offsets:{...(poster.offsets||{}),[sel]:{x:((poster.offsets?.[sel]?.x)||0)+dx,y:((poster.offsets?.[sel]?.y)||0)+dy}}})};
  const commitEdit=v=>{if(edit){setPoster({...poster,[FIELD[edit]]:v});setEdit(null)}};
  const layer=k=>(poster.layers?.[k])!==false;
  const savedCount=Object.keys(posters||{}).length;
  const zStyle=zoom==='fit'?{maxWidth:'100%',maxHeight:'calc(100vh - 260px)',width:'auto',height:'auto'}:{width:W*(+zoom/100),height:'auto',maxWidth:'none'};
  const selBox=sel&&boxes[sel]?{left:boxes[sel].x*k-4,top:boxes[sel].y*k-4,width:boxes[sel].w*k+8,height:boxes[sel].h*k+8}:null;
  return(<div className="ps2">
    <div>
      <div className="ps-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab==='design'} className={'g tgl'+(tab==='design'?' on':'')} onClick={()=>setTab('design')}>Design & Content</button>
        <button type="button" role="tab" aria-selected={tab==='style'} className={'g tgl'+(tab==='style'?' on':'')} onClick={()=>setTab('style')}>Style & Layers</button>
      </div>
      {tab==='design'&&<div className="ps-ctl">
        <label>Load from idea</label>
        <select aria-label="Load from idea" value={poster.day||''} onChange={e=>load(e.target.value)}>
          <option value="">Pick one of the 30 ideas...</option>
          {rows.map(r=><option key={r.day} value={r.day}>Day {r.day} · {r.pillar} · {r.idea.slice(0,44)}</option>)}
        </select>
        <label>Aspect ratio</label>
        <select aria-label="Aspect ratio" value={poster.ratio} onChange={e=>set('ratio',e.target.value)}>
          {Object.entries(RATIOS).map(([k2,[w2,h2]])=><option key={k2} value={k2}>{k2} ({w2}x{h2})</option>)}
        </select>
        <label>Poster layout</label>
        <select aria-label="Poster layout" value={poster.template} onChange={e=>set('template',e.target.value)}>
          {TEMPLATES.map(t=><option key={t}>{t}</option>)}
        </select>
        <label>Badge</label><input aria-label="Badge" value={poster.eyebrow} onChange={e=>set('eyebrow',e.target.value)}/>
        <label>Headline</label><textarea aria-label="Main headline" style={{minHeight:54}} value={poster.headline} onChange={e=>set('headline',e.target.value)}/>
        <label>Subtext / bullets (one per line)</label><textarea aria-label="Supporting subtext or bullets" style={{minHeight:70}} value={poster.subtext} onChange={e=>set('subtext',e.target.value)}/>
        <label>CTA pill</label><input aria-label="CTA button text" value={poster.cta} onChange={e=>set('cta',e.target.value)}/>
        <label>Brand handle</label><input aria-label="Brand handle" value={poster.brand} onChange={e=>set('brand',e.target.value)}/>
      </div>}
      {tab==='style'&&<div className="ps-ctl">
        <label>Color theme</label>
        <select aria-label="Color theme" value={poster.theme} onChange={e=>set('theme',e.target.value)}>
          {Object.keys(PTHEMES).map(t=><option key={t}>{t}</option>)}
        </select>
        <div className="ps-colorrow">
          <label style={{margin:0}}>Accent <input type="color" aria-label="Custom accent color" value={poster.customAccent||(PTHEMES[poster.theme]||PTHEMES['Midnight Amber']).accent} onChange={e=>set('customAccent',e.target.value)}/></label>
          <label style={{margin:0}}>Background <input type="color" aria-label="Custom background color" value={poster.customBg||(PTHEMES[poster.theme]||PTHEMES['Midnight Amber']).bg} onChange={e=>set('customBg',e.target.value)}/></label>
          {(poster.customAccent||poster.customBg)&&<button className="linkb" onClick={()=>apply({...poster,customAccent:null,customBg:null})}>Clear custom</button>}
        </div>
        <label>Font style</label>
        <select aria-label="Font style" value={poster.font||'Modern Sans'} onChange={e=>set('font',e.target.value)}>
          {Object.keys(FONTS).map(f=><option key={f}>{f}</option>)}
        </select>
        <label>Headline scale ({Math.round((poster.scale||1)*100)}%)</label>
        <input type="range" aria-label="Headline scale" min="0.7" max="1.4" step="0.05" value={poster.scale||1} onChange={e=>set('scale',+e.target.value)}/>
        <label>Padding / density ({Math.round((poster.density||1)*100)}%)</label>
        <input type="range" aria-label="Padding density" min="0.75" max="1.4" step="0.05" value={poster.density||1} onChange={e=>set('density',+e.target.value)}/>
        <label>Layers</label>
        {LAYER_KEYS.map(([k2,label])=>(<label key={k2} className="ps-check"><input type="checkbox" checked={layer(k2)} onChange={e=>apply({...poster,layers:{...(poster.layers||{}),[k2]:e.target.checked}})}/> {label}</label>))}
      </div>}
      {savedCount>0&&<p className="note" style={{border:0,padding:0,marginTop:8}}>{savedCount} idea{savedCount===1?'':'s'} customised in this session and included in Save this run.</p>}
    </div>
    <div>
      <div className="hrtools" style={{marginBottom:8}}>
        <span className="sub" style={{fontWeight:600}}>Quick variants:</span>
        {Object.entries(VARIANTS).map(([name,v])=>(<button key={name} type="button" className="g tgl" onClick={()=>apply({...poster,...v})}>{name}</button>))}
        <span style={{flex:1}}/>
        <span className="sub" style={{fontWeight:600}}>Zoom:</span>
        {['fit','50','75','100'].map(z=>(<button key={z} type="button" className={'g tgl'+(zoom===z?' on':'')} aria-pressed={zoom===z} onClick={()=>setZoom(z)}>{z==='fit'?'Fit':z+'%'}</button>))}
      </div>
      <div className="hrtools" style={{marginBottom:8}}>
        <button className="g" style={{margin:0}} onClick={undo} disabled={!histRef.current.past.length}>Undo</button>
        <button className="g" style={{margin:0}} onClick={redo} disabled={!histRef.current.future.length}>Redo</button>
        <button className="g" style={{margin:0}} onClick={reset}>Reset to Idea Default</button>
        <span style={{flex:1}}/>
        <button className="p" style={{margin:0}} onClick={()=>downloadPng(ref.current,`poster-${(poster.ratio||'4:5 Feed').split(' ')[0].replace(':','x')}-day${poster.day||'x'}.png`)}>Download PNG</button>
        <button className="g" style={{margin:0}} onClick={caption}>{copied?'Caption copied':'Copy Caption'}</button>
      </div>
      <div className="ps-stage" tabIndex={0} onKeyDown={nudge} aria-label="Poster canvas stage. Click an element to select it, drag to move, arrow keys to nudge, double-click to edit text.">
        <div className="ps-canvaswrap" ref={wrapRef}>
          <canvas ref={ref} className="ps-canvas" style={zStyle} onPointerDown={down} onPointerMove={move} onPointerUp={up} onDoubleClick={dbl} aria-label="Poster preview"/>
          {selBox&&!edit&&<div className="ps-sel" style={selBox} aria-hidden="true"/>}
          {edit&&boxes[edit]&&<textarea className="ps-edit" autoFocus value={poster[FIELD[edit]]||''}
            style={{left:boxes[edit].x*k-4,top:boxes[edit].y*k-4,width:Math.max(120,boxes[edit].w*k+8),height:Math.max(edit==='headline'||edit==='body'?boxes[edit].h*k+8:34,boxes[edit].h*k+8)}}
            onChange={e=>setPoster({...poster,[FIELD[edit]]:e.target.value})}
            onBlur={e=>commitEdit(e.target.value)}
            onKeyDown={e=>{if(e.key==='Escape')setEdit(null);e.stopPropagation()}}/>}
        </div>
        <div className="ps-hint">{sel?`${sel} selected - drag to move, arrow keys nudge (Shift = bigger steps), double-click to edit text`:'Click any badge, headline, text block or button on the poster to select it'}</div>
      </div>
      <p className="note" style={{border:0,padding:0}}>Rendered on a real canvas at full export resolution ({W} x {H} px). The selection outline never appears in the PNG, which downloads from your browser; nothing is uploaded.</p>
    </div>
  </div>);
}
