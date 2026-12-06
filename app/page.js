'use client';
import {useState,useEffect} from 'react';
import Marketing from '../components/Marketing';
import Sales from '../components/Sales';
import Hr from '../components/Hr';
import Finance from '../components/Finance';
import Overview from '../components/Overview';
import Profile from '../components/Profile';
import AuthGate from '../components/AuthGate';
import {getSession,setSession} from '../lib/history';
import {ThemeToggle} from '../components/Ui';
const TABS=[['ov','Overview','All four at a glance',Overview],['mk','Marketing','Content ideas',Marketing],['sl','Sales','Lead follow-up',Sales],['hr','HR','Resume screening',Hr],['fn','Finance','Spreadsheet summary',Finance],['pf','Profile','Account and data',Profile]];
const ICONS={ov:'M3.5 3.5h7v7h-7zM13.5 3.5h7v4.5h-7zM13.5 11h7v9.5h-7zM3.5 13.5h7v7h-7z',mk:'M3.5 10.5l13-5.5v14l-13-5.5v-3zM7 13.5V19h3.2v-4.4M16.5 9.5c2 1 2 4 0 5',sl:'M4 19c0-3.2 2.6-5.2 5.2-5.2s5.2 2 5.2 5.2M9.2 4a3.1 3.1 0 110 6.2 3.1 3.1 0 010-6.2zM17 8.5h4M17 12.5h4',hr:'M3.5 4.5h17v13h-17zM8.5 9a2.2 2.2 0 104.4 0 2.2 2.2 0 00-4.4 0zM6 14.5c1-2 3-3 5.3-3s4.4 1 5.4 3',fn:'M4.5 20.5v-9M10 20.5v-15M15.5 20.5v-6.5M21 20.5H3',pf:'M12 12a3.8 3.8 0 100-7.6 3.8 3.8 0 000 7.6zM4.5 20c1-3.8 3.9-5.8 7.5-5.8s6.5 2 7.5 5.8'};
const Ico=({k})=>(<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[k]}/></svg>);
export default function Page(){
  const [t,setT]=useState('ov'),[ai,setAi]=useState(false),[sess,setSess]=useState(null),[gate,setGate]=useState('loading'),[avail,setAvail]=useState(false),[rec,setRec]=useState(null),[mini,setMini]=useState(false);
  useEffect(()=>{setMini(localStorage.getItem('ops-side')==='1')},[]);
  const toggleSide=()=>setMini(m=>{const n=!m;try{if(n)localStorage.setItem('ops-side','1');else localStorage.removeItem('ops-side')}catch{}return n});
  useEffect(()=>{const h=location.hash.slice(1);if(TABS.some(x=>x[0]===h))setT(h);fetch('/api/ai').then(r=>r.json()).then(j=>setAi(j.ai)).catch(()=>{});
    const hp=new URLSearchParams(location.hash.slice(1));if(hp.get('type')==='recovery'&&hp.get('access_token')){setRec({access_token:hp.get('access_token'),refresh_token:hp.get('refresh_token')||''});history.replaceState(null,'',location.pathname);setSess(null);setGate('gate');}else{const s=getSession();setSess(s);setGate(s||sessionStorage.getItem('ops-guest')?'app':'gate')}
    fetch('/api/auth').then(r=>r.json()).then(j=>setAvail(j.available)).catch(()=>{});
    const f=()=>setSess(getSession());window.addEventListener('ops-session',f);return()=>window.removeEventListener('ops-session',f)},[]);
  useEffect(()=>{if(gate!=='app')return;let n=0;const fix=()=>document.querySelectorAll('main label:not([for])').forEach(l=>{const c=l.nextElementSibling;if(c&&/^(INPUT|SELECT|TEXTAREA)$/.test(c.tagName)){if(!c.id)c.id='f'+(++n)+Math.random().toString(36).slice(2,6);l.htmlFor=c.id}});
    fix();const m=new MutationObserver(fix);const el=document.querySelector('main');if(el)m.observe(el,{childList:true,subtree:true});return()=>m.disconnect()},[gate,t]);
  const pick=k=>{setT(k);history.replaceState(null,'','#'+k);window.scrollTo(0,0)};
  if(gate==='loading')return null;
  if(gate==='gate')return <AuthGate recovery={rec} available={avail} onGuest={(signedIn)=>{if(!signedIn)sessionStorage.setItem('ops-guest','1');setSess(getSession());setGate('app')}}/>;
  const Cur=TABS.find(x=>x[0]===t),CurC=Cur[3];
  return(<div className={'shell'+(mini?' mini':'')}><aside><div className="brand">Ops Desk</div><div className="sub">for Ambitio</div><ThemeToggle/>
    <button type="button" className="sideb" aria-expanded={!mini} aria-label={mini?'Expand the sidebar':'Collapse the sidebar to icons'} title={mini?'Expand sidebar':'Collapse sidebar'} onClick={toggleSide}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={mini?'M9 5l7 7-7 7':'M15 5l-7 7 7 7'}/></svg></button>
    <nav className="navb" aria-label="Tools">{TABS.map(([k,n,s])=>(<button key={k} aria-current={t===k?'page':undefined} className={t===k?'on':''} onClick={()=>pick(k)} data-tip={n+' - '+s} aria-label={n+', '+s}><Ico k={k}/><span className="nl">{n}<small>{s}</small></span></button>))}</nav>
    <div className="mode" style={{marginBottom:10}}>{sess?<>Signed in as<br/><b>{sess.email}</b><br/><a href="#" onClick={e=>{e.preventDefault();setSession(null);sessionStorage.removeItem('ops-guest');setGate('gate')}}>Sign out</a></>:<>Guest mode<br/>{" "}<a href="#" onClick={e=>{e.preventDefault();sessionStorage.removeItem('ops-guest');setGate('gate')}}>Sign in or create account</a></>}</div>
    <div className="mode"><span className={'dot'+(ai?' on':'')}/>{ai?'AI polish: on':'AI polish: off (rules only)'}</div></aside>
    <main id="main" key={t}><div className="topbar"><span className="dots" aria-hidden="true"><i/><i/><i/></span>
      <button type="button" className="tb-btn" onClick={toggleSide} aria-label={mini?'Expand the sidebar':'Collapse the sidebar'}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
      <span className="tb-title">Ops Desk <b>{Cur[1]}</b></span><span style={{flex:1}}/>
      <ThemeToggle/>
      <button type="button" className="tb-btn tb-prof" onClick={()=>pick('pf')} aria-label="Open profile and account"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d={ICONS.pf}/></svg><span>{sess?sess.email:'Guest'}</span></button></div>
      <CurC go={pick} onSignIn={()=>{sessionStorage.removeItem('ops-guest');setGate('gate')}} onSignOut={()=>{setSession(null);sessionStorage.removeItem('ops-guest');setGate('gate')}}/></main></div>);
}
