import {rng} from './util';
import {parseCsv,toNumber,toIsoDate} from './csv';
export function sampleLeads(){
  const r=rng(11),pick=a=>a[Math.floor(r()*a.length)];
  const fn=['Aarav','Diya','Rohan','Ananya','Kabir','Meera','Ishaan','Sana','Vihaan','Tara','Arjun','Neha','Yash','Priya','Dev','Riya','Karan','Isha','Nikhil','Zoya'],ln=['Sharma','Iyer','Khan','Reddy','Patel','Nair','Gupta','Das','Mehta','Singh'],c=['USA','UK','Canada','Germany','Australia'],st=['New enquiry','Profile shared','Counselling done','Shortlist sent','Application started','Went quiet'];
  const rows=['name,country,stage,days_since_contact,budget_lakh,opened_emails,intake'];
  const used=new Set();
  for(let i=0;i<200;i++){
    // 20 first x 10 last = 200 unique combos; the two pick() draws stay in the stream so every other field (and every score) is unchanged, collisions walk to the next unused combo.
    let fi=Math.floor(r()*fn.length),li=Math.floor(r()*ln.length),nm=fn[fi]+' '+ln[li],g=0;
    while(used.has(nm)){li=(li+1)%ln.length;if(li===0)fi=(fi+1)%fn.length;nm=fn[fi]+' '+ln[li];if(++g>200)break}
    used.add(nm);
    rows.push([nm,pick(c),pick(st),Math.floor(r()*30),20+Math.floor(r()*50),Math.floor(r()*7),pick(['Fall 2027','Spring 2027','Fall 2027'])].join(','));
  }
  return rows.join('\n');
}
export const FIELDS=[{k:'name',label:'Lead name',req:1,syn:['name','lead name','full name','contact name','first name','lead','company']},{k:'stage',label:'Stage / status',syn:['stage','status','pipeline','lead status']},{k:'days',label:'Days since contact (or last contact date)',syn:['days_since_contact','days since','last contact','last contacted','last activity','last touch']},{k:'budget',label:'Budget / deal value',syn:['budget_lakh','budget','deal value','value','amount']},{k:'opens',label:'Email opens / engagement',syn:['opened_emails','opens','opened','engagement','clicks']},{k:'country',label:'Country / location',syn:['country','location','city','region']},{k:'topic',label:'Interest / intake / product',syn:['intake','interest','product','course','service']},{k:'email',label:'Email',syn:['email','e-mail','email address','mail']},{k:'phone',label:'Phone',syn:['phone','phone number','mobile','mobile number','contact number','whatsapp','tel','telephone']}];
export const DEFAULT_TEMPLATE="Hi {first_name}, {opener}{topic}. {next_step}. Would tomorrow 6 pm work?";
export const TONES={
  urgent:{label:'Urgent nudges',opener:"I don't want you to miss this",ask:'Can we lock this in today'},
  value:{label:'Value & deadline reminder',opener:'quick reminder before the deadline window closes',ask:'Shall we pick this up this week'},
  friendly:{label:'Friendly check-in',opener:'just checking in',ask:'No rush - when you have 15 minutes'}};
export const CHANNELS={wa:'WhatsApp / Short',email:'Email',call:'Call Script'};
const stageW=st=>{const s=(st||'').toLowerCase();
  if(/quiet|cold|lost|dead|stalled|no response/.test(s))return 5;
  if(/appli|contract|clos|negotiat|proposal|won/.test(s))return 40;
  if(/short|demo|counsel|meeting|quote/.test(s))return 35;
  if(/profile|qualif|contacted/.test(s))return 28;
  if(/new|enquir|inquir|lead/.test(s))return 22;return 18};
const NEXT=st=>{const s=(st||'').toLowerCase();
  if(/quiet|cold|lost|dead|stalled|no response/.test(s))return 'Gentle check-in, offer to pause';
  if(/appli|contract|clos|negotiat|proposal/.test(s))return 'Offer a slot to close the open items';
  if(/short|demo|counsel|meeting|quote/.test(s))return 'Ask for a decision date';
  if(/profile|qualif|contacted/.test(s))return 'Walk through next steps on a call';
  return 'Book a 20-minute intro call'};
