export const inr = n => 'Rs ' + Math.round(n).toLocaleString('en-IN');
export function parseCsv(t){return t.trim().split(/\r?\n/).map(l=>l.split(',').map(x=>x.trim()))}
export function downloadCsv(name, rows){
  const b=new Blob([rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n')],{type:'text/csv'});
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();
}
export function rng(seed){let s=seed;return()=>(s=(s*16807)%2147483647)/2147483647}
