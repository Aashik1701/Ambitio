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
export default function Page(){
  const [t,setT]=useState('ov'),[ai,setAi]=useState(false),[sess,setSess]=useState(null),[gate,setGate]=useState('loading'),[avail,setAvail]=useState(false),[rec,setRec]=useState(null);
  useEffect(()=>{const h=location.hash.slice(1);if(TABS.some(x=>x[0]===h))setT(h);fetch('/api/ai').then(r=>r.json()).then(j=>setAi(j.ai)).catch(()=>{});
    const hp=new URLSearchParams(location.hash.slice(1));if(hp.get('type')==='recovery'&&hp.get('access_token')){setRec({access_token:hp.get('access_token'),refresh_token:hp.get('refresh_token')||''});history.replaceState(null,'',location.pathname);setSess(null);setGate('gate');}else{const s=getSession();setSess(s);setGate(s||sessionStorage.getItem('ops-guest')?'app':'gate')}
    fetch('/api/auth').then(r=>r.json()).then(j=>setAvail(j.available)).catch(()=>{});
    const f=()=>setSess(getSession());window.addEventListener('ops-session',f);return()=>window.removeEventListener('ops-session',f)},[]);
  useEffect(()=>{if(gate!=='app')return;let n=0;const fix=()=>document.querySelectorAll('main label:not([for])').forEach(l=>{const c=l.nextElementSibling;if(c&&/^(INPUT|SELECT|TEXTAREA)$/.test(c.tagName)){if(!c.id)c.id='f'+(++n)+Math.random().toString(36).slice(2,6);l.htmlFor=c.id}});
    fix();const m=new MutationObserver(fix);const el=document.querySelector('main');if(el)m.observe(el,{childList:true,subtree:true});return()=>m.disconnect()},[gate,t]);
  const pick=k=>{setT(k);history.replaceState(null,'','#'+k);window.scrollTo(0,0)};
  if(gate==='loading')return null;
  if(gate==='gate')return <AuthGate recovery={rec} available={avail} onGuest={(signedIn)=>{if(!signedIn)sessionStorage.setItem('ops-guest','1');setSess(getSession());setGate('app')}}/>;
  const Cur=TABS.find(x=>x[0]===t)[3];
  return(<div className="shell"><aside><div className="brand">Ops Desk</div><div className="sub">for Ambitio</div><ThemeToggle/>
    <nav className="navb" aria-label="Tools">{TABS.map(([k,n,s])=>(<button key={k} aria-current={t===k?'page':undefined} className={t===k?'on':''} onClick={()=>pick(k)}>{n}<small>{s}</small></button>))}</nav>
    <div className="mode" style={{marginBottom:10}}>{sess?<>Signed in as<br/><b>{sess.email}</b><br/><a href="#" onClick={e=>{e.preventDefault();setSession(null);sessionStorage.removeItem('ops-guest');setGate('gate')}}>Sign out</a></>:<>Guest mode<br/><a href="#" onClick={e=>{e.preventDefault();sessionStorage.removeItem('ops-guest');setGate('gate')}}>Sign in or create account</a></>}</div>
    <div className="mode"><span className={'dot'+(ai?' on':'')}/>{ai?'AI polish: on':'AI polish: off (rules only)'}</div></aside>
    <main id="main" key={t}><Cur go={pick} onSignIn={()=>{sessionStorage.removeItem('ops-guest');setGate('gate')}} onSignOut={()=>{setSession(null);sessionStorage.removeItem('ops-guest');setGate('gate')}}/></main></div>);
}
