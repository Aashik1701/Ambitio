// Quote-aware CSV parser (comma, semicolon or tab) plus column guessing.
export function parseCsv(text){
  const t=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
  if(!t)return [];
  const first=t.split('\n')[0];
  const d=[',',';','\t'].map(c=>[c,first.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;
    else if(c===d){row.push(f.trim());f=''}
    else if(c==='\n'){row.push(f.trim());rows.push(row);row=[];f=''}
    else f+=c}
  row.push(f.trim());rows.push(row);
  return rows.filter(r=>r.some(x=>x!==''));
}
export const headersOf=text=>{try{return (parseCsv(text)[0]||[])}catch{return[]}};
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
// fields: [{k, syn:[...]}]; returns {k: headerIndex or -1}
export function guessMap(headers,fields){
  const h=headers.map(norm),used=new Set(),map={};
  for(const f of fields){
    let ix=-1;
    for(const s of f.syn){const j=h.findIndex((x,i)=>!used.has(i)&&x===norm(s));if(j>=0){ix=j;break}}
    if(ix<0)for(const s of f.syn){const j=h.findIndex((x,i)=>!used.has(i)&&x.includes(norm(s)));if(j>=0){ix=j;break}}
    if(ix>=0)used.add(ix);map[f.k]=ix}
  return map;
}
export function toNumber(v){if(v==null)return NaN;let s=String(v).trim();const neg=/^\(.*\)$/.test(s)||/^-/.test(s);s=s.replace(/[^0-9.]/g,'');const n=parseFloat(s);return isNaN(n)?NaN:neg?-n:n}
export function toIsoDate(v){
  const s=String(v||'').trim();let m;
  if(m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  if(m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/))return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`; // day first
  const d=new Date(s);return isNaN(d)?'':d.toISOString().slice(0,10);
}
