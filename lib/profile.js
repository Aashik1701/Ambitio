// Understands any spreadsheet from the file itself: column types, size, period, totals, blanks, duplicates.
// Runs in the browser. The text sent to AI (profileText) holds column names and computed numbers only, never cell values.
import {parseCsv,toNumber,toIsoDate} from './csv';
const fmt=n=>Math.abs(n)>=1e7?(n/1e7).toFixed(2)+' crore':Math.abs(n)>=1e5?(n/1e5).toFixed(2)+' lakh':Math.round(n*100)/100===Math.round(n)?String(Math.round(n)):n.toFixed(2);
export const num=fmt;
const NUM=/^\(?\s*-?\s*(₹|rs\.?|inr|\$|€|£)?\s*-?\s*(\d{1,3}(,\d{2,3})+|\d+)(\.\d+)?\s*\)?\s*(cr|dr|%)?$/i;
const isoOk=x=>/^\d{4}-\d{2}-\d{2}/.test(x||'');
const MON=/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d/i;
const dateOf=v=>{try{const t=String(v||'').trim();return /\d/.test(t)&&!/^-?[\d,.]+$/.test(t)&&(/^\d/.test(t)||MON.test(t))&&t.length<=40?toIsoDate(t):''}catch{return''}};
// Incremental profiler: feed rows one at a time, so a sheet of millions of rows never has to sit in memory.
export function makeProfiler(head0,{dupCap=300000,distinctCap=60000,sampleCap=20000}={}){
  const head=head0.map((h,i)=>String(h).trim()||'Column '+(i+1)).slice(0,60),extra=Math.max(0,head0.length-60);
  const C=head.map(()=>({filled:0,probe:0,pn:0,pd:0,mode:'',num:0,sum:0,min:Infinity,max:-Infinity,neg:0,zero:0,ints:true,sample:[],seen:0,dn:0,dmin:'',dmax:'',dist:new Set(),capped:false,freq:new Map(),len:0}));
  let n=0,dupRows=0,dupChecked=true;const seen=new Set();
  // ---- viz aggregates: decided once 1000 rows show the column kinds, first rows replayed. Local only, never sent to AI with labels.
  let decided=false,pre=[];const V={dateIdx:-1,numIdxs:[],catIdxs:[],months:new Map(),days:new Map(),daysCapped:false,weekday:[0,0,0,0,0,0,0],wdMo:new Map(),moCat:new Map(),corr:null,scatter:[],scSeen:0,extremes:[]};
  const decide=()=>{decided=true;for(const c of C)if(c.mode===''&&c.probe>0)c.mode=c.pn/c.probe>=.85?'num':c.pd/c.probe>=.85?'date':'cat';
    V.dateIdx=C.findIndex(c=>c.mode==='date');V.numIdxs=C.map((c,i)=>[c,i]).filter(([c])=>c.mode==='num').slice(0,6).map(([,i])=>i);
    V.catIdxs=C.map((c,i)=>[c,i]).filter(([c])=>c.mode==='cat'&&c.dist.size>1&&c.dist.size<=200).slice(0,3).map(([,i])=>i);
    const k=V.numIdxs.length;V.corr=k>=2?{n:0,sx:new Float64Array(k),sxx:new Float64Array(k),sxy:new Float64Array(k*(k-1)/2)}:null;
    for(const r of pre)aggRow(r);pre=[]};
  const aggRow=row=>{
    if(V.dateIdx>=0){const d=dateOf(row[V.dateIdx]);if(isoOk(d)){const e=d.slice(0,10),mo=e.slice(0,7);
      const m=V.months.get(mo)||{c:0,s:0};m.c++;if(V.numIdxs.length){const x=toNumber(row[V.numIdxs[0]]);if(!isNaN(x))m.s+=x}V.months.set(mo,m);
      if(!V.daysCapped){if(!V.days.has(e)&&V.days.size>=400)V.daysCapped=true;else V.days.set(e,(V.days.get(e)||0)+1)}
      const wd=new Date(e+'T00:00:00Z').getUTCDay();V.weekday[wd]++;
      const wa=V.wdMo.get(mo)||[0,0,0,0,0,0,0];wa[wd]++;V.wdMo.set(mo,wa);
      if(V.catIdxs.length){const lab=String(row[V.catIdxs[0]]??'').trim().slice(0,60);if(lab){const mm=V.moCat.get(mo)||new Map();mm.set(lab,(mm.get(lab)||0)+1);V.moCat.set(mo,mm)}}}}
    if(V.numIdxs.length){const vals=V.numIdxs.map(i=>toNumber(row[i]));
      if(!isNaN(vals[0])){V.scSeen++;if(V.scatter.length<1500)V.scatter.push([vals[0],isNaN(vals[1])?0:vals[1]]);else{const j=Math.floor(Math.random()*V.scSeen);if(j<1500)V.scatter[j]=[vals[0],isNaN(vals[1])?0:vals[1]]}
        const a=Math.abs(vals[0]);if(V.extremes.length<5||a>V.extremes[0][0]){V.extremes.push([a,row.slice(0,20).map(x=>String(x).slice(0,60))]);V.extremes.sort((x,y)=>x[0]-y[0]);if(V.extremes.length>5)V.extremes.shift()}}
      if(V.corr&&vals.every(x=>!isNaN(x))){const co=V.corr;co.n++;let p=0;for(let i=0;i<vals.length;i++){co.sx[i]+=vals[i];co.sxx[i]+=vals[i]*vals[i];for(let j=i+1;j<vals.length;j++)co.sxy[p++]+=vals[i]*vals[j]}}}
  };
  const add=row=>{n++;
    if(!decided){if(n<=1000)pre.push(row.slice(0,60));if(n>=1000)decide()}else aggRow(row);
    if(dupChecked){const k=row.join('\u0001');if(seen.has(k))dupRows++;else if(seen.size<dupCap)seen.add(k);else dupChecked=false}
    for(let i=0;i<C.length;i++){const raw=row[i],v=raw==null?'':String(raw).trim();if(v==='')continue;const c=C[i];c.filled++;
      if(c.dist.size<distinctCap)c.dist.add(v);else if(!c.dist.has(v))c.capped=true;
      if(c.freq.size<distinctCap||c.freq.has(v))c.freq.set(v,(c.freq.get(v)||0)+1);
      c.len+=v.length;
      if(c.mode===''){c.probe++;if(NUM.test(v))c.pn++;else if(isoOk(dateOf(v)))c.pd++;if(c.probe>=1000){c.mode=c.pn/c.probe>=.85?'num':c.pd/c.probe>=.85?'date':'cat'}}
      const doNum=c.mode==='num'||c.mode==='',doDate=c.mode==='date'||c.mode==='';
      if(doNum&&NUM.test(v)){const x=toNumber(v);if(!isNaN(x)){c.num++;c.sum+=x;if(x<c.min)c.min=x;if(x>c.max)c.max=x;if(x<0)c.neg++;if(x===0)c.zero++;if(!Number.isInteger(x))c.ints=false;
        c.seen++;if(c.sample.length<sampleCap)c.sample.push(x);else{const j=Math.floor(Math.random()*c.seen);if(j<sampleCap)c.sample[j]=x}}}
      else if(doDate&&c.mode!=='num'){const d=dateOf(v);if(isoOk(d)){const e=d.slice(0,10);c.dn++;if(!c.dmin||e<c.dmin)c.dmin=e;if(e>c.dmax)c.dmax=e}}
    }};
  const finish=()=>{
    const cols=head.map((name,i)=>{const c=C[i],filled=c.filled,o={name,filled,blank:n-filled,distinct:c.dist.size,type:'empty'};if(c.capped)o.manyDistinct=true;if(!filled)return o;
      if(c.dn/filled>=.85){o.type='date';o.min=c.dmin;o.max=c.dmax;return o}
      if(c.num/filled>=.85&&!(c.dist.size===filled&&filled>20&&c.ints&&/id|no\.?$|number|ref|code/i.test(name))){
        const s=[...c.sample].sort((a,b)=>a-b);Object.assign(o,{type:'number',sum:c.sum,min:c.min,max:c.max,mean:c.sum/c.num,median:s[Math.floor(s.length/2)],neg:c.neg,zero:c.zero});return o}
      const top=Math.max(...c.freq.values());o.topShare=Math.round(top/filled*100);o.avgLen=Math.round(c.len/filled);
      o.type=!c.capped&&c.dist.size===filled&&filled>5?'id':(!c.capped&&c.dist.size<=Math.max(12,filled*.2))?'category':'text';return o});
    const dc=cols.filter(c=>c.type==='date'),span=dc.length?{min:dc.map(c=>c.min).sort()[0],max:dc.map(c=>c.max).sort().at(-1)}:null;
    if(!decided)decide();
    const viz={};
    if(V.dateIdx>=0&&V.months.size){viz.dateCol=head[V.dateIdx];
      viz.months=[...V.months.entries()].sort((a,b)=>a[0]<b[0]?-1:1).map(([k,v])=>({k,c:v.c,s:Math.round(v.s*100)/100}));
      if(!V.daysCapped&&V.days.size>1&&V.days.size<=62)viz.days=[...V.days.entries()].sort((a,b)=>a[0]<b[0]?-1:1).map(([k,c])=>({k,c}));
      viz.weekday=V.weekday.slice();
      if(V.wdMo.size>1)viz.wdMo=[...V.wdMo.entries()].sort((a,b)=>a[0]<b[0]?-1:1).map(([k,d])=>({k,d}));
      if(V.moCat.size>1){const tot=new Map();for(const mm of V.moCat.values())for(const [l,c] of mm)tot.set(l,(tot.get(l)||0)+c);
        const labels=[...tot.entries()].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([l])=>l),keep=new Set(labels);
        viz.stack={name:head[V.catIdxs[0]],labels,months:[...V.moCat.entries()].sort((a,b)=>a[0]<b[0]?-1:1).map(([k,mm])=>{let other=0;for(const [l,c] of mm)if(!keep.has(l))other+=c;return{k,vals:labels.map(l=>mm.get(l)||0),other}})}}}
    if(V.numIdxs.length){viz.numCols=V.numIdxs.slice(0,3).map(i=>{const c=C[i],s=[...c.sample].sort((a,b)=>a-b),q=p=>s[Math.min(s.length-1,Math.floor(p*s.length))];
        const q1=q(.25),q3=q(.75),iqr=q3-q1,fence=q3+1.5*iqr,over=s.filter(x=>x>fence).length;
        const bins=12,lo=s[0],hi=s[s.length-1],w=(hi-lo)/bins||1,counts=new Array(bins).fill(0);for(const x of s)counts[Math.min(bins-1,Math.floor((x-lo)/w))]++;
        return{name:head[i],min:s[0],q1,median:q(.5),q3,max:hi,fence,overShare:s.length?Math.round(over/s.length*1000)/10:0,hist:{lo,w,counts}}});
      if(V.corr&&V.corr.n>1){const co=V.corr,k=V.numIdxs.length,m=[];let p=0;
        for(let i=0;i<k;i++){m[i]=[];for(let j=0;j<k;j++){if(i===j){m[i][j]=1;continue}const ii=Math.min(i,j),jj=Math.max(i,j),off=ii*(2*k-ii-1)/2+(jj-ii-1);
          const cov=co.sxy[off]-co.sx[ii]*co.sx[jj]/co.n,vx=co.sxx[ii]-co.sx[ii]*co.sx[ii]/co.n,vy=co.sxx[jj]-co.sx[jj]*co.sx[jj]/co.n;
          m[i][j]=vx>0&&vy>0?Math.round(cov/Math.sqrt(vx*vy)*100)/100:0}}
        viz.corr={cols:V.numIdxs.map(i=>head[i]),m}}
      viz.scatter=V.scatter}
    if(V.catIdxs.length)viz.cats=V.catIdxs.map(i=>{const c=C[i],top=[...c.freq.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8);
      return{name:head[i],distinct:c.dist.size,top:top.map(([label,count])=>({label:String(label).slice(0,60),count}))}});
    if(V.extremes.length)viz.extremes=V.extremes.map(([,row])=>row).reverse();
    return{rows:n,cols,extra,dupRows,dupChecked,span,dateCol:dc[0]?.name||null,viz:Object.keys(viz).length?viz:null}};
  return{add,finish,count:()=>n};
}
export function profileSheet(text){
  let r;try{r=parseCsv(text)}catch{return null}
  r=r.filter(x=>x.some(c=>String(c).trim()));
  if(r.length<2)return null;
  const pr=makeProfiler(r.shift());r.forEach(pr.add);return pr.finish();
}
// What the AI sees: column names plus computed numbers. No cell values.
export function profileText(p,ledger,limit=7500){
  const L=[`Spreadsheet: ${p.rows} data rows, ${p.cols.length+p.extra} columns. Exact duplicate rows: ${p.dupRows}.`];
  if(p.span)L.push(`Dates run from ${p.span.min} to ${p.span.max}.`);
  p.cols.forEach(c=>{
    const b=c.blank?`, ${c.blank} blank`:'';
    if(c.type==='number')L.push(`Column "${c.name}": numbers. total ${fmt(c.sum)}, average ${fmt(c.mean)}, median ${fmt(c.median)}, min ${fmt(c.min)}, max ${fmt(c.max)}, ${c.neg} negative${b}.`);
    else if(c.type==='date')L.push(`Column "${c.name}": dates ${c.min} to ${c.max}${b}.`);
    else if(c.type==='empty')L.push(`Column "${c.name}": empty.`);
    else L.push(`Column "${c.name}": ${c.type==='id'?'unique identifiers':c.type==='category'?(c.distinct===1?'the same value in every row':`${c.distinct} different labels, most common is ${c.topShare}% of rows`):`free text, ${c.distinct} different values`}${b}.`)});
  if(ledger)L.push('Spend analysis: '+ledger);
  return L.join('\n').slice(0,limit);
}
const kind={number:'a number column',date:'a date column',category:'a label column',text:'a text column',id:'an ID column',empty:'an empty column'};
// Plain-language explanation from rules only. Used when AI is off or busy.
export function explainRules(p){
  const out=[];
  out.push(`This sheet has ${p.rows.toLocaleString('en-IN')} row${p.rows===1?'':'s'} and ${p.cols.length+p.extra} column${p.cols.length+p.extra===1?'':'s'}: ${p.cols.slice(0,8).map(c=>c.name).join(', ')}${p.cols.length>8?', and more':''}.`);
  if(p.span){const a=new Date(p.span.min),b=new Date(p.span.max),mo=Math.max(1,Math.round((b-a)/2629800000));out.push(`It covers ${p.span.min} to ${p.span.max}, about ${mo} month${mo>1?'s':''}.`)}
  p.cols.filter(c=>c.type==='number').slice(0,4).forEach(c=>out.push(`"${c.name}" is a number column. It adds up to ${fmt(c.sum)}. A typical row is about ${fmt(c.median)}, and values go from ${fmt(c.min)} to ${fmt(c.max)}.`));
  p.cols.filter(c=>c.type==='category').slice(0,3).forEach(c=>out.push(`"${c.name}" ${c.distinct===1?'has the same value in every row.':`groups the rows into ${c.distinct} labels. The most common one covers ${c.topShare}% of rows.`}`));
  const blanks=p.cols.filter(c=>c.blank>p.rows*.1&&c.type!=='empty');
  if(blanks.length)out.push(`Check for missing data: ${blanks.slice(0,4).map(c=>`"${c.name}" is blank in ${Math.round(c.blank/p.rows*100)}% of rows`).join('; ')}.`);
  if(p.dupRows)out.push(`${p.dupRows.toLocaleString('en-IN')} row${p.dupRows>1?'s are':' is'} an exact copy of another row${p.dupChecked===false?' (checked only up to the first 300,000 distinct rows)':''}.`);
  p.cols.filter(c=>c.type==='number'&&c.neg).slice(0,2).forEach(c=>out.push(`"${c.name}" has ${c.neg} negative value${c.neg>1?'s':''}, which may be refunds, credits or money coming in.`));
  return out;
}
export {kind};

// For a workbook with several sheets: one section per sheet, the biggest sheet gets the most room.
export function bookText(sheets,limit=7600){
  if(sheets.length===1&&!sheets[0].name)return profileText(sheets[0].p,'',limit);
  const big=[...sheets].sort((a,b)=>b.p.rows-a.p.rows),first=Math.floor(limit*.5),rest=Math.floor((limit-first)/Math.max(1,sheets.length-1));
  const lim=new Map(big.map((s,i)=>[s,i?rest-40:first-40]));
  return `Workbook with ${sheets.length} sheet${sheets.length>1?'s':''}: ${sheets.map(s=>`"${s.name||'Sheet'}" (${s.p.rows} rows)`).join(', ')}.\n\n`+sheets.map(s=>`--- Sheet "${s.name||'Sheet'}" ---\n`+profileText(s.p,'',Math.max(300,lim.get(s)))).join('\n\n');
}
