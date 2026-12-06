'use client';
import {useState} from 'react';
import {authCall,setSession} from '../lib/history';
import {ThemeToggle} from './Ui';
export default function AuthGate({available,onGuest,recovery}){
  const [mode,setMode]=useState(recovery?'reset':'login'),[email,setEmail]=useState(''),[pw,setPw]=useState(''),[busy,setBusy]=useState(false),[err,setErr]=useState(''),[info,setInfo]=useState('');
  const submit=async e=>{e.preventDefault();setBusy(true);setErr('');setInfo('');
    try{const j=mode==='reset'?await authCall('reset','',pw,recovery.access_token):await authCall(mode==='forgot'?'recover':mode,email.trim(),pw);
      if(mode==='reset'&&j.ok){setSession({access_token:recovery.access_token,refresh_token:recovery.refresh_token,email:(()=>{try{return JSON.parse(atob(recovery.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).email||''}catch{return ''}})()});onGuest(true)}
      else if(j.access_token){setSession({access_token:j.access_token,refresh_token:j.refresh_token,email:j.email});onGuest(true)}
      else if(j.confirm)setInfo(j.message);else setErr(j.error||'Something went wrong')}
    catch{setErr('Could not reach the server.')}
    setBusy(false)};
  return(<div style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:20}}><ThemeToggle floating/>
    <div className="card" style={{width:'min(380px,100%)'}}>
      <div className="brand" style={{padding:0,fontSize:20}}>Ops Desk</div>
      <div className="sub" style={{padding:'0 0 14px'}}>Four small tools for Ambitio: marketing, sales, HR, finance.</div>
      <button className="p" style={{width:'100%',marginTop:0,padding:'11px 13px'}} onClick={()=>onGuest(false)}>Continue as guest</button>
      <div className="note" style={{marginTop:8}}>No sign-up needed. Everything works. Saved runs stay in this browser.</div>
      {recovery&&available&&<form onSubmit={submit} style={{marginTop:16}}><b>Choose a new password</b>
        <label>New password</label><input type="password" required minLength={6} value={pw} onChange={e=>setPw(e.target.value)} autoComplete="new-password"/>
        {err&&<div style={{color:'var(--warn)',marginTop:10,fontSize:13}}>{err}</div>}
        <button className="p" style={{width:'100%',marginTop:12}} disabled={busy}>{busy?'Please wait...':'Save new password'}</button></form>}
      {available&&!recovery&&<><div style={{display:'flex',alignItems:'center',gap:10,margin:'16px 0',color:'var(--mute)',fontSize:12}}><div style={{flex:1,height:1,background:'var(--line)'}}/>or {mode==='login'?'sign in':'create an account'}<div style={{flex:1,height:1,background:'var(--line)'}}/></div>
      <form onSubmit={submit}>
        <label>Email</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/>
        {mode!=='forgot'&&<><label>Password</label><input type="password" required minLength={6} value={pw} onChange={e=>setPw(e.target.value)} autoComplete={mode==='login'?'current-password':'new-password'}/></>}
        {err&&<div style={{color:'var(--warn)',marginTop:10,fontSize:13}}>{err}</div>}
        {info&&<div style={{color:'var(--acc)',marginTop:10,fontSize:13}}>{info}</div>}
        {mode==='forgot'&&<div className="note" style={{marginTop:10}}>Heads up: in this version the reset email may be delayed or may not arrive. If it does not, create a new account or continue as a guest.</div>}<button className="g" style={{width:'100%',marginTop:12}} disabled={busy}>{busy?'Please wait...':mode==='login'?'Sign in':mode==='forgot'?'Send reset link':'Create account'}</button>
      </form>
      <div className="note" style={{marginTop:10}}>{mode==='login'&&<><a href="#" onClick={e=>{e.preventDefault();setMode('forgot');setErr('');setInfo('')}}>Forgot password?</a> · </>}{mode==='forgot'&&<><a href="#" onClick={e=>{e.preventDefault();setMode('login');setErr('');setInfo('')}}>Back to sign in</a> · </>}{mode==='login'||mode==='forgot'?<>New here? <a href="#" onClick={e=>{e.preventDefault();setMode('signup');setErr('')}}>Create an account</a></>:<>Have an account? <a href="#" onClick={e=>{e.preventDefault();setMode('login');setErr('')}}>Sign in</a></>}. Signed-in runs are private to you and stored in Supabase.</div></>}
    </div></div>);
}
