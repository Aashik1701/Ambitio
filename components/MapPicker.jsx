'use client';
import {useEffect,useMemo,useState} from 'react';
import {headersOf,guessMap,alignHeader} from '../lib/csv';
export function useMapping(text,fields){
  const t=useMemo(()=>alignHeader(text,fields),[text]);
  const headers=useMemo(()=>headersOf(t),[t]);
  const [over,setOver]=useState({});
  useEffect(()=>setOver({}),[headers.join('|')]);
  const map={...guessMap(headers,fields),...over};
  return {text:t,headers,map,set:(k,v)=>setOver(o=>({...o,[k]:v}))};
}
export function MapPicker({fields,m}){
  if(!m.headers.length)return null;
  const miss=fields.filter(f=>f.req&&(m.map[f.k]??-1)<0);
  return(<div style={{marginTop:10}}><label>Column mapping (auto-detected, change if wrong)</label>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'6px 10px'}}>
    {fields.map(f=>(<div key={f.k}><small style={{color:'var(--mute)'}}>{f.label}{f.req?' *':''}</small>
      <select aria-label={"Column for "+f.label} value={m.map[f.k]??-1} onChange={e=>m.set(f.k,+e.target.value)}><option value={-1}>(none)</option>{m.headers.map((h,i)=><option key={i} value={i}>{h}</option>)}</select></div>))}
    </div>
    {miss.length>0&&<div style={{color:'var(--warn)',fontSize:13,marginTop:6}}>Pick a column for: {miss.map(f=>f.label).join(', ')}.</div>}</div>);
}