const firstName=n=>{const [a,b]=n.split(/,(.*)/s);const t=(b||'').trim();return (/^(mr|mrs|ms|dr|jr|sr|phd|inc|ltd|llc|pvt|md)\b\.?/i.test(t)||!t?a:t).trim().split(/\s+/)[0]};
// Scoring: Stage (max 40) + Budget fit vs cohort median (max 20) + Engagement (max 15) + Recency (max 12).
// Ties break on engagement, then how close the lead is to the 2-7 day follow-up window, then name.
export function scoreParts(o,med){
  const stage=stageW(o.stage);
  const budget=med===null||isNaN(o.bud)?0:o.bud>=med*1.2?20:o.bud>=med?14:o.bud>=med*0.6?8:2;
  const engage=isNaN(o.op)?0:Math.min(o.op,5)*3;
  const dd=o.days??7;
  const recency=dd<=2?12:dd<=5?9:dd<=10?5:dd<=20?2:0;
  return{stage,budget,engage,recency,total:Math.max(0,Math.min(100,Math.round(stage+budget+engage+recency)))};
}
export const leadKey=o=>o._id||o.name+'|'+o.country;
export function fill(tpl,o,tone){
  const tn=TONES[tone]||TONES.friendly;
  const topic=[o.country,o.topic].filter(Boolean).length?' about '+[o.country,o.topic].filter(Boolean).join(' for '):'';
  const dd=o.days;
  const V={'first_name':firstName(o.name)||'there','name':o.name,'country':o.country||'','intake':o.topic||'','stage':o.stage||'',
    'budget':isNaN(o.bud)||o.bud==null?'':String(o.bud),'days_since_contact':dd==null?'a few':String(dd),
    'opener':dd!=null&&dd>14?tn.opener+", it's been a while since we spoke":tn.opener,'topic':topic,'next_step':NEXT(o.stage)};
  return tpl.replace(/\{(\w+)\}/g,(m,k)=>k in V?V[k]:m).replace(/[ \t]+/g,' ').replace(/\s+([.,!?])/g,'$1').trim();
}
export function buildMsg(o,tpl,channel,tone){
  const tn=TONES[tone]||TONES.friendly,body=fill(tpl,o,tone),fn=firstName(o.name)||'there';
  if(channel==='email')return{label:'Email',text:`Subject: Following up${o.topic?' - '+o.topic:''}\n\nHi ${fn},\n\n${body}\n\n${tn.ask}?\n\nBest regards,\nAmbitio Admissions`};
  if(channel==='call')return{label:'Call script',text:`CALL SCRIPT - ${o.name}\n1. Intro: "Hi ${fn}, this is [your name] from Ambitio. You spoke with us about ${[o.country,o.topic].filter(Boolean).join(' for ')||'your plans'}."\n2. Reason: ${body}\n3. Ask: "${tn.ask}?"\n4. Close: confirm the next step and thank them.`};
  return{label:'WhatsApp / Short',text:body};
}
// Default cadence rule: Call today -> today, Message this week -> +2 days, Nurture -> +7 days.
export function ruleDate(pri,from=new Date()){
  const d=new Date(from);d.setDate(d.getDate()+(pri==='Call today'?0:pri==='Message this week'?2:7));return d.toISOString().slice(0,10);
}
export function rankLeads(text,map,template=DEFAULT_TEMPLATE){
  const r=parseCsv(text);r.shift();const g=(x,k)=>map[k]>=0?x[map[k]]:'';
  const rows=r.filter(x=>g(x,'name')).map(x=>{
    let d=toNumber(g(x,'days'));const raw=g(x,'days');
    if(raw&&/[-\/]/.test(raw)&&!/^\d+$/.test(raw)){const iso=toIsoDate(raw);d=iso?Math.max(0,Math.round((Date.now()-new Date(iso))/864e5)):NaN}
    return{name:g(x,'name'),country:g(x,'country'),stage:g(x,'stage'),days:isNaN(d)?null:d,bud:toNumber(g(x,'budget')),op:toNumber(g(x,'opens')),topic:g(x,'topic'),email:g(x,'email'),phone:g(x,'phone')}});
  // Duplicate rule: same lowercased trimmed email, else (when no email) same last 10 phone digits, else identical on every mapped column. First occurrence is kept, the rest skipped with the reason.
  const seen=new Set();const dupList=[];
  const uniq=rows.filter(o=>{
    const e=(o.email||'').trim().toLowerCase(),digits=(o.phone||'').replace(/\D/g,'');
    let k,why;
    if(e){k='e:'+e;why='same email'}
    else if(digits){k='p:'+digits.slice(-10);why='same phone'}
    else{k='r:'+[o.name,o.country,o.stage,o.days,o.bud,o.op,o.topic].join('\u0001').toLowerCase();why='identical row'}
    if(seen.has(k)){dupList.push({name:o.name,why});return false}seen.add(k);return true});
  const dups=dupList.length;
  const buds=uniq.map(o=>o.bud).filter(n=>!isNaN(n)).sort((a,b)=>a-b),med=buds.length?buds[Math.floor(buds.length/2)]:null;
  const ranked=uniq.map(o=>{
    o.parts=scoreParts(o,med);o.score=o.parts.total;o.med=med;
    o.next=NEXT(o.stage);
    o.pri=o.score>=62?'Call today':o.score>=38?'Message this week':'Nurture';
    return o}).sort((a,b)=>b.score-a.score||(b.op||0)-(a.op||0)||Math.abs((a.days??7)-4.5)-Math.abs((b.days??7)-4.5)||a.name.localeCompare(b.name));
  ranked.forEach((o,i)=>{o._id='L'+i});
  ranked.dups=dups;ranked.dupList=dupList;
  return ranked;
}
