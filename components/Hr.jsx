'use client';
import {useState,useEffect} from 'react';
import {takeOpen} from '../lib/history';
import {pdfText} from '../lib/pdf';
import {downloadCsv} from '../lib/util';
import {SAMPLE_JD,SAMPLE_RESUMES,screen} from '../lib/hr';
import {SaveBtn,Kpi} from './Ui';
export default function Hr(){
  const [jd,setJd]=useState(''),[rs,setRs]=useState(''),[res,setRes]=useState([]),[st,setSt]=useState('');
  const add=(t,n)=>setRs(p=>(p?p+'\n---\n':'')+n+'\n'+t);
  const upload=async e=>{const fs=[...e.target.files];e.target.value='';let ok=0,empty=0,fail=0;setSt('Reading '+fs.length+' file(s)...');
    for(const f of fs){const n=f.name.replace(/\.(txt|pdf)$/i,'');try{
      const t=/\.pdf$/i.test(f.name)?await pdfText(f):await f.text();
      if(t.trim())ok++;else empty++;add(t,n)}catch{fail++}}
    setSt(`Read ${ok} file(s).`+(empty?` ${empty} had no readable text (scanned PDF?), added so you can see them flagged.`:'')+(fail?` ${fail} could not be opened.`:''))};
  useEffect(()=>{const o=takeOpen('hr');if(o){setJd(o.jd);setRs(o.rs);setRes(screen(o.jd,o.rs))}},[]);
  const run=(j,r)=>{setRes(screen(j,r))};
  const c=k=>res.filter(x=>x.dec===k).length;
  return(<><h2>HR: resume screening</h2>
  <p className="lead">Scores resumes against the job description, explains each score, and sends unclear cases to a human instead of guessing.</p>
  <div className="grid"><div className="card">
    <label>Job description</label><textarea style={{minHeight:130}} value={jd} placeholder={"Paste the job description. Add a line like: Must have: Python, SQL"} onChange={e=>setJd(e.target.value)}/>
    <label>Resumes (separate with a line of ---)</label><textarea style={{minHeight:130}} value={rs} placeholder={"Paste resumes here, one after another, separated by a line of ---. Or use Upload below."} onChange={e=>setRs(e.target.value)}/>
    <button className="p" onClick={()=>{setJd(SAMPLE_JD);setRs(SAMPLE_RESUMES);run(SAMPLE_JD,SAMPLE_RESUMES)}}>Load sample (12 resumes)</button>
    <button className="g" onClick={()=>{if(!jd.trim()||!rs.trim()){setSt("Add a job description and at least one resume first, or load the sample.");return}setSt("");run(jd,rs)}}>Screen</button>
    {res.length>0&&<button className="g" onClick={()=>downloadCsv('screening.csv',[['rank','candidate','score','decision','matched','missing','flag'],...res.map((r,i)=>[i+1,r.name,r.s,r.dec,r.m.join('; '),r.mi.join('; '),r.flag||''])])}>Export CSV</button>}
    <SaveBtn tab="hr" disabled={!res.length} build={()=>({payload:{jd,rs},title:`Screened ${res.length} resumes`,summary:`${c('Shortlist')} shortlist, ${c('Human review')} human review, ${c('Maybe')+c('Reject for this role')} maybe/reject`})}/>
    <label style={{marginTop:14}}>Upload resumes (PDF or .txt, several at once)</label><input type="file" accept=".txt,.pdf" multiple onChange={upload}/>{st&&<div className="note">{st}</div>}
    <p className="note">Sample resumes are fictional. PDFs are read in your browser (nothing uploaded), text PDFs only, first 8 pages; scanned images are flagged, not read. Scoring is keyword and synonym matching against the job description, not AI.</p></div>
  <div>{res.length>0&&<div className="kpis"><Kpi v={res.length} l="screened"/><Kpi v={c('Shortlist')} l="shortlist"/><Kpi v={c('Human review')} l="need a human"/><Kpi v={c('Maybe')+c('Reject for this role')} l="maybe / reject"/></div>}
    <div className="note" style={{margin:"0 0 10px"}}><b>Decisions:</b> Shortlist = score 65 or more. Maybe = 45 to 64. Reject for this role = under 45. Human review = a person should read it: a borderline score, an unreadable or very short resume, a keyword list with no projects, or interest with no evidence. These are suggestions, not final decisions.</div><div className="card scroll">
    {res.length?<table className="stack"><thead><tr><th>Candidate</th><th>Score</th><th>Decision</th><th>Why</th></tr></thead><tbody>
      {res.map((r,i)=>(<tr key={i}>
        <td><b>{r.name}</b></td><td><b>{r.s}</b></td><td><span className={'pill '+(r.dec==='Shortlist'?'':r.dec==='Human review'?'w':'g')}>{r.dec}</span></td>
        <td className="msg">Matches {r.m.length}/{r.must} {r.auto?'skills found in the job description':'must-haves'}{r.m.length?` (${r.m.join(', ')})`:''}. {r.mi.length?`Missing: ${r.mi.join(', ')}. `:''}{r.proj?'Shows a built project. ':'No project evidence. '}{r.flag&&<><br/><b style={{color:'var(--warn)'}}>{r.flag}</b></>}</td></tr>))}</tbody></table>:<span style={{color:'var(--mute)'}}>Load the sample, then screen.</span>}
    </div></div></div></>);
}
