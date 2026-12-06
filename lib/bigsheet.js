// Reads very large CSV and .xlsx files in your browser as a stream, a piece at a time, and feeds the profiler.
// Nothing is uploaded and the whole file is never held in memory as text.
import {makeProfiler} from './profile';
import {Inflate} from 'fflate';
const UA=typeof navigator!=='undefined'?navigator.userAgent||'':'';
export const isPhone=()=>/iPhone|iPad|iPod|Android|Mobile/i.test(UA);
export const browserLabel=()=>{
  const os=/iPhone/.test(UA)?'iPhone':/iPad/.test(UA)?'iPad':/Android/.test(UA)?'Android':/Windows/.test(UA)?'Windows':/Mac/.test(UA)?'Mac':/Linux/.test(UA)?'Linux':'this device';
  const br=/Edg\//.test(UA)?'Edge':/Chrome\//.test(UA)?'Chrome':/Firefox\//.test(UA)?'Firefox':/Safari\//.test(UA)?'Safari':'this browser';
  return br+' on '+os;
};
const CSV_ROW_CAP=20_000_000,XLSX_ROW_CAP=6_000_000;
const yieldUi=()=>new Promise(r=>setTimeout(r,0));
const isNumOnly=v=>/^-?[\d,.\s%]+$/.test(String(v).trim());
// Pick the header row from the first rows (skips title lines above the table).
function pickHeader(rows){
  const mx=Math.max(...rows.map(r=>r.filter(c=>String(c).trim()!=='').length),1);
  for(let i=0;i<rows.length;i++){const ne=rows[i].filter(c=>String(c).trim()!=='');if(ne.length>=Math.max(2,Math.ceil(mx*.6))&&!ne.some(isNumOnly))return i}
  return 0;
}
function sink(onSheetRows){
  let buf=[],pr=null,count=0;
  return{push(row){
    if(!pr){if(row.some(c=>String(c).trim()!==''))buf.push(row);if(buf.length>=30)start();return}
    pr.add(row);count++},
  end(){if(!pr&&buf.length)start();return pr?pr.finish():null},
  count:()=>count};
  function start(){const h=pickHeader(buf);pr=makeProfiler(buf[h]);for(let i=h+1;i<buf.length;i++){pr.add(buf[i]);count++}buf=[]}
}
// ---------- CSV ----------
export async function profileCsvStream(file,onProgress){
  const head=new Uint8Array(await file.slice(0,65536).arrayBuffer());let enc='utf-8';
  if(head[0]===0xFF&&head[1]===0xFE)enc='utf-16le';else if(head[0]===0xFE&&head[1]===0xFF)enc='utf-16be';
  else{try{new TextDecoder('utf-8',{fatal:true}).decode(head.subarray(0,head.length-4));}catch{enc='windows-1252'}}
  const dec=new TextDecoder(enc),rd=file.stream().getReader();
  const sk=sink();let first=true,d=',',re=null,f='',row=[],q=false,pend=false,read=0,rows=0,tail='',capped=false;
  for(;;){
    const {value,done}=await rd.read();
    let t=done?dec.decode():dec.decode(value,{stream:true});
    if(value)read+=value.length;
    if(first&&t){t=t.replace(/^\uFEFF/,'');const l=t.slice(0,4096).split(/\r?\n/)[0];d=[',',';','\t'].map(c=>[c,l.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];re=new RegExp('["\\n\\r'+(d==='\t'?'\\t':d)+']','g');first=false}
    if(re&&t){
      let i=0;
      while(i<t.length){
        if(pend){pend=false;if(t[i]==='"'){f+='"';i++;continue}q=false}
        if(q){const j=t.indexOf('"',i);if(j<0){f+=t.slice(i);i=t.length;break}f+=t.slice(i,j);i=j+1;if(i>=t.length){pend=true;break}if(t[i]==='"'){f+='"';i++}else q=false;continue}
        re.lastIndex=i;const m=re.exec(t);
        if(!m){f+=t.slice(i);i=t.length;break}
        f+=t.slice(i,m.index);const c=m[0];i=m.index+1;
        if(c==='"'){if(f==='')q=true;else f+='"'}
        else if(c===d){row.push(f.trim());f=''}
        else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i]==='\n')i++;row.push(f.trim());f='';if(row.length>1||row[0]!==''){sk.push(row);rows++}row=[]}
      }
    }
    if(rows>=CSV_ROW_CAP){capped=true;break}
    if(onProgress)onProgress({bytes:read,total:file.size,rows,sheet:''});
    await yieldUi();
    if(done)break;
  }
  if(!capped&&(f!==''||row.length)){row.push(f.trim());if(row.length>1||row[0]!==''){sk.push(row);rows++}}
  try{rd.cancel()}catch{}
  const p=sk.end();return{sheets:p?[{name:'',p}]:[],capped,rows}
}
// ---------- XLSX ----------
const dv=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
async function zipEntries(file){
  const tailLen=Math.min(file.size,70000),tail=new Uint8Array(await file.slice(file.size-tailLen).arrayBuffer()),v=dv(tail);
  let e=-1;for(let i=tail.length-22;i>=0;i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error('not a valid .xlsx');
  let cnt=v.getUint16(e+10,true),size=v.getUint32(e+12,true),off=v.getUint32(e+16,true);
  if(off===0xFFFFFFFF||cnt===0xFFFF)throw new Error('this .xlsx uses a zip format the browser reader does not support, save it again as a normal .xlsx or .csv');
  const cd=new Uint8Array(await file.slice(off,off+size).arrayBuffer()),c=dv(cd),dec=new TextDecoder(),out={};let p=0;
  for(let k=0;k<cnt;k++){if(c.getUint32(p,true)!==0x02014b50)break;
    const method=c.getUint16(p+10,true),cs=c.getUint32(p+20,true),us=c.getUint32(p+24,true),nl=c.getUint16(p+28,true),xl=c.getUint16(p+30,true),cl=c.getUint16(p+32,true),lo=c.getUint32(p+42,true),name=dec.decode(cd.subarray(p+46,p+46+nl));
    out[name]={method,cs,us,lo};p+=46+nl+xl+cl}
  return out;
}
// Chunked raw-deflate inflate for browsers without DecompressionStream (older Safari). Small heap: pieces in, pieces out.
function inflateFallback(raw){
  const inf=new Inflate();
  return new ReadableStream({
    async start(ctrl){
      inf.ondata=(chunk,fin)=>{ctrl.enqueue(chunk);if(fin)ctrl.close()};
      const r=raw.getReader();
      try{for(;;){const {value,done}=await r.read();if(value)inf.push(value,done);else if(done)inf.push(new Uint8Array(0),true);if(done)break}}catch(e){ctrl.error(e)}
    },
    cancel(){try{inf.push(new Uint8Array(0),true)}catch{}}
  });
}
async function entryStream(file,en){
  const lh=dv(new Uint8Array(await file.slice(en.lo,en.lo+30).arrayBuffer())),start=en.lo+30+lh.getUint16(26,true)+lh.getUint16(28,true);
  let s=file.slice(start,start+en.cs).stream();
  if(en.method===8){s=typeof DecompressionStream!=='undefined'?s.pipeThrough(new DecompressionStream('deflate-raw')):inflateFallback(s)}
  else if(en.method!==0)throw new Error('unsupported compression in this .xlsx');
  return s.pipeThrough(new TextDecoderStream());
}
async function readAll(file,en){const r=(await entryStream(file,en)).getReader();let t='';for(;;){const {value,done}=await r.read();if(done)break;t+=value}return t}
const ent=s=>s.indexOf('&')<0?s:s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi,(m,g)=>g[0]==='#'?String.fromCodePoint(g[1].toLowerCase()==='x'?parseInt(g.slice(2),16):+g.slice(1)):({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[g.toLowerCase()]);
const colIdx=r=>{let n=0;for(let i=0;i<r.length;i++){const c=r.charCodeAt(i);if(c<65||c>90)break;n=n*26+c-64}return n-1};
const DATE_IDS=new Set([14,15,16,17,18,19,20,21,22,45,46,47]);
const serialIso=n=>{const d=new Date(Date.UTC(1899,11,30)+Math.floor(n)*86400000);return isNaN(d)?'':d.toISOString().slice(0,10)};
export async function profileXlsxStream(file,onProgress){
  const diag={kind:'xlsx',bytes:file.size,entries:[],sheets:[],error:'',stage:'starting',browser:browserLabel(),phone:isPhone()};
  try{return await xlsxInner(file,onProgress,diag)}catch(e){diag.error=String(e&&e.message||e).slice(0,200);e.diag=diag;throw e}
}
// Structure only: names, sizes, row counts and the kind of each cell (blank, number, text). Never cell values.
const cellKind=v=>{const t=String(v).trim();return t===''?'blank':isNumOnly(t)?'number':'text'+(t.length>40?'>40':'')};
async function xlsxInner(file,onProgress,diag){
  diag.stage='reading the zip contents';const Z=await zipEntries(file);diag.entries=Object.entries(Z).map(([k,v])=>[k,v.cs,v.us,v.method]).slice(0,60);
  if(!Z['xl/workbook.xml'])throw new Error('not a valid .xlsx (no xl/workbook.xml)');
  diag.stage='reading the workbook';const wb=(await readAll(file,Z['xl/workbook.xml'])).replace(/<(\w+):sheet\b/g,'<sheet'),rels=Z['xl/_rels/workbook.xml.rels']?await readAll(file,Z['xl/_rels/workbook.xml.rels']):'';
  const relMap={};for(const m of rels.matchAll(/<Relationship\b[^>]*>/g)){const id=/\bId="([^"]*)"/.exec(m[0]),tg=/\bTarget="([^"]*)"/.exec(m[0]);if(id&&tg)relMap[id[1]]=tg[1].replace(/^\//,'').replace(/^(?!xl\/)/,'xl/')}
  const sheets=[...wb.matchAll(/<sheet\b[^>]*>/g)].map(m=>{const n=/\bname="([^"]*)"/.exec(m[0]),r=/\br:id="([^"]*)"/.exec(m[0])||/\bid="([^"]*)"/.exec(m[0]);return{name:n?ent(n[1]):'Sheet',path:r?relMap[r[1]]:null,hidden:/\bstate="(hidden|veryHidden)"/.test(m[0])}}).filter(s=>{const ok=s.path&&Z[s.path];if(!ok)diag.sheets.push({name:s.name,path:s.path||null,missing:true});return ok});
  if(!sheets.length){for(const k of Object.keys(Z).filter(k=>/^xl\/worksheets\/[^/]+\.xml$/i.test(k)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})))sheets.push({name:k.split('/').pop().replace(/\.xml$/i,''),path:k});diag.fallbackSheets=sheets.length}
  // date styles
  const dateXf=new Set();
  diag.stage='reading the styles';if(Z['xl/styles.xml']){const st=await readAll(file,Z['xl/styles.xml']),fm={};for(const m of st.matchAll(/<numFmt\b[^>]*>/g)){const i=/numFmtId="(\d+)"/.exec(m[0]),c=/formatCode="([^"]*)"/.exec(m[0]);if(i&&c)fm[i[1]]=ent(c[1])}
    const cx=/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(st);if(cx){let k=0;for(const m of cx[1].matchAll(/<xf\b[^>]*?(\/>|>)/g)){const i=/numFmtId="(\d+)"/.exec(m[0]),id=i?+i[1]:0;const code=fm[id]||'';if(DATE_IDS.has(id)||(code&&/[dmy]/i.test(code.replace(/\[[^\]]*\]|"[^"]*"|\\./g,''))&&!/[#0]/.test(code.replace(/\[[^\]]*\]|"[^"]*"|\\./g,''))))dateXf.add(k);k++}}}
  // shared strings, streamed
  const strs=[];let sstNote='';
  if(Z['xl/sharedStrings.xml']){diag.stage='reading shared text values';
    const r=(await entryStream(file,Z['xl/sharedStrings.xml'])).getReader();let b='',sp=null;
    for(;;){const {value,done}=await r.read();if(value){let v=value;if(sp===null){const m=/<(\w+):(sst|si)\b/.exec(v);sp=m?m[1]:''}if(sp)v=v.split('<'+sp+':').join('<').split('</'+sp+':').join('</');b+=v}let i;
      for(;;){const s=b.indexOf('<si',0);if(s<0){b=b.slice(-3);break}const e=b.indexOf('</si>',s);if(e<0){b=b.slice(s);break}
        const seg=b.slice(s,e);let t='';for(const m of seg.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g))t+=m[1];
        const cap=isPhone()?1_000_000:5_000_000;if(strs.length<cap)strs.push(ent(t));else sstNote='This workbook has more than '+(cap/1_000_000)+' million distinct text values, so some text columns may be incomplete.';
        b=b.slice(e+5)}
      if(onProgress&&strs.length%50000<5)onProgress({phase:'strings',n:strs.length});
      await yieldUi();if(done)break}
  }
  const out=[];let total=0,capped=false;const toRead=sheets.slice(0,8);
  const bytesAll=toRead.reduce((a,s)=>a+Z[s.path].cs,0)||1;let doneBytes=0;
  for(let si=0;si<toRead.length;si++){
    const sh=toRead[si],sk=sink();let rowsSheet=0;diag.stage='unpacking sheet "'+sh.name+'"';const dg={name:sh.name,path:sh.path,rows:0,firstRows:[],maxCols:0,usedProfile:false};diag.sheets.push(dg);
    const r=(await entryStream(file,Z[sh.path])).getReader();diag.stage='reading rows of sheet "'+sh.name+'"';let b='',cs=0,pfx=null;
    for(;;){
      const {value,done}=await r.read();if(value){let v=value;if(pfx===null){const m=/<(\w+):(worksheet|sheetData)\b/.exec(v);pfx=m?m[1]:''}if(pfx)v=v.split('<'+pfx+':').join('<').split('</'+pfx+':').join('</');b+=v;cs+=value.length}
      for(;;){
        const s=b.indexOf('<row');if(s<0){b=b.length>20?b.slice(-20):b;break}
        const e=b.indexOf('</row>',s);const selfEnd=b.indexOf('/>',s);const gt=b.indexOf('>',s);
        if(gt>0&&b[gt-1]==='/'&&(e<0||gt<e)){b=b.slice(gt+1);continue}
        if(e<0){b=b.slice(s);break}
        const seg=b.slice(gt+1,e);const row=[];
        for(const m of seg.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
          const at=m[1],body=m[2];if(body==null)continue;
          const rf=/\br="([A-Z]+)\d+"/.exec(at),ci=rf?colIdx(rf[1]):row.length;if(ci>16383)continue;
          const t=/\bt="(\w+)"/.exec(at),sx=/\bs="(\d+)"/.exec(at);let v='';
          if(t&&t[1]==='inlineStr'){const x=[...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(y=>y[1]).join('');v=ent(x)}
          else{const x=/<v>([\s\S]*?)<\/v>/.exec(body);if(x){const raw=x[1];
            if(t&&t[1]==='s')v=strs[+raw]??'';else if(t&&(t[1]==='str'||t[1]==='e'))v=ent(raw);else if(t&&t[1]==='b')v=raw==='1'?'TRUE':'FALSE';
            else if(sx&&dateXf.has(+sx[1])){const n=parseFloat(raw);v=isNaN(n)?raw:serialIso(n)}else v=raw}}
          while(row.length<ci)row.push('');row[ci]=v}
        sk.push(row);rowsSheet++;dg.rows=rowsSheet;if(row.length>dg.maxCols)dg.maxCols=row.length;if(dg.firstRows.length<6)dg.firstRows.push(row.slice(0,16).map(cellKind));b=b.slice(e+6);
        if(rowsSheet%20000===0&&onProgress)onProgress({bytes:doneBytes+cs,total:bytesAll,rows:total+rowsSheet,sheet:sh.name,sheetNo:si+1,sheets:toRead.length});
        if(total+rowsSheet>=XLSX_ROW_CAP){capped=true;break}
      }
      if(capped)break;
      await yieldUi();if(done)break}
    try{r.cancel()}catch{}
    doneBytes+=Z[sh.path].cs;total+=rowsSheet;
    const p=sk.end();dg.usedProfile=!!(p&&p.rows>0);if(p&&p.rows>0)out.push({name:sh.name,p});
    if(capped)break;
  }
  diag.stage='finished';diag.sharedStrings=strs.length;diag.cellsStyleDates=dateXf.size;
  return{diag,sheets:out,capped,rows:total,note:sstNote,sheetsSkipped:Math.max(0,sheets.length-8)};
}
export async function profileBig(file,onProgress){
  if(/\.xlsx$/i.test(file.name))return profileXlsxStream(file,onProgress);
  if(/\.xls$/i.test(file.name))throw new Error('old .xls not supported, save as .xlsx or .csv');
  return profileCsvStream(file,onProgress);
}
