const KEY='ops-desk-runs',SK='ops-desk-session';
const local=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return[]}};
export const getSession=()=>{try{return JSON.parse(localStorage.getItem(SK)||'null')}catch{return null}};
export const setSession=s=>{s?localStorage.setItem(SK,JSON.stringify(s)):localStorage.removeItem(SK);window.dispatchEvent(new Event('ops-session'))};
async function call(url,init,s){return fetch(url,{...init,headers:{'content-type':'application/json',...(s?{authorization:'Bearer '+s.access_token}:{})}})}
async function withRefresh(fn){
  let s=getSession();let j=await fn(s);
  if(s&&j.mode==='expired'&&s.refresh_token){
    const r=await fetch('/api/auth',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({mode:'refresh',refresh_token:s.refresh_token})});
    const n=await r.json();
    if(n.access_token){s={access_token:n.access_token,refresh_token:n.refresh_token,email:s.email};setSession(s);j=await fn(s)}else setSession(null);
  }
  return j;
}
export async function saveRun(run){
  let mode='local';const big=run.payload&&JSON.stringify(run.payload).length>150000;
  const r={...run};if(big)delete r.payload;
  // Guests never post run data anywhere: their saves stay in this browser's localStorage.
  if(getSession()){
    try{const j=await withRefresh(async s=>(await call('/api/history',{method:'POST',body:JSON.stringify(r)},s)).json());mode=j.mode||'local'}catch{}
  }
  if(mode!=='supabase'){
    const row={...r,has_inputs:!!r.payload,created_at:new Date().toISOString(),id:'l'+Date.now()};
    try{localStorage.setItem(KEY,JSON.stringify([row,...local()].slice(0,20)))}
    catch{delete row.payload;row.has_inputs=false;try{localStorage.setItem(KEY,JSON.stringify([row,...local()].slice(0,20)))}catch{}}
  }
  return {mode,inputs:!!r.payload&&!big?true:false,big};
}
export async function listRuns(){
  try{const j=await withRefresh(async s=>(await call('/api/history',{},s)).json());if(j.mode==='supabase')return{mode:'supabase',runs:j.runs}}catch{}
  return{mode:'local',runs:local().map(({payload,...r})=>r)};
}
export async function getRunInputs(run){
  if(String(run.id).startsWith('l'))return local().find(x=>x.id===run.id)?.payload||null;
  const j=await withRefresh(async s=>(await call('/api/history?id='+run.id,{},s)).json());return j.payload||null;
}
export async function deleteRun(run){
  if(String(run.id).startsWith('l')){localStorage.setItem(KEY,JSON.stringify(local().filter(x=>x.id!==run.id)));return true}
  const j=await withRefresh(async s=>(await call('/api/history?id='+run.id,{method:'DELETE'},s)).json());return j.mode==='supabase'&&j.deleted>0;
}
export const clearLocalRuns=()=>{localStorage.removeItem(KEY);window.dispatchEvent(new Event('ops-session'))};
export const stashOpen=(tab,payload)=>sessionStorage.setItem('ops-open',JSON.stringify({tab,payload}));
export function takeOpen(tab){try{const o=JSON.parse(sessionStorage.getItem('ops-open')||'null');if(o&&o.tab===tab){sessionStorage.removeItem('ops-open');return o.payload}}catch{}return null}
export async function authCall(mode,email,password,access_token){
  const r=await fetch('/api/auth',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({mode,email,password,access_token})});
  return r.json();
}
