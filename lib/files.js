// Browser side of stored files. Signed-in users only. Uses short-lived private links from /api/files.
import {getSession,setSession} from './history';
export const MAX_STORE=50*1048576;
async function api(url,init={}){
  let s=getSession();if(!s)throw new Error('Sign in to store files.');
  const go=()=>fetch(url,{...init,headers:{'content-type':'application/json',authorization:'Bearer '+getSession().access_token,...(init.headers||{})}}).then(r=>r.json());
  let j=await go();
  if(j.mode==='expired'&&s.refresh_token){
    const n=await fetch('/api/auth',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({mode:'refresh',refresh_token:s.refresh_token})}).then(r=>r.json());
    if(n.access_token){setSession({access_token:n.access_token,refresh_token:n.refresh_token,email:s.email});j=await go()}else{setSession(null);throw new Error('Your session expired. Sign in again.')}
  }
  return j;
}
export const accountApi=api;
// Reserve space, then send the file straight to private storage with a progress callback.
export async function uploadStored(file,onProgress){
  if(file.size>MAX_STORE)throw new Error('over the 50 MB free storage limit');
  const j=await api('/api/files',{method:'POST',body:JSON.stringify({name:file.name,size:file.size})});
  if(j.mode!=='supabase'||!j.url)throw new Error(j.message||j.error||'storage is not available right now');
  try{
    await new Promise((res,rej)=>{
      const x=new XMLHttpRequest();x.open('PUT',j.url);x.setRequestHeader('x-upsert','false');
      x.setRequestHeader('content-type',file.type||'application/octet-stream');
      x.upload.onprogress=e=>onProgress&&onProgress({loaded:e.loaded,total:e.total||file.size});
      x.onload=()=>x.status<300?res():rej(new Error('upload failed ('+x.status+')'));
      x.onerror=()=>rej(new Error('network error during upload'));x.send(file)});
  }catch(e){await api('/api/files?id='+j.id,{method:'DELETE'}).catch(()=>{});throw e}
  return j.id;
}
export async function downloadStored(id,onProgress){
  const j=await api('/api/files?id='+id);
  if(!j.url)throw new Error(j.error||'could not prepare the download');
  const r=await fetch(j.url);if(!r.ok)throw new Error('download failed ('+r.status+')');
  const total=+r.headers.get('content-length')||j.size||0,rd=r.body.getReader(),parts=[];let got=0;
  for(;;){const {value,done}=await rd.read();if(done)break;parts.push(value);got+=value.length;onProgress&&onProgress({loaded:got,total})}
  return new File(parts,j.name);
}
let stash=null;
export const stashFile=f=>{stash=f};
export const takeFile=()=>{const f=stash;stash=null;return f};
