'use client';
import {useState,useEffect,useMemo} from 'react';
import {takeOpen} from '../lib/history';
import {GOALS,PLATFORMS,EXAMPLE_BRIEF,generateIdeas,briefOk,VOICES,FORMATS,STATUSES,draftFor,hooksFor,posterFrom} from '../lib/marketing';
import {RATIOS,PTHEMES,TEMPLATES,normalizePoster} from '../lib/poster';
import {downloadCsv} from '../lib/util';
import {SaveBtn,useAi,AiBox,AiNote,Kpi} from './Ui';
import PosterStudio from './PosterStudio';
import MkDrawer from './MkDrawer';
const F=[['biz','Business or product name *','e.g. Acme Accounting'],['audience','Who are you talking to? *','e.g. small business owners in Pune'],['outcome','What do customers get? *','e.g. clean books and no tax surprises'],['objection','Biggest objection you hear','e.g. I already have an accountant'],['offer','Your offer or next step','e.g. a free 20-minute books review']];
const PILLARS=['Proof','Education','Objection/Money','Community','Conversion'];
export default function Marketing(){
  const [b,setB]=useState({biz:'',audience:'',outcome:'',objection:'',offer:''}),[g,setG]=useState(GOALS[0]),[p,setP]=useState(PLATFORMS[0]);
  const [voice,setVoice]=useState(VOICES[0]),[format,setFormat]=useState(FORMATS[0]);
  const [rows,setRows]=useState([]),[err,setErr]=useState(''),[view,setView]=useState('plan');
  const [q,setQ]=useState(''),[pill,setPill]=useState('All'),[sf,setSf]=useState('All');
  const [st,setSt]=useState({}),[notes,setNotes]=useState({}),[draftEdits,setDraftEdits]=useState({});
  const [poster,setPosterRaw]=useState({day:null,ratio:'4:5 Feed',template:TEMPLATES[0],theme:'Midnight Amber',...posterFrom(null,{biz:'Your Brand'})});
  const [posters,setPosters]=useState({});
  const [drawer,setDrawer]=useState(null);
  const ai=useAi();
  useEffect(()=>{const o=takeOpen('marketing');if(o){setB(o.b);setG(o.g);setP(o.p);if(o.voice)setVoice(o.voice);if(o.format)setFormat(o.format);if(o.st)setSt(o.st);if(o.notes)setNotes(o.notes);if(o.draftEdits)setDraftEdits(o.draftEdits);if(o.poster)setPosterRaw(normalizePoster(o.poster));if(o.posters){const m={};for(const[k,v]of Object.entries(o.posters))m[k]=normalizePoster(v);setPosters(m)}setRows(generateIdeas(o.b,o.g))}},[]);
  const go=(bb=b)=>{ai.clear();if(!briefOk(bb)){setErr('Fill in the three starred fields first.');setRows([]);return}setErr('');const rs=generateIdeas(bb,g);setRows(rs);const de={},ns={};rs.filter(r=>r.day<=3).forEach(r=>{de[r.day]=draftFor(r,bb,hooksFor(r,bb,voice)[0]);ns[r.day]='Drafted'});setSt(ns);setNotes({});setDraftEdits(de);setPosters({})};
  const setPoster=np=>{setPosterRaw(np);if(np.day)setPosters(prev=>({...prev,[np.day]:np}))};
  const statusOf=d=>st[d]||'Idea';
  const cycle=d=>{const i=STATUSES.indexOf(statusOf(d));setSt({...st,[d]:STATUSES[(i+1)%STATUSES.length]})};
  const toPoster=idea=>{setPoster({...poster,...posterFrom(idea,b),day:idea.day});if(statusOf(idea.day)==='Idea')setSt({...st,[idea.day]:'Poster Ready'});setDrawer(null);setView('studio')};
  const shown=useMemo(()=>{const qq=q.trim().toLowerCase();return rows.filter(r=>{
    if(pill!=='All'&&r.pillar!==pill)return false;
    if(sf!=='All'&&statusOf(r.day)!==sf)return false;
    if(qq&&!(r.idea+' '+r.format+' '+r.pillar).toLowerCase().includes(qq))return false;
    return true})},[rows,q,pill,sf,st]);
  const weeks=useMemo(()=>{const m={};shown.forEach(r=>{(m[r.week]=m[r.week]||[]).push(r)});return Object.keys(m).sort()},[shown]);
  const cnt=s=>rows.filter(r=>statusOf(r.day)===s).length;
  const csv=()=>downloadCsv('campaign-30-day.csv',[['day','week','pillar','status','format','title_hook','draft_copy','poster_headline','poster_cta','notes'],
    ...shown.map(r=>{const dr=draftEdits[r.day];return[r.day,r.week,r.pillar,statusOf(r.day),r.format,dr?hooksFor(r,b,voice)[0]:'',dr||'',posters[r.day]?.headline||'',posters[r.day]?.cta||'',notes[r.day]||'']})]);
  const brief=`Business: ${b.biz}\nAudience: ${b.audience}\nCustomer outcome: ${b.outcome}\nObjection: ${b.objection}\nOffer: ${b.offer}\nPlatform: ${p}\nGoal: ${g}\nVoice: ${voice}\nFormat: ${format}`;
  return(<><h2>Marketing: 30-day campaign & poster studio</h2>
  <p className="lead">Brief once, get a 30-day plan with drafts and hooks, then design real posters and export them as PNG. Nothing is posted anywhere.</p>
  <div className="hrtools">
    <button type="button" className={'g tgl'+(view==='plan'?' on':'')} aria-pressed={view==='plan'} onClick={()=>setView('plan')}>30-Day Content & Drafts</button>
    <button type="button" className={'g tgl'+(view==='studio'?' on':'')} aria-pressed={view==='studio'} onClick={()=>setView('studio')}>Poster & Design Studio</button>
    <span style={{flex:1}}/>
    {view==='plan'&&<input type="search" aria-label="Search ideas" placeholder="Search ideas, formats, pillars" value={q} onChange={e=>setQ(e.target.value)}/>}
    {view==='plan'&&rows.length>0&&<button className="g" style={{margin:0}} onClick={csv}>Export CSV ({shown.length})</button>}
    {view==='studio'&&<button className="g" style={{margin:0}} onClick={()=>setView('plan')}>Edit brief & plan</button>}
    {rows.length>0&&<SaveBtn tab="marketing" build={()=>({payload:{b,g,p,voice,format,st,notes,draftEdits,poster,posters},title:`30-day plan: ${b.biz||'brand'} on ${p}`,summary:`${cnt('Drafted')} drafted, ${cnt('Poster Ready')} poster ready, ${cnt('Published')} published, ${Object.keys(posters).length} posters customised`.slice(0,400)})}/>}
  </div>
  {view==='plan'&&<div className="grid"><div className="card">
    {F.map(([k,l,ph])=>(<div key={k}><label>{l}</label><input value={b[k]} placeholder={ph} onChange={e=>setB({...b,[k]:e.target.value})}/></div>))}
    <label>Goal this month</label><select aria-label="Goal this month" value={g} onChange={e=>setG(e.target.value)}>{GOALS.map(x=><option key={x}>{x}</option>)}</select>
    <label>Platform</label><select aria-label="Platform" value={p} onChange={e=>setP(e.target.value)}>{PLATFORMS.map(x=><option key={x}>{x}</option>)}</select>
    <label>Brand voice / tone (optional)</label><select aria-label="Brand voice or tone" value={voice} onChange={e=>setVoice(e.target.value)}>{VOICES.map(x=><option key={x}>{x}</option>)}</select>
    <label>Primary visual format (optional)</label><select aria-label="Primary visual format" value={format} onChange={e=>setFormat(e.target.value)}>{FORMATS.map(x=><option key={x}>{x}</option>)}</select>
    <button className="p" onClick={()=>go()}>Generate 30-Day Plan</button>
    <button className="g" onClick={()=>{setB(EXAMPLE_BRIEF);go(EXAMPLE_BRIEF)}}>Fill with an example</button>
    <button className="g" disabled={!rows.length||ai.busy} onClick={()=>ai.run('marketing',brief+'\nIdeas:\n'+rows.map((r,i)=>`${i+1}. ${r.idea}`).join('\n'))}>{ai.busy?'Working...':'Sharpen with AI'}</button>
    <AiNote what="the brief text and the 30 idea titles"/>
    {err&&<div className="note" style={{borderColor:'var(--warn)',color:'var(--warn)'}}>{err}</div>}
    <p className="note">Everything is generated in your browser from the brief (rules, not AI, unless you press Sharpen). Saving a run stores it in this browser as a guest, or in your account when signed in - delete it any time in Profile.</p></div>
  <div>
    {rows.length>0&&<>
      <div className="kpis">
        <span className="kpib static"><Kpi v={rows.length} l="days planned"/></span>
        {STATUSES.map(s=>{const lab=s==='Drafted'?`of ${rows.length} drafted - open a day to draft`:s==='Poster Ready'?`of ${rows.length} posters ready`:s.toLowerCase();return(<button key={s} type="button" className={'kpib'+(sf===s?' on':'')} aria-pressed={sf===s} onClick={()=>setSf(f=>f===s?'All':s)} aria-label={`${lab}: ${cnt(s)}. Click to filter the list.`}><Kpi v={cnt(s)} l={lab}/></button>)})}
      </div>
      <div className="hrtools">{['All',...PILLARS].map(k=>(<button key={k} type="button" className={'g tgl'+(pill===k?' on':'')} aria-pressed={pill===k} onClick={()=>setPill(k)}>{k}</button>))}</div>
      <div className="card scroll"><AiBox ai={ai}/>
        {weeks.map(wk=>(<div key={wk}><div className="mkweek">Week {wk} <span>· {weeks.length>0?shown.filter(r=>r.week===+wk).length:0} posts</span></div>
          {shown.filter(r=>r.week===+wk).map(r=>{const s=statusOf(r.day);return(<div className="mkcard" key={r.day}>
            <div className="mkcard-top"><b>Day {r.day}</b><span className="pill">{r.pillar}</span>
              <button type="button" className={'pill asbtn '+(s==='Published'?'g':s==='Idea'?'':'w')} aria-label={'Status for day '+r.day+': '+s+'. Click to change.'} onClick={()=>cycle(r.day)}>{s}</button>
              <span className="sub">{r.format}</span></div>
            <div className="mkcard-idea">{r.idea}</div>
            {draftEdits[r.day]&&<div className="sub" style={{marginTop:2}}><b>Hook:</b> {hooksFor(r,b,voice)[0]}</div>}
            {notes[r.day]&&<div className="sub" style={{marginTop:2}}><b>Note:</b> {notes[r.day]}</div>}
            <div className="hrtools" style={{margin:'6px 0 0'}}>
              <button className="g" style={{margin:0,padding:'4px 10px'}} aria-label={'Draft post and hooks for day '+r.day} onClick={()=>setDrawer(r.day)}>Draft & Hooks</button>
              <button className="g" style={{margin:0,padding:'4px 10px'}} aria-label={'Create poster for day '+r.day} onClick={()=>toPoster(r)}>Create Poster</button>
            </div></div>)})}
          </div>))}
        {!shown.length&&<span style={{color:'var(--mute)'}}>No ideas match this filter.</span>}
      </div>
      <p className="note">Edit example wording before posting. The plan reuses your brief's text directly.</p></>}
      {!rows.length&&<div className="card scroll"><span style={{color:'var(--mute)'}}>Fill the brief on the left and press Generate 30-Day Plan, or use the example.</span></div>}
  </div></div>}
  {view==='studio'&&<>
    <div className="card scroll"><PosterStudio rows={rows} brief={b} poster={poster} setPoster={setPoster} posters={posters}/></div>
    <p className="note">Poster designs live in this browser (or your account when signed in) with the run - nothing is uploaded or posted. The PNG downloads straight from the canvas.</p>
  </>}
  {drawer&&rows.find(r=>r.day===drawer)&&<MkDrawer idea={rows.find(r=>r.day===drawer)} brief={b} voice={voice} platform={p}
    status={statusOf(drawer)} note={notes[drawer]} draft={draftEdits[drawer]}
    onStatus={s=>setSt({...st,[drawer]:s})} onNote={t=>setNotes({...notes,[drawer]:t})} onDraft={t=>setDraftEdits({...draftEdits,[drawer]:t})}
    onPoster={()=>toPoster(rows.find(r=>r.day===drawer))} onClose={()=>setDrawer(null)}/>}
  </>);
}
