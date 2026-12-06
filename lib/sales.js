import {rng} from './util';
import {parseCsv,toNumber,toIsoDate} from './csv';
export function sampleLeads(){
  const r=rng(11),pick=a=>a[Math.floor(r()*a.length)];
  const fn=['Aarav','Diya','Rohan','Ananya','Kabir','Meera','Ishaan','Sana','Vihaan','Tara','Arjun','Neha','Yash','Priya','Dev','Riya','Karan','Isha','Nikhil','Zoya'],ln=['Sharma','Iyer','Khan','Reddy','Patel','Nair','Gupta','Das','Mehta','Singh'],c=['USA','UK','Canada','Germany','Australia'],st=['New enquiry','Profile shared','Counselling done','Shortlist sent','Application started','Went quiet'];
  const rows=['name,country,stage,days_since_contact,budget_lakh,opened_emails,intake'];
  for(let i=0;i<200;i++)rows.push([pick(fn)+' '+pick(ln),pick(c),pick(st),Math.floor(r()*30),20+Math.floor(r()*50),Math.floor(r()*7),pick(['Fall 2027','Spring 2027','Fall 2027'])].join(','));
  return rows.join('\n');
}
export const FIELDS=[{k:'name',label:'Lead name',req:1,syn:['name','lead name','full name','contact name','first name','lead','company']},{k:'stage',label:'Stage / status',syn:['stage','status','pipeline','lead status']},{k:'days',label:'Days since contact (or last contact date)',syn:['days_since_contact','days since','last contact','last contacted','last activity','last touch']},{k:'budget',label:'Budget / deal value',syn:['budget_lakh','budget','deal value','value','amount']},{k:'opens',label:'Email opens / engagement',syn:['opened_emails','opens','opened','engagement','clicks']},{k:'country',label:'Country / location',syn:['country','location','city','region']},{k:'topic',label:'Interest / intake / product',syn:['intake','interest','product','course','service']}];
export const DEFAULT_TEMPLATE="Hi {first_name}, {opener}{topic}. {next_step}. Would tomorrow 6 pm work?";
const stageW=st=>{const s=(st||'').toLowerCase();
  if(/quiet|cold|lost|dead|stalled|no response/.test(s))return 8;
  if(/appli|contract|clos|negotiat|proposal|won/.test(s))return 50;
  if(/short|demo|counsel|meeting|quote/.test(s))return 42;
  if(/profile|qualif|contacted/.test(s))return 30;
  if(/new|enquir|inquir|lead/.test(s))return 25;return 20};
const NEXT=st=>{const s=(st||'').toLowerCase();
  if(/quiet|cold|lost|dead|stalled|no response/.test(s))return 'Gentle check-in, offer to pause';
  if(/appli|contract|clos|negotiat|proposal/.test(s))return 'Offer a slot to close the open items';
  if(/short|demo|counsel|meeting|quote/.test(s))return 'Ask for a decision date';
  if(/profile|qualif|contacted/.test(s))return 'Walk through next steps on a call';
  return 'Book a 20-minute intro call'};
const firstName=n=>{const [a,b]=n.split(/,(.*)/s);const t=(b||'').trim();return (/^(mr|mrs|ms|dr|jr|sr|phd|inc|ltd|llc|pvt|md)\b\.?/i.test(t)||!t?a:t).trim().split(/\s+/)[0]};
export function rankLeads(text,map,template=DEFAULT_TEMPLATE){
  const r=parseCsv(text);r.shift();const g=(x,k)=>map[k]>=0?x[map[k]]:'';
  const rows=r.filter(x=>g(x,'name')).map(x=>{
    let d=toNumber(g(x,'days'));const raw=g(x,'days');
    if(raw&&/[-\/]/.test(raw)&&!/^\d+$/.test(raw)){const iso=toIsoDate(raw);d=iso?Math.max(0,Math.round((Date.now()-new Date(iso))/864e5)):NaN}
    return{name:g(x,'name'),country:g(x,'country'),stage:g(x,'stage'),days:isNaN(d)?null:d,bud:toNumber(g(x,'budget')),op:toNumber(g(x,'opens')),topic:g(x,'topic')}});
  const buds=rows.map(o=>o.bud).filter(n=>!isNaN(n)).sort((a,b)=>a-b),med=buds.length?buds[Math.floor(buds.length/2)]:null;
  return rows.map(o=>{
    const dd=o.days??7;
    const s=stageW(o.stage)+Math.min(isNaN(o.op)?0:o.op,5)*4+(med!==null&&o.bud>=med?10:0)-(dd>14?Math.min(dd-14,16):0)+(dd>=2&&dd<=7?10:0);
    o.score=Math.max(0,Math.min(100,Math.round(s)));
    o.next=NEXT(o.stage);
    const topic=[o.country,o.topic].filter(Boolean).length?' about '+[o.country,o.topic].filter(Boolean).join(' for '):'';
    o.msg=template.replace('{first_name}',firstName(o.name)).replace('{opener}',dd>14?"it's been a while since we spoke":'following up on our last chat').replace('{topic}',topic).replace('{next_step}',o.next);
    o.pri=o.score>=65?'Call today':o.score>=40?'Message this week':'Nurture';
    return o}).sort((a,b)=>b.score-a.score);
}
