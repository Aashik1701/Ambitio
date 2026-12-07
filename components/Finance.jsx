'use client';
import {useState,useEffect} from 'react';
import {fileText} from '../lib/xlsx';
import {takeOpen,getSession} from '../lib/history';
import {uploadStored,takeFile,MAX_STORE,accountApi,downloadStored} from '../lib/files';
import {getSum,putSum,delSum,keepOnly} from '../lib/cache';
import {sampleLedger,summarise,FIELDS} from '../lib/finance';
import {MapPicker,useMapping} from './MapPicker';
import {inr} from '../lib/util';
import {profileSheet,profileText,bookText,explainRules,kind,num} from '../lib/profile';
import {profileBig,isPhone,browserLabel} from '../lib/bigsheet';
import {SaveBtn,useAi,AiBox,AiNote,Kpi,Narrate} from './Ui';
import Dashboard,{dashText} from './Dashboard';
let FIN_KEEP=null;
const Bars=({items})=>{const m=Math.max(1,...items.map(x=>x[1]));return(<table><tbody>{items.map(([k,v])=>(<tr key={k}><td>{k}</td><td style={{width:'42%'}}><div className="bg"><div className="bar" style={{width:`${v/m*100}%`}}/></div></td><td>{inr(v)}</td></tr>))}</tbody></table>)};
export default function Finance(){
  const keep=FIN_KEEP||{};
  const [up,setUp]=useState(keep.up||''),[text,setText]=useState(keep.text||''),[s,setS]=useState(keep.s||null),[bad,setBad]=useState(keep.bad||false),[prof,setProf]=useState(keep.prof||null),[prog,setProg]=useState(null),[bigInfo,setBigInfo]=useState(keep.bigInfo||null),[diag,setDiag]=useState(keep.diag||null),[badMsg,setBadMsg]=useState(keep.badMsg||''),[saved,setSaved]=useState(!!keep.saved);
  const [recent,setRecent]=useState(null),[cached,setCached]=useState({}),[cur,setCur]=useState(keep.cur||null),[rmsg,setRmsg]=useState(''),[rbusy,setRbusy]=useState('');
  const ai=useAi(keep.aiOut||null),aiDash=useAi(keep.aiDashOut||null),m=useMapping(text,FIELDS);
  useEffect(()=>{FIN_KEEP={text,s,prof,bigInfo,cur,up,bad,badMsg,diag,saved,aiOut:ai.out,aiDashOut:aiDash.out}},[text,s,prof,bigInfo,cur,up,bad,badMsg,diag,saved,ai.out,aiDash.out]);
  const sess0=typeof window!=='undefined'?getSession():null;
  const loadRecent=async()=>{const se=getSession();if(!se){setRecent(null);return}try{const j=await accountApi('/api/files');if(j.mode==='supabase'){setRecent(j.files);await keepOnly(se.email,j.files.map(f=>f.id));const c={};for(const f of j.files){const v=await getSum(se.email,f.id);if(v)c[f.id]={rows:v.rows,at:v.at}}setCached(c)}else setRecent([])}catch{setRecent([])}};
  useEffect(()=>{loadRecent()},[]);
  useEffect(()=>{const o=takeOpen('finance');if(o){setText(o.text);setS(summarise(o.text,o.map));setProf(profileSheet(o.text));setSaved(false)}},[]);
  const [pend,setPend]=useState(0);
  useEffect(()=>{if(pend&&text.trim()){run(text,m.map,true);setPend(0)}},[pend,m.text]);
  const aggOf=s=>`Total spend ${inr(s.tot)} across ${s.rows.length} entries in ${s.ms.length} months. Largest category is ${Math.round(s.cats[0][1]/s.tot*100)}% of spend. `+(s.ms.length>1?(()=>{const ch=(s.ms.at(-1)[1]-s.ms.at(-2)[1])/(s.ms.at(-2)[1]||1)*100;return `Latest month spend is ${ch>=0?'up':'down'} ${Math.abs(ch).toFixed(1)}% by amount vs the month before (amount change, not row count). `})():'')+`${s.outliers.length} unusually large entries, ${s.dups.length} possible duplicates, ${s.pend.length} pending worth ${inr(s.pendAmt)}.`;
  const run=(t0,mp=m.map,auto=false)=>{const t=t0===text?m.text:t0;ai.clear();const p=profileSheet(t);setProf(p);
    if(!p){setS(null);setBad(true);return}
    setBad(false);let r=null;if((mp.date??-1)>=0&&(mp.amount??-1)>=0){try{r=summarise(t,mp)}catch{r=null}}
    setS(r);setSaved(false);if(auto)ai.run('sheet',profileText(p,r?aggOf(r):''))};
  const lines=s&&[
    `You spent ${inr(s.tot)} across ${s.rows.length} entries in ${s.ms.length} months. ${s.cats[0][0]} is the largest line at ${Math.round(s.cats[0][1]/s.tot*100)}%.`,
    s.ms.length>1&&(()=>{const l=s.ms.at(-1),p=s.ms.at(-2),ch=(l[1]-p[1])/p[1]*100;return p[1]>0?`${l[0]} spend was ${inr(l[1])}, ${ch>=0?'up':'down'} ${Math.abs(ch).toFixed(1)}% by amount on ${p[0]}.`:`${l[0]} spend was ${inr(l[1])}.`})(),
    s.outliers.length?`${s.outliers.length} entr${s.outliers.length>1?'ies look':'y looks'} unusually large for their category (e.g. ${s.outliers[0].v||s.outliers[0].c} ${inr(s.outliers[0].a)} on ${s.outliers[0].d}).`:'No unusual spikes found.',
    s.dups.length?`${s.dups.length} possible duplicate payment${s.dups.length>1?'s':''} (same date, vendor and amount).`:'No duplicates found.',
    s.skipped>0&&`${s.skipped} row${s.skipped>1?'s were':' was'} skipped because the date or amount could not be read.`,
    s.credits>0&&`${s.credits} money-in row${s.credits>1?'s':''} (opposite sign, ${inr(s.creditAmt)}) left out of the spend totals.`,
    s.pend.length&&`${s.pend.length} ${s.pend.length>1?'entries':'entry'} worth ${inr(s.pendAmt)} ${s.pend.length>1?'are':'is'} still pending.`].filter(Boolean);
  const load=async(f,skipStore,fid)=>{
      const isX=/\.xlsx$/i.test(f.name),MAX=isX?300*1048576:1024*1048576;
      if(f.size>MAX){setUp(`That file is ${(f.size/1048576).toFixed(0)} MB. The browser reader handles up to ${isX?300:1024} MB for ${isX?'.xlsx':'.csv'}. Save it as a .csv (for .xlsx) or split it, then try again.`);return}
      let saved='';const sess=getSession();
      if(sess&&!skipStore&&f.size<=MAX_STORE){setUp('Saving '+f.name+' to your account...');setProg({bytes:0,total:f.size,rows:0,saving:true});
        try{fid=await uploadStored(f,x=>setProg({bytes:x.loaded,total:x.total,rows:0,saving:true}));saved=' Saved in your account (see Recent files above).';loadRecent()}catch(x){saved=' Not saved ('+(x.message||'error')+'), processed in your browser only.'}setProg(null)}
      else if(sess&&!skipStore&&f.size>MAX_STORE)saved=' Over the 500 MB storage limit, so it was processed in your browser only and not saved.';
      else if(!sess&&!skipStore)saved=' Processed in your browser only (sign in to keep files).';
      fid=fid||f.storedId||null;setCur({name:f.name,size:f.size,id:fid});setS(null);setProf(null);setBad(false);setBadMsg('');setBigInfo(null);setDiag(null);setSaved(false);ai.clear();
      if(f.size>8*1048576){const t0=Date.now();setText('');setUp(f.name+' is large ('+(f.size/1048576).toFixed(0)+' MB). Reading it in pieces in your browser.'+saved);setProg({bytes:0,total:f.size,rows:0});
        try{const r=await profileBig(f,x=>setProg(p=>({...(p||{}),...x})));setProg(null);
          if(!r.sheets.length){setDiag({file:f.name,browser:browserLabel(),phone:isPhone(),...(r.diag||{kind:'csv',bytes:f.size,rows:r.rows})});
            if(isPhone()){setBadMsg('No table could be read on this phone. Large workbooks often exceed a phone browser\'s memory. Open this page on a laptop (Chrome, Edge or Safari) and try the same file there. What the reader saw on this phone is below.');}
            else{setBadMsg('This does not look like a table. It needs a header row and at least one row of data below it. What the reader saw is below.')}
            setBad(true);setUp('');return}
          const main=[...r.sheets].sort((a,b)=>b.p.rows-a.p.rows)[0];setProf(main.p);const bi={...r,secs:Math.round((Date.now()-t0)/1000),name:f.name,mb:Math.round(f.size/1048576)};setBigInfo(bi);if(sess&&fid){putSum(sess.email,fid,{name:f.name,size:f.size,rows:r.rows,at:Date.now(),prof:main.p,info:bi}).then(ok=>{if(ok)setCached(c=>({...c,[fid]:{rows:r.rows,at:Date.now()}}))})}
          setUp(f.name+' read in '+Math.round((Date.now()-t0)/1000)+' s.'+saved);ai.run('sheet',bookText(r.sheets))}
        catch(x){setProg(null);const d=x.diag||{kind:'unknown',bytes:f.size,error:String(x.message||x)};setDiag({file:f.name,browser:browserLabel(),phone:isPhone(),...d});
          if(isPhone())setUp('This phone could not finish reading the file (stopped while '+(d.stage||'reading')+'). A workbook this size often exceeds a phone browser\'s memory. Open this page on a laptop (Chrome, Edge or Safari) and try the same file there. Details below.');
          else setUp('Could not read that file: '+(x.message||'unknown error')+' Details below.')}return}
      try{const t=await fileText(f);setText(t);setPend(1);setUp(f.name+' loaded'+(isX?' (first sheet)':'')+'. Reading it now.'+saved)}catch(x){setUp('Could not read that file: '+(x.message||'unknown error'))}};
  useEffect(()=>{const f=takeFile();if(f)load(f,true)},[]);
  const openRecent=async(f,fresh)=>{const se=getSession();if(!se)return;setRbusy('o'+f.id);setRmsg('');
    try{if(!fresh){const v=await getSum(se.email,f.id);if(v&&v.prof&&v.info){setCur({name:f.name,size:+f.size_bytes,id:f.id});setS(null);setBad(false);setBadMsg('');setDiag(null);setText('');setSaved(false);ai.clear();setProf(v.prof);setBigInfo(v.info);setUp(f.name+' opened from the saved summary (no re-upload, no re-read).');ai.run('sheet',bookText(v.info.sheets));setRbusy('');return}}
      setUp('Opening '+f.name+' from your account...');setProg({bytes:0,total:+f.size_bytes,rows:0,saving:true});
      const file=await downloadStored(f.id,x=>setProg({bytes:x.loaded,total:x.total,rows:0,saving:true}));setProg(null);await load(file,true,f.id)}
    catch(e){setProg(null);setRmsg('Could not open it: '+(e.message||'error'))}setRbusy('')};
  const delRecent=async f=>{const se=getSession();if(!se||!confirm('Delete '+f.name+' from your account? This also removes its saved summary.'))return;setRbusy('d'+f.id);setRmsg('');
    try{const r=await accountApi('/api/files?id='+f.id,{method:'DELETE'});if(r.error)setRmsg(r.error);else{await delSum(se.email,f.id);setRmsg('Deleted '+f.name+'.');if(cur&&cur.id===f.id){setCur(null)}await loadRecent()}}catch(e){setRmsg(e.message)}setRbusy('')};
  const fmb=n=>n>=1048576?(n/1048576).toFixed(n>=10485760?0:1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
  const fwhen=d=>d?new Date(d).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
  return(<><h2>Finance: spreadsheet summary</h2>
  <p className="lead">Drop in any spreadsheet. The tool works out what it is, reads the columns, the period and the totals, and explains it in plain words for someone who does not work in finance.</p>
  <div className="card" style={{marginBottom:14}}><b>Recent files</b>
    {!sess0&&<div className="note" style={{marginTop:6}}>{cur?<>Current file in this session: <b>{cur.name}</b> ({fmb(cur.size)}). </>:'No file open. '}Guests only see the file they are working on now. Sign in to keep a list of past files and reopen any of them in one click.</div>}
    {sess0&&recent===null&&<div className="note" role="status">Loading your files...</div>}
    {sess0&&recent&&!recent.length&&<div className="note" style={{marginTop:6}}>No stored files yet. Files you upload here while signed in appear in this list.</div>}
    {sess0&&recent&&recent.length>0&&<div className="scroll" style={{maxHeight:260,marginTop:6}}><table><thead><tr><th>File</th><th>Added</th><th>Size</th><th>Rows</th><th></th></tr></thead><tbody>{recent.map(f=>{const c=cached[f.id];return(<tr key={f.id} className={cur&&cur.id===f.id?'on':''}><td>{f.name}{c&&<> <span className="pill g" title="A saved summary exists in this browser, so it opens instantly">summary saved</span></>}</td><td>{fwhen(f.created_at)}</td><td>{fmb(Number(f.size_bytes))}</td><td>{c&&c.rows?c.rows.toLocaleString('en-IN'):'-'}</td><td style={{whiteSpace:'nowrap'}}><button className="p" disabled={!!rbusy||!!prog} onClick={()=>openRecent(f)}>{rbusy==='o'+f.id?'Opening...':'Open'}</button>{c&&<button className="g" disabled={!!rbusy||!!prog} title="Read the file again and rebuild the summary" onClick={()=>openRecent(f,true)}>Refresh</button>}<button className="g dg" disabled={!!rbusy} onClick={()=>delRecent(f)}>Delete</button></td></tr>)})}</tbody></table></div>}
    {rmsg&&<div className="note" role="status" style={{marginTop:6}}>{rmsg}</div>}
    <div className="note">Opening a file with a saved summary is instant. Without one, the file is fetched from your account and read again once. Summaries hold only column names, counts and totals, are kept in this browser, and are deleted with the file.</div></div>
  <div className="grid"><div className="card">
    <label>Upload CSV or Excel (.xlsx), it explains itself</label><input type="file" accept=".csv,.txt,.xlsx" onChange={e=>{const f=e.target.files[0];e.target.value='';if(f)load(f)}}/>{up&&<div className="note" role="status">{up}</div>}{prog&&<div style={{marginTop:8}}><progress style={{width:'100%'}} max={prog.total||1} value={prog.bytes||0} aria-label="Progress"/><div className="note" style={{marginTop:4}}>{prog.saving?`Saving to your account, ${Math.min(100,Math.round((prog.bytes||0)/(prog.total||1)*100))}%. Large files are saved in parts, please keep this tab open.`:<>{prog.sheets>1?`Sheet ${prog.sheetNo} of ${prog.sheets}${prog.sheet?' ('+prog.sheet+')':''}, `:''}{(prog.rows||0).toLocaleString('en-IN')} rows read so far{prog.total?`, ${Math.min(100,Math.round((prog.bytes||0)/prog.total*100))}% of the file`:''}.</>}</div></div>}
    <div className="note"><b>Privacy:</b> signed in, your file is stored privately in your own account (up to 500 MB per account, kept in parts) until you delete it in Profile. As a guest, or for bigger files, it is read in your browser only and nothing is stored.</div>
    <AiNote auto what={'only column names, sheet names and computed numbers such as totals, ranges and counts (no rows, no cell values, nothing typed inside the cells)'}/>
    <label style={{marginTop:14}}>Or paste CSV (first line = headers)</label><textarea value={text} placeholder={"date,category,vendor,amount\n2026-11-09,Software,AWS,12000"} onChange={e=>setText(e.target.value)}/>
    <details style={{marginTop:8}}><summary>Spend analysis columns (auto-detected, change if wrong)</summary><MapPicker fields={FIELDS} m={m}/></details>
    <button className="g" onClick={()=>{if(text.trim()&&!confirm("Replace your ledger with the sample?"))return;const t=sampleLedger();setText(t);run(t,{date:0,category:1,vendor:2,amount:3,status:4},true)}}>Try with a sample ledger</button>
    <button className="p" onClick={()=>run(text,m.map,true)}>Explain this sheet</button>
    <button className="g" disabled={!prof||ai.busy} onClick={()=>ai.run('sheet',bigInfo?bookText(bigInfo.sheets):profileText(prof,s?aggOf(s):''))}>{ai.busy?'Working...':'Explain again with AI'}</button>
    <SaveBtn tab="finance" disabled={!s} done={saved} onSaved={()=>setSaved(true)} build={()=>({payload:{text:m.text,map:m.map},title:`Ledger summary ${s.rows.length} entries`,summary:`${inr(s.tot)} total, ${s.outliers.length} outliers, ${s.dups.length} duplicates`})}/>
    <p className="note">The sample ledger (optional) is made up. Needs a date and an amount column; dates like 2026-11-09 or 09/11/2026 (day first) are read. Spend is treated as positive, and a statement of all negatives is flipped. The file is read in your browser. The sheet profile and the explanation are worked out here; only the numbers described in the AI note go to AI.</p></div>
  <div>{bad&&<div className="card">{badMsg||'This does not look like a table. It needs a header row and at least one row of data below it. Check the file or paste it again.'}</div>}
  {diag&&<div className="card" style={{marginTop:bad?12:0}}><b>What the reader found in {diag.file}</b>
    <p className="note" style={{marginTop:6}}><b>Browser:</b> {diag.browser||'unknown'}. <b>Stopped at:</b> {diag.stage||(diag.error?'opening the file':'finished reading, but no usable table was found')}.</p>
    <p className="note" style={{marginTop:6}}>{diag.kind==='xlsx'?`An .xlsx with ${diag.entries?.length||0} parts. Sheets: ${(diag.sheets||[]).map(x=>`${x.name} (${x.missing?'not found in the file':(x.rows||0).toLocaleString('en-IN')+' rows, up to '+(x.maxCols||0)+' columns'})`).join('; ')||'none found'}.`:`A ${diag.kind} file, ${(diag.rows||0).toLocaleString('en-IN')} rows read.`}{diag.error?` Error: ${diag.error}.`:''}</p>
    <button className="g" onClick={()=>{const b=new Blob([JSON.stringify(diag,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='structure-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}}>Download structure report</button>
    <div className="note">The report holds only sizes, sheet names, row counts and the kind of each cell (number, text or blank). No cell values.</div></div>}
  {prof&&<div className="card" style={{marginBottom:14}} aria-live="polite"><b>What this sheet is</b>
    {ai.busy&&<div className="think" role="status"><i/><i/><i/> Reading the columns and numbers, then writing it up for you...</div>}
    {!ai.busy&&ai.out&&ai.out.ok&&<><div className="tag">Explained by AI from the sheet's column names and totals</div><div className="ai" style={{marginTop:6}}><Narrate text={ai.out.text}/></div></>}
    {!ai.busy&&!(ai.out&&ai.out.ok)&&<><div className="tag">{ai.out?'AI did not answer, so this is the rules-based explanation':'Rules-based explanation (press Explain again for the AI version)'}</div><ul style={{margin:'8px 0 0',paddingLeft:18}}>{explainRules(prof).map((l,i)=><li key={i}>{l}</li>)}</ul></>}
    {bigInfo&&<div className="note" style={{marginTop:10}}><b>Large file:</b> {bigInfo.name} ({bigInfo.mb} MB) was read in {bigInfo.secs} s, {bigInfo.rows.toLocaleString('en-IN')} rows{bigInfo.sheets.length>1?` across ${bigInfo.sheets.length} sheets: ${bigInfo.sheets.map(x=>`${x.name} (${x.p.rows.toLocaleString('en-IN')})`).join(', ')}`:''}. The columns and numbers below describe the biggest sheet{bigInfo.sheets.length>1?' ('+[...bigInfo.sheets].sort((a,b)=>b.p.rows-a.p.rows)[0].name+')':''}; the explanation covers every sheet. Row-by-row spend charts are skipped for files this large.{bigInfo.capped?' Reading stopped at the safety limit, so the numbers cover the rows read.':''}{bigInfo.note?' '+bigInfo.note:''}{bigInfo.sheetsSkipped?` ${bigInfo.sheetsSkipped} more sheet(s) were not read.`:''}</div>}
    <details style={{marginTop:10}}><summary>Columns found ({prof.cols.length})</summary><div className="scroll" style={{maxHeight:260}}><table><thead><tr><th>Column</th><th>Looks like</th><th>Filled</th><th>Detail</th></tr></thead><tbody>{prof.cols.map(c=>(<tr key={c.name}><td>{c.name}</td><td>{kind[c.type]}</td><td>{Math.round(c.filled/prof.rows*100)}%</td><td className="msg">{c.type==='number'?`total ${num(c.sum)}, median ${num(c.median)}`:c.type==='date'?`${c.min} to ${c.max}`:c.type==='category'?c.distinct===1?"one value":`${c.distinct} labels`:c.type==='id'?'all different':c.type==='text'?`${c.distinct} different`:''}</td></tr>))}</tbody></table></div></details></div>}
  {prof&&prof.viz&&<Dashboard prof={prof} head={bigInfo?bigInfo.name:'pasted sheet'} aiDash={aiDash} onAiDash={()=>aiDash.run('dash',(bigInfo?bookText(bigInfo.sheets,4000):profileText(prof,'',4000))+'\n'+dashText(prof))}/>}
  {s&&<><div className="kpis"><Kpi v={inr(s.tot)} l="total"/><Kpi v={s.outliers.length} l="outliers"/><Kpi v={s.dups.length} l="duplicates"/><Kpi v={inr(s.pendAmt)} l="pending"/></div>
    <div className="card" style={{marginBottom:14}}><b>Spend readout (rules)</b><ul style={{margin:'8px 0 0',paddingLeft:18}}>{lines.map((l,i)=><li key={i}>{l}</li>)}</ul></div>
    <div className="grid" style={{gridTemplateColumns:'1fr 1fr'}}><div className="card"><b>By category</b><Bars items={s.cats}/></div><div className="card"><b>By month</b><Bars items={s.ms}/></div></div>
    <div className="card" style={{marginTop:14}}><b>Needs a look</b><table><thead><tr><th>Date</th><th>Category</th><th>Vendor</th><th>Amount</th><th>Flag</th></tr></thead><tbody>
      {s.outliers.map((x,i)=><tr key={'o'+i}><td>{x.d}</td><td>{x.c}</td><td>{x.v}</td><td>{inr(x.a)}</td><td><span className="pill w">Outlier</span></td></tr>)}
      {s.dups.map((x,i)=><tr key={'d'+i}><td>{x.d}</td><td>{x.c}</td><td>{x.v}</td><td>{inr(x.a)}</td><td><span className="pill w">Duplicate</span></td></tr>)}</tbody></table></div></>}
  {!prof&&!bad&&<div className="card" style={{color:'var(--mute)'}}>Upload a spreadsheet and it explains itself here. No mapping, no extra clicks.</div>}</div></div></>);
}
