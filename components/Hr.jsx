'use client';
import {useState,useEffect,useRef,useMemo} from 'react';
import {takeOpen} from '../lib/history';
import {pdfRead} from '../lib/pdf';
import {docxText} from '../lib/docx';
import {readText} from '../lib/xlsx';
import {downloadCsv} from '../lib/util';
import {SAMPLE_JD,SAMPLE_RESUMES,screen,DLAB} from '../lib/hr';
import {SaveBtn,Kpi,useSort} from './Ui';
import Preview from './Preview';
import HrDrawer,{Bar} from './HrDrawer';
const DEC=['Shortlist','Maybe','Human review','Reject for this role'];
export default function Hr(){
  const [jd,setJd]=useState(''),[rs,setRs]=useState(''),[res,setRes]=useState([]),[st,setSt]=useState('');
  const add=(t,n)=>setRs(p=>(p?p+'\n---\n':'')+n+'\n'+t.replace(/\n-{3,}(?=\n|$)/g,'\n'));
  const [go,setGo]=useState(0),[pv,setPv]=useState(null),[orig,setOrig]=useState(null),sort=useSort(),files=useRef(new Map());
  const [flt,setFlt]=useState('all'),[best,setBest]=useState(false),[q,setQ]=useState(''),[ov,setOv]=useState({}),[ocrSt,setOcrSt]=useState(''),[busy,setBusy]=useState(false),[sel,setSel]=useState(()=>new Set());
  const blocks=useMemo(()=>rs.split(/\n-{3,}\n/).map(b=>b.trim()).filter(Boolean),[rs]);
  useEffect(()=>{setSel(s=>{const n=new Set([...s].filter(i=>i<blocks.length));return n.size===s.size?s:n})},[blocks.length]);
  const delBlocks=idxs=>{const gone=blocks.filter((_,i)=>idxs.includes(i)),keep=blocks.filter((_,i)=>!idxs.includes(i));
    gone.forEach(b=>{const n=b.split('\n')[0].trim();files.current.delete(n);setOv(o=>{if(!o[n])return o;const c={...o};delete c[n];return c})});
    const nrs=keep.join('\n---\n');setRs(nrs);setSel(new Set());setPv(null);setOcrSt('');
    if(nrs.trim())run(jd,nrs);else setRes([]);
    setSt(`Deleted ${gone.length} resume${gone.length>1?'s':''}.`)};
  const meta=()=>Object.fromEntries([...files.current].map(([k,v])=>[k,v.meta||{}]));
  const run=(j,r)=>{const x=screen(j,r,meta());setRes(x);return x};
  const upload=async e=>{const fs=[...e.target.files];e.target.value='';let ok=0,low=0;const bad=[],warn=[];setBusy(true);setSt('Reading '+fs.length+' file(s)...');
    for(const f of fs){let n=f.name.replace(/\.(txt|md|pdf|docx)$/i,'').replace(/[_]+/g,' ').trim();if(n.length>60)n=n.slice(0,57)+'...';const base=n;let k=2;while(files.current.has(n))n=base+' ('+k++ +')';try{
      let t,meta={},kind='text';
      if(/\.pdf$/i.test(f.name)){kind='pdf';if(f.size>15*1048576)warn.push(f.name+' is large ('+Math.round(f.size/1048576)+' MB), reading every page may take a while');
        const r=await pdfRead(f,p=>setSt(`Reading ${f.name}: page ${p.page} of ${p.pages}...`));t=r.text;
        const lowAll=r.pageCount>0&&r.lowPages.length>=Math.ceil(r.pageCount*0.5);meta={pages:r.pageCount,lowText:lowAll||r.chars<40,lowPages:r.lowPages,chars:r.chars};
        if(r.pageCount>25)warn.push(f.name+' has '+r.pageCount+' pages, which is long for a resume');
        else if(r.lowPages.length&&!meta.lowText)warn.push(f.name+': page'+(r.lowPages.length>1?'s ':' ')+r.lowPages.join(', ')+' had almost no text')}
      else if(/\.docx$/i.test(f.name)){kind='docx';const r=await docxText(f);t=(r.headerFooter&&!r.text.includes(r.headerFooter.split('\n')[0])?r.headerFooter+'\n':'')+r.text;meta={chars:t.length,lowText:t.replace(/\s/g,'').length<40}}
      else if(/\.(txt|md)$/i.test(f.name)){t=await readText(f);meta={chars:t.length,lowText:t.replace(/\s/g,'').length<40}}
      else throw new Error(/\.doc$/i.test(f.name)?'old .doc, save as .docx or PDF':'unsupported type');
      if(meta.lowText)low++;else ok++;files.current.set(n,{file:f,name:f.name,kind,meta});add(t,n)}catch(x){bad.push(f.name+' ('+(x.message||'could not open')+')')}}
    setBusy(false);
    setSt(`Read ${ok} file(s).`+(low?` ${low} look scanned or have almost no text. They are added and flagged for a human, and you can run OCR on them below.`:'')+(warn.length?' Note: '+warn.join('; ')+'.':'')+(bad.length?` Could not open: ${bad.join('; ')}.`:'')+(ok+low&&jd.trim()?' Screening them now.':' Add the job description if you have not, then press Screen.'));
    if(ok+low&&jd.trim())setGo(g=>g+1)};
  useEffect(()=>{if(go&&rs.trim())run(jd,rs)},[go]);
  useEffect(()=>{const o=takeOpen('hr');if(o){setJd(o.jd);setRs(o.rs);if(o.ov)setOv(o.ov);setRes(screen(o.jd,o.rs))}},[]);
  const scanned=res.filter(r=>r.lowText&&files.current.get(r.name)?.kind==='pdf'&&!files.current.get(r.name)?.meta.ocr);
  const doOcr=async()=>{setBusy(true);const {ocrPdf}=await import('../lib/ocr');let nrs=rs,done=0,fail=[];
    for(const r of scanned){const e=files.current.get(r.name);try{setOcrSt(`OCR on ${e.name}: loading the reader (first time only)...`);
      const o=await ocrPdf(e.file,p=>setOcrSt(`OCR on ${e.name}: page ${p.page} of ${p.pages}...`));
      const blocks=nrs.split(/\n-{3,}\n/);const i=blocks.findIndex(b=>b.split('\n')[0]===r.name);
      if(i>=0&&o.text.replace(/\s/g,'').length>=40){blocks[i]=r.name+'\n'+o.text.replace(/\n-{3,}(?=\n|$)/g,'\n');nrs=blocks.join('\n---\n');e.meta={...e.meta,ocr:true,lowText:false,ocrPages:o.pages};done++}
      else{e.meta={...e.meta,ocr:true};fail.push(e.name+' (OCR found no readable text)')}
    }catch(x){fail.push(e.name+' ('+(x.message||'OCR failed')+')')}}
    setRs(nrs);setBusy(false);setOcrSt(`OCR finished for ${done} file(s). OCR text can contain mistakes: those resumes keep a 'Read with OCR' flag, and one that scores as a shortlist is sent to a human to verify first.`+(fail.length?' Could not read: '+fail.join('; ')+'.':''));
    const x=screen(jd,nrs,meta());setRes(x)};
  const eff=r=>(ov[r.name]&&ov[r.name].dec)||r.dec;
  const c=k=>res.filter(x=>eff(x)===k).length;
  const shown=useMemo(()=>{const qq=q.trim().toLowerCase();return res.filter(r=>{const d=eff(r);
      if(best&&d!=='Shortlist')return false;
      if(flt==='Shortlist'&&d!=='Shortlist')return false;if(flt==='Human review'&&d!=='Human review')return false;if(flt==='Maybe'&&d!=='Maybe')return false;if(flt==='Reject'&&d!=='Reject for this role')return false;
      if(qq&&!(r.disp+' '+r.name+' '+r.m.join(' ')+' '+r.n.join(' ')+' '+r.text).toLowerCase().includes(qq))return false;return true})},[res,flt,best,q,ov]);
  const rows=sort.apply(shown,{n:r=>r.disp,s:r=>r.s,d:r=>eff(r)});
  const csv=()=>downloadCsv('screening.csv',[['# Shortlist: '+c('Shortlist')+' \u00b7 Flagged for recruiter review (not rejected): '+c('Human review')+' \u00b7 Maybe: '+c('Maybe')+' \u00b7 Reject for this role: '+c('Reject for this role')],['rank','Candidate Name','Fit Score','Decision','Override Status','Matched Skills','Missing Skills','Key Facts and Evidence','Gaps and Flags','Recruiter Notes'],...res.map((r,i)=>{const f=r.facts,o=ov[r.name]||{};
    return[i+1,r.disp,r.s,DLAB(r.dec),o.dec?`Overridden to ${DLAB(o.dec)}`:'None',r.m.join('; '),r.mi.join('; '),[f.exp&&'Experience: '+f.exp,f.edu&&'Education: '+f.edu,f.email&&'Email: '+f.email,f.phone&&'Phone: '+f.phone,f.links.length&&'Links: '+f.links.map(l=>l.url).join(' '),...r.why.map(w=>w.head+': "'+w.quote+'"')].filter(Boolean).join(' | '),[...r.gaps,...r.reasons,...r.risks.filter(x=>!r.reasons.some(y=>y.startsWith(x.slice(0,10))))].join('; '),o.note||'']})]);
  const top=res.filter(r=>!r.noJd&&!r.lowText).slice(0,3);
  const pi=pv?rows.findIndex(r=>r.name===pv):-1,cur=pv?(res.find(r=>r.name===pv)||null):null;
  const step=d=>{const j=pi+d;if(j>=0&&j<rows.length)setPv(rows[j].name)};
  const kb=(k,l,v,on)=>(<button type="button" className={'kpib'+(flt===k?' on':'')} aria-pressed={flt===k} onClick={()=>setFlt(f=>f===k?'all':k)} aria-label={`${l}: ${v}. Click to filter the list.`}><Kpi v={v} l={l}/></button>);
  return(<><h2>HR: resume screening</h2>
  <p className="lead">Reads real resumes (PDF, Word, text or pasted), pulls out the facts that are actually written in them, scores fit against the job description, and sends unclear cases to a human instead of guessing.</p>
  <div className="grid"><div className="card">
    <label>Job description (optional but gives a better score)</label><textarea style={{minHeight:130}} value={jd} placeholder={"Paste the job description. Add a line like: Must have: Python, SQL"} onChange={e=>setJd(e.target.value)}/>
    <label>Resumes (separate with a line of ---)</label><textarea style={{minHeight:130}} value={rs} placeholder={"Paste resumes here, one after another, separated by a line of ---. Or use Upload below."} onChange={e=>setRs(e.target.value)}/>
    <button className="p" onClick={()=>{if(!rs.trim()){setSt("Paste or upload at least one resume first.");return}setSt(jd.trim()?"":"No job description, so resumes are ranked on evidence only (projects, experience, range of skills). Add a job description to score fit.");run(jd,rs)}}>Screen</button>
    <button className="g" onClick={()=>{if((jd||rs).trim()&&!confirm('Replace what you typed with the sample?'))return;files.current.clear();setOv({});setJd(SAMPLE_JD);setRs(SAMPLE_RESUMES);setSt('');run(SAMPLE_JD,SAMPLE_RESUMES)}}>Try with 12 sample resumes</button>
    <button className="g" disabled={!jd&&!rs&&!res.length} onClick={()=>{setJd('');setRs('');setRes([]);setSt('');setOv({});setFlt('all');setBest(false);setQ('');setOcrSt('');files.current.clear();setPv(null)}}>Clear</button>
    {res.length>0&&<button className="g" onClick={csv}>Export CSV</button>}
    <SaveBtn tab="hr" disabled={!res.length} build={()=>({payload:{jd,rs,ov},title:`Screened ${res.length} resumes`,summary:`${c('Shortlist')} shortlist, ${c('Human review')} flagged for recruiter review, ${c('Maybe')} maybe, ${c('Reject for this role')} reject`})}/>
    <label style={{marginTop:14}}>Upload resumes (PDF, Word .docx, .txt or .md, several at once)</label><input type="file" accept=".txt,.md,.pdf,.docx" multiple onChange={upload} disabled={busy}/>{st&&<div className="note" role="status">{st}</div>}
    {scanned.length>0&&<div className="note" role="status" style={{borderColor:'var(--warnline)'}}><b>{scanned.length} scanned or low-text PDF{scanned.length>1?'s':''}:</b> {scanned.map(r=>r.name).join(', ')}. They are not scored as zero-skill, they are flagged for recruiter review. <button className="g" style={{margin:'6px 0 0'}} disabled={busy} onClick={doOcr}>Run OCR in my browser (first 6 pages each)</button><div style={{marginTop:4}}>The first run downloads the OCR reader and English language file (a few MB). The resume pages are not uploaded anywhere.</div></div>}
    {ocrSt&&<div className="note" role="status">{ocrSt}</div>}
    <p className="note">Sample resumes are fictional and optional. Reading, OCR and scoring happen in your browser only: resume files and text are not uploaded and no AI is used. Every PDF page is read (text PDFs read in column order; scanned pages are flagged). Scoring is rules-based: it matches skills and their synonyms against the job description and checks whether each skill is shown in a project or role or only listed. If you save this run, the screening is stored in this browser as a guest, or in your account when signed in - you can delete it any time in Profile.</p>
  {blocks.length>0&&<div className="hrmgr"><div className="hrmgr-h">
    <label className="chk"><input type="checkbox" aria-label="Select all resumes" checked={sel.size===blocks.length} onChange={e=>setSel(e.target.checked?new Set(blocks.map((_,i)=>i)):new Set())}/> All</label>
    <span className="note" style={{border:0,padding:0,margin:0,flex:1}}>{blocks.length} resume{blocks.length>1?'s':''} loaded{sel.size?`, ${sel.size} selected`:''}</span>
    <button className="g" style={{margin:0}} disabled={!sel.size||busy} onClick={()=>delBlocks([...sel].sort((a,b)=>a-b))}>Delete selected</button></div>
  <ul className="hrlist">{blocks.map((b,i)=>{const nm=b.split('\n')[0].trim(),f=files.current.get(nm);
    return <li key={i}><label className="chk" style={{flex:1,minWidth:0}}><input type="checkbox" aria-label={'Select resume '+nm} checked={sel.has(i)} onChange={e=>{const s=new Set(sel);e.target.checked?s.add(i):s.delete(i);setSel(s)}}/><span className="nm">{nm}</span>{f&&<span className="pill g">{f.kind}</span>}</label>
    <button className="g" style={{margin:0,padding:'2px 10px'}} aria-label={'Delete resume '+nm} disabled={busy} onClick={()=>delBlocks([i])}>Delete</button></li>})}</ul></div>}</div>
  <div>{res.length>0&&<><div className="kpis"><span className="kpib static"><Kpi v={res.length} l="screened"/></span>{kb('Shortlist','best fit / shortlist',c('Shortlist'))}{kb('Human review','flagged for recruiter review (not rejected)',c('Human review'))}{kb('Maybe','maybe',c('Maybe'))}{kb('Reject','reject for this role',c('Reject for this role'))}</div>
    <div className="note" style={{margin:'0 0 10px'}}>Each resume counts once: a flagged resume counts under Flagged for recruiter review even when its score band says Maybe or Reject. The row still shows its score.</div>
    <div className="note" style={{margin:'6px 0 10px'}}>Flagged means the resume is short or unconventional, so a person should look. It is not a rejection.</div>
    {res.dups&&res.dups.length>0&&<div className="note" role="status" style={{margin:'0 0 10px',borderColor:'var(--warnline)'}}><b>{res.dups.length} duplicate{res.dups.length>1?'s':''} left out so nobody is screened twice:</b> {res.dups.map(d=>`${d.name} (${d.why}, same as ${d.of})`).join('; ')}.</div>}
    {top.length>0&&<div className="card bestfit" style={{marginBottom:12}}><b>Best fit summary</b> <span className="note" style={{border:0,padding:0}}>top {top.length} for this role, each reason with the exact words from the resume</span>
      {top.map(r=>(<div key={r.name} className="bf"><div><button type="button" className="linkb" onClick={()=>setPv(r.name)}><b>{r.disp}</b></button> <span className="pill">{r.s}</span> <span className={'pill '+(eff(r)==='Shortlist'?'':eff(r)==='Human review'?'w':'g')}>{DLAB(eff(r))}</span></div>
        <ul>{r.why.map((w,i)=><li key={i}>{w.head}: <q>{w.quote}</q></li>)}{!r.why.length&&<li>No skill is shown in a project or role yet.</li>}</ul>
        {(r.gaps.length>0||r.reasons.length>0)&&<div className="note" style={{margin:'4px 0 0',border:0,padding:0}}><b>Gaps:</b> {r.gaps.slice(0,3).join('; ')||'none found'}.{r.reasons.length>0&&<> <b style={{color:'var(--warn)'}}>Review: {r.reasons[0]}</b></>}</div>}</div>))}</div>}
    <div className="hrtools"><input type="search" aria-label="Search candidates, skills or resume text" placeholder="Search name, skill or resume text" value={q} onChange={e=>setQ(e.target.value)}/>
      <button type="button" className={'g tgl'+(best?' on':'')} aria-pressed={best} onClick={()=>setBest(b=>!b)}>Best fit only</button>
      <select aria-label="Sort candidates" value="" onChange={e=>{}} style={{display:'none'}}><option/></select>
      {(flt!=='all'||best||q)&&<button type="button" className="g" onClick={()=>{setFlt('all');setBest(false);setQ('')}}>Show all</button>}
      <span className="note" style={{border:0,padding:0,margin:0}}>{rows.length} of {res.length} shown. Click a column title to sort.</span></div></>}
    <div className="note" style={{margin:"0 0 10px"}}><b>Decisions:</b> Shortlist = score 65 or more. Maybe = 45 to 64. Reject for this role = under 45. Flagged for recruiter review = a person should read it: a borderline score, a scanned or very short resume, skills listed with no project or role to show them, an unconventional profile, or interest with no evidence. These are suggestions, not final decisions. You can override any of them in the candidate panel.</div>{res.length>0&&(()=>{const r=res[0],o=ov[r.name]||{},d=eff(r),f=r.facts,ev=f.evidence.length?f.evidence:r.why;
      return(<div className="card hrtop" style={{margin:'0 0 10px'}}>
        <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}><b>Top candidate: {r.disp}</b><span className="pill">{r.s}</span><span className={'pill '+(d==='Shortlist'?'':d==='Human review'?'w':'g')}>{DLAB(d)}</span>{o&&o.dec&&<span className="sub">overridden (system said {DLAB(r.dec)})</span>}</div>
        {r.noJd?<p className="note fx" style={{marginTop:8}}>No job description was given, so this is ranked on evidence only.</p>:<div style={{marginTop:8}}><Bar l="Must-have match" v={r.parts.must} max={60} hint={`${r.m.length} of ${r.must} must-haves found`}/><Bar l="Practical evidence" v={r.parts.evid} max={25} hint="projects, work, numbers, shipped"/><Bar l="Nice-to-have" v={r.parts.bonus} max={15} hint={r.niceAll?`${r.n.length} of ${r.niceAll}`:'none listed'}/></div>}
        {ev.length>0&&<ul className="qs">{ev.slice(0,2).map((e,i)=><li key={i}><b>{e.head||e.kind}</b><q>{e.quote}</q></li>)}</ul>}
        <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
          <label htmlFor="ovd-top" className="sub" style={{margin:0}}>Decision</label>
          <select id="ovd-top" value={o.dec||''} onChange={e=>setOv(p=>({...p,[r.name]:{...p[r.name],dec:e.target.value||undefined}}))}><option value="">Keep system suggestion ({DLAB(r.dec)})</option>{DEC.filter(x=>x!==r.dec).map(x=><option key={x} value={x}>Override to {DLAB(x)}</option>)}</select>
          <button className="g" style={{margin:0}} aria-label={'Open candidate: '+r.disp} onClick={()=>setPv(r.name)}>Open full panel</button>
        </div>
      </div>)})()}
    <div className="card scroll">
    {res.length?(rows.length?<table className="stack hrt"><thead><tr><th>#</th>{sort.th('n','Candidate')}{sort.th('s','Score')}{sort.th('d','Decision')}<th>Why</th><th>Resume</th></tr></thead><tbody>
      {rows.map(r=>{const d=eff(r),o=ov[r.name],i=res.indexOf(r);return(<tr key={r.name}>
        <td className="num">{i+1}</td><td><b>{r.disp}</b><br/><span className="sub">{r.noJd?r.facts.exp:r.facts.exp}{r.facts.gradYear&&!/Grad/.test(r.facts.exp)?' · '+r.facts.gradYear:''}</span></td><td className="num"><b>{r.s}</b></td><td><span className={'pill '+(d==='Shortlist'?'':d==='Human review'?'w':'g')}>{DLAB(d)}</span>{o&&o.dec&&<><br/><span className="sub">overridden (was {DLAB(r.dec)})</span></>}{o&&o.note&&<><br/><span className="sub">note added</span></>}</td>
        <td className="msg">{r.noJd?'No job description given, so this is evidence only. ':<>Matches {r.m.length}/{r.must} {r.auto?'keywords taken from the job description':'must-haves'}{r.m.length?` (${r.m.join(', ')})`:''}{r.listed.length?`; only listed, not shown in work: ${r.listed.join(', ')}`:''}. {r.mi.length?`Missing: ${r.mi.join(', ')}. `:''}</>}{r.proj?'Shows a built project. ':'No project evidence. '}{r.flag&&<><br/><b style={{color:'var(--warn)'}}>{r.flag}</b></>}</td><td><button className="g" style={{margin:0,padding:'4px 10px'}} aria-label={'Open candidate: '+r.disp} onClick={()=>setPv(r.name)}>Open</button></td></tr>)})}</tbody></table>:<span style={{color:'var(--mute)'}}>No candidates match this filter. <button className="g" onClick={()=>{setFlt('all');setBest(false);setQ('')}}>Show all</button></span>):<span style={{color:'var(--mute)'}}>Paste or upload your resumes, add the job description, then press Screen.</span>}
    </div></div></div>
    {cur&&<HrDrawer row={cur} idx={pi} total={rows.length} ov={ov[cur.name]||{}} setOv={v=>setOv(p=>({...p,[cur.name]:v}))} onPrev={()=>step(-1)} onNext={()=>step(1)} onClose={()=>setPv(null)} hasFile={!!files.current.get(cur.name)} onOriginal={()=>setOrig(cur)} DEC={DEC}/>}
    {orig&&<Preview row={{...orig,dec:eff(orig),name:orig.disp}} file={files.current.get(orig.name)} onClose={()=>setOrig(null)}/>}</>);
}
