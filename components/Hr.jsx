'use client';
import {useState,useEffect,useRef} from 'react';
import {takeOpen} from '../lib/history';
import {pdfText} from '../lib/pdf';
import {docxText} from '../lib/docx';
import {readText} from '../lib/xlsx';
import {downloadCsv} from '../lib/util';
import {SAMPLE_JD,SAMPLE_RESUMES,screen} from '../lib/hr';
import {SaveBtn,Kpi,useSort} from './Ui';
import Preview from './Preview';
export default function Hr(){
  const [jd,setJd]=useState(''),[rs,setRs]=useState(''),[res,setRes]=useState([]),[st,setSt]=useState('');
  const add=(t,n)=>setRs(p=>(p?p+'\n---\n':'')+n+'\n'+t.replace(/\n-{3,}(?=\n|$)/g,'\n'));
  const [go,setGo]=useState(0),[pv,setPv]=useState(null),sort=useSort(),files=useRef(new Map());
  const upload=async e=>{const fs=[...e.target.files];e.target.value='';let ok=0,empty=0;const bad=[];setSt('Reading '+fs.length+' file(s)...');
    for(const f of fs){let n=f.name.replace(/\.(txt|md|pdf|docx)$/i,'').replace(/[_]+/g,' ').trim();if(n.length>60)n=n.slice(0,57)+'...';const base=n;let q=2;while(files.current.has(n))n=base+' ('+q++ +')';try{
      let t;if(/\.pdf$/i.test(f.name))t=await pdfText(f);else if(/\.docx$/i.test(f.name))t=await docxText(f);else if(/\.(txt|md)$/i.test(f.name))t=await readText(f);else throw new Error(/\.doc$/i.test(f.name)?'old .doc, save as .docx or PDF':'unsupported type');
      if(t.trim())ok++;else empty++;files.current.set(n,{file:f,name:f.name,kind:/\.pdf$/i.test(f.name)?'pdf':/\.docx$/i.test(f.name)?'docx':'text'});add(t,n)}catch(x){bad.push(f.name+' ('+(x.message||'could not open')+')')}}
    setSt(`Read ${ok} file(s).`+(empty?` ${empty} had no readable text (scanned PDF?), added so you can see them flagged.`:'')+(bad.length?` Could not open: ${bad.join('; ')}.`:'')+(ok+empty&&jd.trim()?' Screening them now.':' Add the job description if you have not, then press Screen.'));
    if(ok+empty&&jd.trim())setGo(g=>g+1)};
  useEffect(()=>{if(go&&rs.trim())run(jd,rs)},[go]);
  useEffect(()=>{const o=takeOpen('hr');if(o){setJd(o.jd);setRs(o.rs);setRes(screen(o.jd,o.rs))}},[]);
  const run=(j,r)=>{setRes(screen(j,r))};
  const c=k=>res.filter(x=>x.dec===k).length;
  return(<><h2>HR: resume screening</h2>
  <p className="lead">Scores resumes against the job description, explains each score, and sends unclear cases to a human instead of guessing.</p>
  <div className="grid"><div className="card">
    <label>Job description (optional but gives a better score)</label><textarea style={{minHeight:130}} value={jd} placeholder={"Paste the job description. Add a line like: Must have: Python, SQL"} onChange={e=>setJd(e.target.value)}/>
    <label>Resumes (separate with a line of ---)</label><textarea style={{minHeight:130}} value={rs} placeholder={"Paste resumes here, one after another, separated by a line of ---. Or use Upload below."} onChange={e=>setRs(e.target.value)}/>
    <button className="p" onClick={()=>{if(!rs.trim()){setSt("Paste or upload at least one resume first.");return}setSt(jd.trim()?"":"No job description, so resumes are ranked on evidence only (projects, experience, range of skills). Add a job description to score fit.");run(jd,rs)}}>Screen</button>
    <button className="g" onClick={()=>{if((jd||rs).trim()&&!confirm('Replace what you typed with the sample?'))return;setJd(SAMPLE_JD);setRs(SAMPLE_RESUMES);setSt('');run(SAMPLE_JD,SAMPLE_RESUMES)}}>Try with 12 sample resumes</button>
    <button className="g" disabled={!jd&&!rs&&!res.length} onClick={()=>{setJd('');setRs('');setRes([]);setSt('');files.current.clear();setPv(null)}}>Clear</button>
    {res.length>0&&<button className="g" onClick={()=>downloadCsv('screening.csv',[['rank','candidate','score','decision','matched','missing','flag'],...res.map((r,i)=>[i+1,r.name,r.s,r.dec,r.m.join('; '),r.mi.join('; '),r.flag||''])])}>Export CSV</button>}
    <SaveBtn tab="hr" disabled={!res.length} build={()=>({payload:{jd,rs},title:`Screened ${res.length} resumes`,summary:`${c('Shortlist')} shortlist, ${c('Human review')} human review, ${c('Maybe')+c('Reject for this role')} maybe/reject`})}/>
    <label style={{marginTop:14}}>Upload resumes (PDF, Word .docx or .txt, several at once)</label><input type="file" accept=".txt,.md,.pdf,.docx" multiple onChange={upload}/>{st&&<div className="note">{st}</div>}
    <p className="note">Sample resumes are fictional and optional. Files are read in your browser (nothing uploaded), text PDFs only, first 8 pages; scanned images are flagged, not read. Scoring is keyword and synonym matching against the job description, not AI.</p></div>
  <div>{res.length>0&&<div className="kpis"><Kpi v={res.length} l="screened"/><Kpi v={c('Shortlist')} l="shortlist"/><Kpi v={c('Human review')} l="need a human"/><Kpi v={c('Maybe')+c('Reject for this role')} l="maybe / reject"/></div>}
    <div className="note" style={{margin:"0 0 10px"}}><b>Decisions:</b> Shortlist = score 65 or more. Maybe = 45 to 64. Reject for this role = under 45. Human review = a person should read it: a borderline score, an unreadable or very short resume, a keyword list with no projects, or interest with no evidence. These are suggestions, not final decisions.</div><div className="card scroll">
    {res.length?<table className="stack"><thead><tr>{sort.th('n','Candidate')}{sort.th('s','Score')}{sort.th('d','Decision')}<th>Why</th><th>Resume</th></tr></thead><tbody>
      {sort.apply(res,{n:r=>r.name,s:r=>r.s,d:r=>r.dec}).map((r,i)=>(<tr key={r.name+i}>
        <td><b>{r.name}</b></td><td><b>{r.s}</b></td><td><span className={'pill '+(r.dec==='Shortlist'?'':r.dec==='Human review'?'w':'g')}>{r.dec}</span></td>
        <td className="msg">{r.noJd?'No job description given, so this is evidence only. ':<>Matches {r.m.length}/{r.must} {r.auto?'keywords taken from the job description':'must-haves'}{r.m.length?` (${r.m.join(', ')})`:''}. {r.mi.length?`Missing: ${r.mi.join(', ')}. `:''}</>}{r.proj?'Shows a built project. ':'No project evidence. '}{r.flag&&<><br/><b style={{color:'var(--warn)'}}>{r.flag}</b></>}</td><td><button className="g" style={{margin:0,padding:'4px 10px'}} aria-label={'Preview resume: '+r.name} onClick={()=>setPv(r)}>Preview</button></td></tr>))}</tbody></table>:<span style={{color:'var(--mute)'}}>Paste or upload your resumes, add the job description, then press Screen.</span>}
    </div></div></div>{pv&&<Preview row={pv} file={files.current.get(pv.name)} onClose={()=>setPv(null)}/>}</>);
}
