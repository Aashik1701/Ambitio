import {rng} from './util';
import {parseCsv,toNumber,toIsoDate} from './csv';
export function sampleLedger(){
  const r=rng(3),pick=a=>a[Math.floor(r()*a.length)];
  const cat={'Ad spend':[180000,60000],'Salaries':[900000,40000],'Counsellor commissions':[120000,50000],'Software':[45000,12000],'Travel':[30000,15000],'Refunds':[25000,10000],'Office':[60000,8000]};
  const ven={'Ad spend':['Meta','Google Ads','LinkedIn Ads'],'Salaries':['Payroll'],'Counsellor commissions':['Partner payouts'],'Software':['AWS','Notion','HubSpot','OpenAI'],'Travel':['IndiGo','Uber'],'Refunds':['Student refund'],'Office':['WeWork','Swiggy']};
  const rows=['date,category,vendor,amount,status'];
  for(let m=6;m<=11;m++)for(const k in cat)for(let j=0;j<(k==='Salaries'?1:3);j++){
    const a=Math.round(cat[k][0]/(k==='Salaries'?1:3)+(r()-.5)*cat[k][1]);
    rows.push(`2026-${String(m).padStart(2,'0')}-${String(1+Math.floor(r()*27)).padStart(2,'0')},${k},${pick(ven[k])},${a},${r()<.1?'Pending':'Paid'}`)}
  rows.push('2026-10-14,Software,AWS,412000,Paid','2026-11-09,Ad spend,Meta,61000,Paid','2026-11-09,Ad spend,Meta,61000,Paid','2026-09-03,Refunds,Student refund,148000,Pending');
  return rows.join('\n');
}
export const FIELDS=[{k:'date',label:'Date',req:1,syn:['date','txn date','transaction date','posted','value date']},{k:'amount',label:'Amount',req:1,syn:['amount','debit','withdrawal','value','total','cost']},{k:'category',label:'Category',syn:['category','head','account head','ledger']},{k:'vendor',label:'Vendor / description',syn:['vendor','payee','merchant','description','narration','particulars']},{k:'status',label:'Status',syn:['status','state']},{k:'credit',label:'Money-in column (optional)',syn:['deposit','credit','cr amt','received']}];
export function summarise(text,map){
  const r=parseCsv(text);r.shift();const g=(x,k)=>map[k]>=0?x[map[k]]:'';
  const all=r.length;
  let rows=r.map(x=>({d:toIsoDate(g(x,'date')),c:g(x,'category')||(map.category<0&&g(x,'vendor'))||'Uncategorised',v:g(x,'vendor'),a:(()=>{const d=toNumber(g(x,'amount')),c=toNumber(g(x,'credit'));return isNaN(d)?(isNaN(c)?NaN:-Math.abs(c)):d})(),s:g(x,'status')})).filter(x=>x.d&&!isNaN(x.a));
  if(!rows.length)return null;
  const skipped=all-rows.length;
  rows=rows.filter(x=>x.a!==0);if(!rows.length)return null;
  const neg=rows.filter(x=>x.a<0).length;
  if(neg>rows.length/2&&!(map.credit>=0))rows.forEach(x=>x.a=-x.a);
  const cr=rows.filter(x=>x.a<0);rows=rows.filter(x=>x.a>0);
  if(!rows.length)return null;
  const credits=cr.length,creditAmt=cr.reduce((t,x)=>t-x.a,0);
  const tot=rows.reduce((s,x)=>s+x.a,0),by={},mo={};
  rows.forEach(x=>{by[x.c]=(by[x.c]||0)+x.a;const m=x.d.slice(0,7);mo[m]=(mo[m]||0)+x.a});
  const cats=Object.entries(by).sort((a,b)=>b[1]-a[1]),ms=Object.entries(mo).sort();
  const mean={},sd={};
  for(const k in by){const v=rows.filter(x=>x.c===k).map(x=>x.a);mean[k]=v.reduce((a,b)=>a+b,0)/v.length;sd[k]=Math.sqrt(v.reduce((a,b)=>a+(b-mean[k])**2,0)/v.length)}
  const outliers=rows.filter(x=>sd[x.c]>0&&(x.a-mean[x.c])/sd[x.c]>2.2);
  const seen={},dups=[];rows.forEach(x=>{const k=[x.d,x.c,x.v,x.a].join('|');if(seen[k])dups.push(x);seen[k]=1});
  const pend=rows.filter(x=>/pend/i.test(x.s));
  return{skipped,credits,creditAmt,rows,tot,cats,ms,outliers,dups,pend,pendAmt:pend.reduce((s,x)=>s+x.a,0)};
}
