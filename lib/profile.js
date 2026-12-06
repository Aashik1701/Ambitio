// Understands any spreadsheet from the file itself: column types, size, period, totals, blanks, duplicates.
// Runs in the browser. The text sent to AI (profileText) holds column names and computed numbers only, never cell values.
import {parseCsv,toNumber,toIsoDate} from './csv';
const fmt=n=>Math.abs(n)>=1e7?(n/1e7).toFixed(2)+' crore':Math.abs(n)>=1e5?(n/1e5).toFixed(2)+' lakh':Math.round(n*100)/100===Math.round(n)?String(Math.round(n)):n.toFixed(2);
export const num=fmt;
export function profileSheet(text){
  let r;try{r=parseCsv(text)}catch{return null}
  r=r.filter(x=>x.some(c=>String(c).trim()));
  if(r.length<2)return null;
  const head=r.shift().map((h,i)=>String(h).trim()||'Column '+(i+1)),n=r.length;
  const cols=head.slice(0,60).map((name,i)=>{
    const vals=r.map(x=>(x[i]==null?'':String(x[i]).trim())),ne=vals.filter(v=>v!==''),filled=ne.length;
    const c={name,filled,blank:n-filled,distinct:new Set(ne).size,type:'empty'};
    if(!filled)return c;
    const NUM=/^\(?\s*-?\s*(₹|rs\.?|inr|\$|€|£)?\s*-?\s*(\d{1,3}(,\d{2,3})+|\d+)(\.\d+)?\s*\)?\s*(cr|dr|%)?$/i;const nums=ne.filter(v=>NUM.test(v)).map(toNumber).filter(x=>!isNaN(x)),numShare=nums.length/filled;
    const dates=ne.map(v=>{try{return /\d/.test(v)&&!/^-?[\d,.]+$/.test(v)?toIsoDate(v):''}catch{return''}}).filter(x=>/^\d{4}-\d{2}-\d{2}/.test(x||''));
    if(dates.length/filled>=.85){dates.sort();c.type='date';c.min=dates[0].slice(0,10);c.max=dates.at(-1).slice(0,10);return c}
    if(numShare>=.85&&!(c.distinct===filled&&filled>20&&nums.every(Number.isInteger)&&/id|no\.?$|number|ref|code/i.test(name))){
      const s=[...nums].sort((a,b)=>a-b),sum=nums.reduce((a,b)=>a+b,0);
      Object.assign(c,{type:'number',sum,min:s[0],max:s.at(-1),mean:sum/nums.length,median:s[Math.floor(s.length/2)],neg:nums.filter(x=>x<0).length,zero:nums.filter(x=>x===0).length});return c}
    const cnt={};ne.forEach(v=>cnt[v]=(cnt[v]||0)+1);const top=Math.max(...Object.values(cnt));
    c.topShare=Math.round(top/filled*100);c.avgLen=Math.round(ne.reduce((a,v)=>a+v.length,0)/filled);
    c.type=c.distinct===filled&&filled>5?'id':c.distinct<=Math.max(12,filled*.2)?'category':'text';return c});
  const seen=new Set();let dupRows=0;r.forEach(x=>{const k=x.join('\u0001');if(seen.has(k))dupRows++;else seen.add(k)});
  const dc=cols.filter(c=>c.type==='date'),span=dc.length?{min:dc.map(c=>c.min).sort()[0],max:dc.map(c=>c.max).sort().at(-1)}:null;
  return{rows:n,cols,extra:Math.max(0,head.length-60),dupRows,span,dateCol:dc[0]?.name||null};
}
// What the AI sees: column names plus computed numbers. No cell values.
export function profileText(p,ledger){
  const L=[`Spreadsheet: ${p.rows} data rows, ${p.cols.length+p.extra} columns. Exact duplicate rows: ${p.dupRows}.`];
  if(p.span)L.push(`Dates run from ${p.span.min} to ${p.span.max}.`);
  p.cols.forEach(c=>{
    const b=c.blank?`, ${c.blank} blank`:'';
    if(c.type==='number')L.push(`Column "${c.name}": numbers. total ${fmt(c.sum)}, average ${fmt(c.mean)}, median ${fmt(c.median)}, min ${fmt(c.min)}, max ${fmt(c.max)}, ${c.neg} negative${b}.`);
    else if(c.type==='date')L.push(`Column "${c.name}": dates ${c.min} to ${c.max}${b}.`);
    else if(c.type==='empty')L.push(`Column "${c.name}": empty.`);
    else L.push(`Column "${c.name}": ${c.type==='id'?'unique identifiers':c.type==='category'?(c.distinct===1?'the same value in every row':`${c.distinct} different labels, most common is ${c.topShare}% of rows`):`free text, ${c.distinct} different values`}${b}.`)});
  if(ledger)L.push('Spend analysis: '+ledger);
  return L.join('\n').slice(0,7500);
}
const kind={number:'a number column',date:'a date column',category:'a label column',text:'a text column',id:'an ID column',empty:'an empty column'};
// Plain-language explanation from rules only. Used when AI is off or busy.
export function explainRules(p){
  const out=[];
  out.push(`This sheet has ${p.rows.toLocaleString('en-IN')} rows and ${p.cols.length+p.extra} columns: ${p.cols.slice(0,8).map(c=>c.name).join(', ')}${p.cols.length>8?', and more':''}.`);
  if(p.span){const a=new Date(p.span.min),b=new Date(p.span.max),mo=Math.max(1,Math.round((b-a)/2629800000));out.push(`It covers ${p.span.min} to ${p.span.max}, about ${mo} month${mo>1?'s':''}.`)}
  p.cols.filter(c=>c.type==='number').slice(0,4).forEach(c=>out.push(`"${c.name}" is a number column. It adds up to ${fmt(c.sum)}. A typical row is about ${fmt(c.median)}, and values go from ${fmt(c.min)} to ${fmt(c.max)}.`));
  p.cols.filter(c=>c.type==='category').slice(0,3).forEach(c=>out.push(`"${c.name}" ${c.distinct===1?'has the same value in every row.':`groups the rows into ${c.distinct} labels. The most common one covers ${c.topShare}% of rows.`}`));
  const blanks=p.cols.filter(c=>c.blank>p.rows*.1&&c.type!=='empty');
  if(blanks.length)out.push(`Check for missing data: ${blanks.slice(0,4).map(c=>`"${c.name}" is blank in ${Math.round(c.blank/p.rows*100)}% of rows`).join('; ')}.`);
  if(p.dupRows)out.push(`${p.dupRows} row${p.dupRows>1?'s are':' is'} an exact copy of another row.`);
  p.cols.filter(c=>c.type==='number'&&c.neg).slice(0,2).forEach(c=>out.push(`"${c.name}" has ${c.neg} negative value${c.neg>1?'s':''}, which may be refunds, credits or money coming in.`));
  return out;
}
export {kind};
