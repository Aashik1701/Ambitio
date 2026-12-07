'use client';
import {useState,useEffect,useCallback} from 'react';
import {getSession,setSession,getRunInputs,stashOpen,deleteRun,clearLocalRuns} from '../lib/history';
import {accountApi,downloadStored,stashFile} from '../lib/files';
import {ThemeToggle} from './Ui';
import {delSum,keepOnly} from '../lib/cache';
const TK={marketing:'mk',sales:'sl',hr:'hr',finance:'fn'};
const mb=n=>n>=1048576?(n/1048576).toFixed(n>=10485760?0:1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const when=d=>d?new Date(d).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
// Two-step confirm. Big actions also ask for the word DELETE.
function Danger({label,what,word,onGo,busy}){
  const [st,setSt]=useState(0),[t,setT]=useState('');
  if(!st)return <button className="g dg" onClick={()=>setSt(1)} disabled={busy}>{label}</button>;
  return(<div className="confirm" role="alertdialog" aria-label={label}><b>{what}</b>
    {word&&<><label>Type DELETE to confirm</label><input value={t} onChange={e=>setT(e.target.value)} autoComplete="off" aria-label="Type DELETE to confirm"/></>}
    <div><button className="g dg" disabled={busy||(word&&t!=='DELETE')} onClick={async()=>{await onGo();setSt(0);setT('')}}>{busy?'Deleting...':'Yes, delete'}</button><button className="g" onClick={()=>{setSt(0);setT('')}}>Cancel</button></div></div>);
}
export default function Profile({go,onSignOut,onSignIn}){
  const [sess,setSess]=useState(null),[d,setD]=useState(null),[err,setErr]=useState(''),[msg,setMsg]=useState(''),[busy,setBusy]=useState(''),[prog,setProg]=useState(null),[ready,setReady]=useState(false);
  const load=useCallback(async()=>{try{const j=await accountApi('/api/account');if(j.mode==='supabase'){setD(j);setErr('')}else setErr('Could not load your account right now.')}catch(e){setErr(e.message)}},[]);
  useEffect(()=>{const s=getSession();setSess(s);setReady(true);if(s)load()},[load]);
  if(!ready)return null;
  if(!sess)return(<><h2>Profile</h2><p className="lead">Sign in to keep files and saved runs in your own account, and to manage them here.</p>
    <div className="card" style={{maxWidth:520}}><p style={{margin:0}}>You are using Ops Desk as a guest. Your saved runs stay in this browser. Nothing is stored on a server.</p><button className="p" onClick={onSignIn}>Sign in or create an account</button>
    <div className="drow" style={{marginTop:12}}><span>Saved runs in this browser</span><Danger label="Clear guest data" what="Clear every saved run stored in this browser? This cannot be undone." onGo={async()=>{clearLocalRuns();go('ov')}}/></div></div>
    <div className="card" style={{maxWidth:520,marginTop:14}}><b>Appearance</b><div style={{marginTop:8}}><ThemeToggle/></div></div></>);
  const used=d?d.files.reduce((a,f)=>a+Number(f.size_bytes),0):0;
  const act=async(key,fn,ok)=>{setBusy(key);setMsg('');setErr('');try{const r=await fn();if(r&&r.error){setErr(r.error)}else{setMsg(ok(r))}}catch(e){setErr(e.message)}setBusy('');await load()};
  const delFile=f=>act('f'+f.id,async()=>{const r=await accountApi('/api/files?id='+f.id,{method:'DELETE'});if(!r.error)await delSum(sess.email,f.id);return r},r=>r.deleted?`Deleted ${f.name}.`:'That file was already gone.');
  const delRun=r=>act('r'+r.id,async()=>{const ok=await deleteRun(r);return ok?{}:{error:'Could not delete that run.'}},()=>'Run deleted.');
  const openRun=async r=>{const p=await getRunInputs(r);if(!p){setMsg('Inputs for that run were not stored.');return}stashOpen(r.tab,p);go(TK[r.tab])};
  const openFile=async f=>{setBusy('o'+f.id);setMsg('');setErr('');setProg({loaded:0,total:+f.size_bytes});try{const file=await downloadStored(f.id,x=>setProg(x));stashFile(file);setProg(null);setBusy('');go('fn')}catch(e){setProg(null);setErr('Could not open it: '+e.message);setBusy('')}};
  const wipe=scope=>act('w'+scope,async()=>{const r=await accountApi('/api/account',{method:'DELETE',body:JSON.stringify({scope})});if(!r.error&&(scope==='files'||scope==='all'||scope==='account'))await keepOnly(sess.email,[]);if(!r.error&&scope==='account'){setSession(null);sessionStorage.removeItem('ops-guest');onSignOut(true)}return r},r=>scope==='files'?`Deleted ${r.files} file${r.files===1?'':'s'}.`:scope==='runs'?`Deleted ${r.runs} saved run${r.runs===1?'':'s'}.`:`Deleted ${r.files} file${r.files===1?'':'s'} and ${r.runs} run${r.runs===1?'':'s'}.`);
  return(<><h2>Profile</h2><p className="lead">Your account, what is stored in it, and how to remove it.</p>
    {err&&<div className="note" role="alert" style={{borderColor:'var(--warn)',color:'var(--warn)',marginBottom:12}}>{err}</div>}{msg&&<div className="note" role="status" style={{marginBottom:12}}>{msg}</div>}
    <div className="pgrid">
      <div className="card"><h3 className="ph">Account</h3>
        <dl className="kv"><dt>Email</dt><dd>{sess.email}</dd><dt>Created</dt><dd>{d?when(d.created_at):'...'}</dd><dt>Last sign-in</dt><dd>{d?when(d.last_sign_in_at):'...'}</dd><dt>Storage used</dt><dd>{d?`${mb(used)} of 500 MB`:'...'}</dd><dt>Theme</dt><dd><ThemeToggle/></dd></dl>
        {d&&<div className="bg" style={{margin:'8px 0 4px'}} aria-hidden><div className="bar" style={{width:Math.min(100,used/524288000*100)+'%'}}/></div>}
        <div className="note">AI: Marketing, Sales and Finance can send typed text, column names or computed totals to an AI service to word the answer. Rows and cell values never leave your device or your stored file. HR uses no AI.</div>
        <button className="g" onClick={()=>onSignOut(false)}>Log out</button></div>
      <div className="card"><h3 className="ph">Stored files ({d?d.files.length:0})</h3>
        <div className="note" style={{marginTop:0}}>Files you upload in Finance while signed in are stored privately in your own account until you delete them. Only you can open them. Up to 500 MB per account. Big files are kept in parts of 40 MB and put back together when you open them.</div>
        {prog&&<progress style={{width:'100%',marginTop:8}} max={prog.total||1} value={prog.loaded||0} aria-label="Opening file"/>}
        {d&&(d.files.length?<table><tbody>{d.files.map(f=><tr key={f.id}><td>{f.name}<br/><small style={{color:'var(--mute)'}}>{when(f.created_at)}</small></td><td>{mb(Number(f.size_bytes))}</td><td style={{whiteSpace:'nowrap'}}><button className="g" disabled={!!busy} onClick={()=>openFile(f)}>Open</button><Danger label="Delete" what={`Delete ${f.name}? This removes the stored file for good.`} busy={busy==='f'+f.id} onGo={()=>delFile(f)}/></td></tr>)}</tbody></table>:<div className="note">No stored files yet.</div>)}</div>
      <div className="card"><h3 className="ph">Saved runs ({d?d.runs.length:0})</h3>
        {d&&(d.runs.length?<table><tbody>{d.runs.map(r=><tr key={r.id}><td><span className="pill g">{r.tab}</span></td><td>{r.title}<br/><small style={{color:'var(--mute)'}}>{when(r.created_at)}</small></td><td style={{whiteSpace:'nowrap'}}>{r.has_inputs&&<button className="g" disabled={!!busy} onClick={()=>openRun(r)}>Reopen</button>}<Danger label="Delete" what="Delete this saved run?" busy={busy==='r'+r.id} onGo={()=>delRun(r)}/></td></tr>)}</tbody></table>:<div className="note">No saved runs yet.</div>)}</div>
      <div className="card"><h3 className="ph">Delete your data</h3>
        <div className="note" style={{marginTop:0}}>These cannot be undone.</div>
        <div className="drow"><span>All stored files</span><Danger label="Delete all files" what="Delete every stored file?" busy={busy==='wfiles'} onGo={()=>wipe('files')}/></div>
        <div className="drow"><span>All saved runs</span><Danger label="Delete all runs" what="Delete every saved run?" busy={busy==='wruns'} onGo={()=>wipe('runs')}/></div>
        <div className="drow"><span>Files and runs</span><Danger label="Delete all my data" word what="Delete all stored files and saved runs? Your login stays." busy={busy==='wall'} onGo={()=>wipe('all')}/></div>
        <div className="drow"><span>Account and everything in it</span><Danger label="Delete my account" word what="Delete your account, files and runs for good? You will be signed out and cannot sign in again with this email." busy={busy==='waccount'} onGo={()=>wipe('account')}/></div></div>
    </div></>);
}
