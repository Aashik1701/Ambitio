// Browser side of stored files. Signed-in users only. Uses short-lived private links from /api/files.
import {getSession,setSession} from './history';
export const MAX_STORE=500*1048576;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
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
// Reserve space, then send the file in parts (each under the 50 MB object limit) straight to private storage.
// Each part is retried up to 3 times. If a part still fails, everything already uploaded is removed.
export async function uploadStored(file,onProgress){
  if(file.size>MAX_STORE)throw new Error('over the 500 MB storage limit');
  const j=await api('/api/files',{method:'POST',body:JSON.stringify({name:file.name,size:file.size})});
  if(j.mode!=='supabase'||!j.urls)throw new Error(j.message||j.error||'storage is not available right now');
  const C=j.chunk;let done=0;
  const put=(url,blob,base)=>new Promise((res,rej)=>{
    const x=new XMLHttpRequest();x.open('PUT',url);x.setRequestHeader('x-upsert','true');x.setRequestHeader('content-type','application/octet-stream');
    x.upload.onprogress=e=>onProgress&&onProgress({loaded:base+e.loaded,total:file.size,part:done+1,parts:j.urls.length});
    x.onload=()=>x.status<300?res():rej(new Error('upload failed ('+x.status+')'));
    x.onerror=()=>rej(new Error('network error during upload'));x.send(blob)});
  try{
    for(let i=0;i<j.urls.length;i++){
      const blob=file.slice(i*C,Math.min(file.size,(i+1)*C));let ok=false,last;
      for(let k=0;k<3&&!ok;k++){try{await put(j.urls[i],blob,i*C);ok=true}catch(e){last=e;await sleep(800*(k+1))}}
      if(!ok)throw last;done=i+1;
    }
  }catch(e){await api('/api/files?id='+j.id,{method:'DELETE'}).catch(()=>{});throw e}
  return j.id;
}
export async function downloadStored(id,onProgress){
  const j=await api('/api/files?id='+id);
  if(!j.urls)throw new Error(j.error||'could not prepare the download');
  const blobs=[];let got=0;const total=+j.size||0;
  for(const u of j.urls){
    const r=await fetch(u);if(!r.ok)throw new Error('download failed ('+r.status+')');
    const rd=r.body.getReader(),parts=[];
    for(;;){const {value,done}=await rd.read();if(done)break;parts.push(value);got+=value.length;onProgress&&onProgress({loaded:got,total})}
    blobs.push(new Blob(parts));
  }
  const f=new File(blobs,j.name);f.storedId=id;return f;
}
let stash=null;
export const stashFile=f=>{stash=f};
export const takeFile=()=>{const f=stash;stash=null;return f};
