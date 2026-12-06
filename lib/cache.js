// Browser-side cache of computed summaries (aggregates only: column names, counts, totals, chart buckets).
// Never holds rows or cell values. Keyed by account email + stored file id. Lives in this browser only.
const DB='ops-cache',ST='sum';
const open=()=>new Promise((res,rej)=>{if(typeof indexedDB==='undefined')return rej(new Error('no idb'));const q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore(ST);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
const run=async(mode,fn)=>{const db=await open();return new Promise((res,rej)=>{const t=db.transaction(ST,mode),s=t.objectStore(ST),r=fn(s);t.oncomplete=()=>{db.close();res(r&&r.result)};t.onerror=()=>{db.close();rej(t.error)}})};
const key=(u,id)=>`${u}|${id}`;
export const getSum=async(u,id)=>{try{return await run('readonly',s=>s.get(key(u,id)))||null}catch{return null}};
export const putSum=async(u,id,v)=>{try{const j=JSON.parse(JSON.stringify(v));if(JSON.stringify(j).length>4e6)return false;await run('readwrite',s=>s.put(j,key(u,id)));return true}catch{return false}};
export const delSum=async(u,id)=>{try{await run('readwrite',s=>s.delete(key(u,id)))}catch{}};
export const keepOnly=async(u,ids)=>{try{const ks=await run('readonly',s=>s.getAllKeys());const keep=new Set(ids.map(i=>key(u,i)));for(const k of ks||[])if(String(k).startsWith(u+'|')&&!keep.has(k))await run('readwrite',s=>s.delete(k))}catch{}};
export const listSums=async(u)=>{try{const ks=await run('readonly',s=>s.getAllKeys());return (ks||[]).filter(k=>String(k).startsWith(u+'|')).map(k=>String(k).slice(u.length+1))}catch{return []}};
