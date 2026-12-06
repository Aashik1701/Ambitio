// Everything here runs in the browser. No resume text goes to any server or AI.
// Text clean-up, duplicate keys and structured facts. Every fact comes from the resume text itself, with a short quote.
export const normText=(t,opts={})=>{
  let s=String(t||'').replace(/\r\n?/g,'\n').replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g,'').replace(/\u00a0|\u2007|\u202f/g,' ')
    .replace(/\ufb01/g,'fi').replace(/\ufb02/g,'fl').replace(/\ufb00/g,'ff').replace(/\ufb03/g,'ffi').replace(/\ufb04/g,'ffl')
    .replace(/[\u2018\u2019\u201b]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[\u2013\u2014]/g,'-')
    .replace(/^[ \t]*[\u2022\u25cf\u25aa\u25a0\u25e6\u2023\u2219\u00b7\u25cb\u25a1\u2756\u27a2\u2192\uf0b7\uf0a7\uf076][ \t]*/gm,'- ')
    .replace(/[ \t]+/g,' ').replace(/^ +| +$/gm,'');
  // page numbers and repeated headers or footers
  const lines=s.split('\n').filter(l=>!/^(page\s*)?\d+\s*(of|\/)\s*\d+$/i.test(l.trim())&&!/^page\s*\d+$/i.test(l.trim()));
  if(opts.pages>=3){const c=new Map();lines.forEach(l=>{const k=l.trim().toLowerCase();if(k.length>3&&k.length<90)c.set(k,(c.get(k)||0)+1)});
    const rep=new Set([...c].filter(([k,n])=>n>=Math.max(3,opts.pages*0.6)).map(x=>x[0]));return lines.filter(l=>!rep.has(l.trim().toLowerCase())).join('\n').replace(/\n{3,}/g,'\n\n').trim()}
  return lines.join('\n').replace(/\n{3,}/g,'\n\n').trim();
};
// Same resume saved twice: same words, or same email, or same phone, or same name with nearly the same text.
export const textKey=t=>{const s=String(t||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();let h1=5381,h2=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=((h1*33)^c)>>>0;h2=((h2*33)^c)>>>0}return s.length+':'+h1.toString(36)+h2.toString(36)};
const toks=t=>new Set(String(t||'').toLowerCase().match(/[a-z0-9]{3,}/g)||[]);
const jac=(a,b)=>{if(!a.size||!b.size)return 0;let i=0;a.forEach(x=>{if(b.has(x))i++});return i/(a.size+b.size-i)};
export function findDuplicates(items){ // items: [{name,text,facts}] -> {keep:[idx], dups:[{name,of,why}]}
  const keep=[],dups=[],keys=[],tk=[];
  items.forEach((it,i)=>{let why=null,of=-1;const k=textKey(it.text),em=it.facts.email&&it.facts.email.toLowerCase(),ph=it.facts.phone&&it.facts.phone.replace(/\D/g,'').slice(-10),nm=(it.facts.name||it.name||'').toLowerCase().replace(/[^a-z]/g,''),tt=toks(it.text);
    for(const j of keep){const o=items[j];
      if(k===keys[j]&&it.text.trim()){why='identical text';of=j;break}
      if(em&&o.facts.email&&em===o.facts.email.toLowerCase()){why='same email';of=j;break}
      if(ph&&ph.length>=10&&o.facts.phone&&ph===o.facts.phone.replace(/\D/g,'').slice(-10)){why='same phone number';of=j;break}
      const on=(o.facts.name||o.name||'').toLowerCase().replace(/[^a-z]/g,'');
      if(nm&&nm.length>4&&nm===on&&jac(tt,tk[j])>=0.8){why='same name and near-identical text';of=j;break}}
    if(why)dups.push({name:it.name,of:items[of].name,why});else{keep.push(i);}
    keys[i]=k;tk[i]=tt});
  return{keep,dups};
}
// ---- skills: canonical name -> aliases (lower case)
export const SKILLS={
 'python':['python','pandas','numpy','flask','django','fastapi','jupyter'],
 'javascript':['javascript','js','typescript','node','nodejs','node.js','react','reactjs','vue','angular','express','next.js','nextjs'],
 'api integrations':['api','apis','rest','restful','rest api','webhook','webhooks','integration','integrations','fastapi','graphql','postman','gmail api','node'],
 'llm prompting':['llm','llms','openai','gpt','chatgpt','rag','langchain','prompt','prompts','prompting','prompt engineering','gemini','claude','llama','transformers','generative ai','genai','hugging face'],
 'workflow automation':['zapier','n8n','make.com','integromat','workflow','workflows','automation','automations','automate','automated','apps script','cron','airflow','power automate'],
 'sql':['sql','mysql','postgres','postgresql','sqlite','mssql','plsql','sql server'],
 'crm tools':['hubspot','zoho','salesforce','crm','pipedrive'],
 'google sheets scripting':['apps script','google sheets','sheets','gsheets'],
 'react':['react','reactjs','react.js','next.js','nextjs'],
 'java':['java','spring','spring boot'],'c++':['c++'],'excel':['excel','spreadsheets','vlookup'],'power bi':['power bi','powerbi'],'tableau':['tableau'],
 'machine learning':['machine learning','ml','deep learning','pytorch','tensorflow','scikit-learn','sklearn'],'docker':['docker','kubernetes','k8s'],'cloud':['aws','azure','gcp','google cloud'],
 'git':['git','github','gitlab'],'selenium':['selenium','scraping','scrape','scraper','beautifulsoup'],'mongodb':['mongodb','mongo']};
const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const reCache=new Map();
export const aliasRe=al=>{const k=al.join('|');let r=reCache.get(k);if(!r){r=new RegExp('(^|[^a-z0-9+#])('+al.slice().sort((a,b)=>b.length-a.length).map(esc).join('|')+')(?=s?(?:es)?($|[^a-z0-9+#]))','gi');reCache.set(k,r)}r.lastIndex=0;return r};
export const hasAlias=(t,al)=>{const r=aliasRe(al);return r.test(t)};
export const canon=term=>{const t=term.toLowerCase().trim();if(SKILLS[t])return{key:t,al:SKILLS[t]};
  for(const k of Object.keys(SKILLS))if(SKILLS[k].includes(t))return{key:k,al:SKILLS[k]};
  const f=t.split(' ')[0];return{key:t,al:f&&f.length>2&&f!==t?[t,f]:[t]}};
// ---- sections and units
const HDR=/^(technical skills|key skills|core competencies|skills(?: summary)?|tech stack|technologies|tools(?: & technologies)?|work experience|professional experience|experience|employment(?: history)?|internships?|projects?|academic projects|personal projects|education|academics|certifications?|courses|summary|objective|profile|achievements|awards|publications|extracurricular|languages|interests)\s*:?\s*$/i;
const secOf=h=>/skill|tech stack|technolog|tools|competenc/i.test(h)?'skills':/intern|experience|employment/i.test(h)?'exp':/project/i.test(h)?'proj':/educat|academic(?!\s+proj)/i.test(h)?'edu':/certif|course/i.test(h)?'cert':'other';
export const VERB=/\b(built|build|developed|develop|created|deployed|shipped|wrote|designed|implemented|integrated|automated|managed|handled|led|launched|delivered|worked|used|using|published|contributed|maintained|migrated|analy[sz]ed|reduced|improved|increased|set up|configured|trained|scraped|sent|completed|organi[sz]ed|ran|run|runs|hosted|built)\b/i;
export function units(text){
  const out=[];let sec='other';
  text.split('\n').forEach(raw=>{const l=raw.replace(/^[-*]\s*/,'').trim();if(!l)return;
    const hm=l.match(/^([A-Za-z &/]{3,32}?)\s*[:\-]\s*(.+)$/);
    if(HDR.test(l)){sec=secOf(l);return}
    let body=l;if(hm&&HDR.test(hm[1])){sec=secOf(hm[1]);body=hm[2]}
    body.split(/(?<=[.;!])\s+(?=[A-Z0-9(])/).forEach(u=>{u=u.trim();if(u)out.push({t:u,sec})})});
  return out;
}
const PROOFW=/\b(projects?|workflows?|chatbot|bot|dashboards?|hackathon|apps?|automations?|deployed|library|tracker|webhooks?)\b/i;
const isList=u=>u.sec==='skills'||!PROOFW.test(u.t)&&((u.t.match(/,/g)||[]).length>=3&&!VERB.test(u.t)&&u.t.split(/\s+/).length<=40)||((u.t.match(/\s[|\/•]\s/g)||[]).length>=3&&!VERB.test(u.t));
const NEG=/\bno (coding |formal |\w+ )?(projects?|experience|degree)\b|\bnot? (listed|yet)\b|\blearning\b|\binterested in\b|\bcourse(s|work)?\b|\bcoursera\b/i;
const snip=(t,n=150)=>t.length>n?t.slice(0,n-1).trim()+'...':t;
// ---- facts
const MON='jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec';
const MI={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,sept:8,oct:9,nov:10,dec:11};
const DEG=/\b(b\.?\s?tech|b\.?\s?e\.?|b\.?\s?sc|b\.?\s?c\.?\s?a|b\.?\s?b\.?\s?a|b\.?\s?com|b\.?\s?a\.?|m\.?\s?tech|m\.?\s?sc|m\.?\s?c\.?\s?a|m\.?\s?b\.?\s?a|m\.?\s?e\.?|ph\.?\s?d|b\.?\s?m\.?\s?s|mbbs|bds|mds|llb|b\.?\s?des|m\.?\s?des|b\.?\s?ed|m\.?\s?ed|b\.?\s?pharm|m\.?\s?pharm|b\.?\s?arch|m\.?\s?arch|pgdm|bachelor|master|diploma|mba)\b/i;
const CITY=/\b(chennai|bengaluru|bangalore|hyderabad|mumbai|pune|delhi|new delhi|gurgaon|gurugram|noida|kolkata|coimbatore|kochi|cochin|trivandrum|thiruvananthapuram|madurai|ahmedabad|jaipur|lucknow|indore|chandigarh|nagpur|vizag|visakhapatnam|mysore|mysuru|bhopal|remote|india|tamil nadu|karnataka|kerala|maharashtra|telangana|singapore|dubai|london|new york|san francisco)\b/i;
export function facts(text,label){
  const raw=String(text||''),t=raw,ls=t.split('\n').map(x=>x.trim()).filter(Boolean),U=units(t);
  const f={name:'',nameFrom:'',email:'',phone:'',location:'',links:[],exp:'',expMonths:0,expNote:'',gradYear:'',edu:'',eduQuote:'',institution:'',metrics:[],evidence:[],hasDegree:false,words:(t.match(/\S+/g)||[]).length};
  // identity
  const em=t.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);if(em)f.email=em[0];
  for(const m of t.matchAll(/(\+?\d{1,3}[\s-]?)?(\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{3,5}/g)){const d=m[0].replace(/\D/g,'');if(d.length>=10&&d.length<=13&&!/^(19|20)\d\d(19|20)\d\d/.test(d)&&!/\d{4}\s*[-\u2013]\s*\d{4}/.test(m[0])){f.phone=m[0].trim();break}}
  const seen=new Set();
  for(const m of t.matchAll(/(?:https?:\/\/)?(?:www\.)?(?:github\.com|linkedin\.com\/(?:in|pub)|gitlab\.com|behance\.net|medium\.com|kaggle\.com|leetcode\.com|dribbble\.com)\/[\w./-]+|https?:\/\/[^\s,;)]+|\b[\w-]+\.(?:dev|io|me|tech|vercel\.app|netlify\.app|github\.io)\b(?:\/[\w./-]*)?/gi)){const u=m[0].replace(/[.,;)]+$/,'');if(u.includes('@')||DEG.test(u)||/^[A-Z]\.?[A-Za-z]{2,5}$/.test(u)||seen.has(u.toLowerCase()))continue;seen.add(u.toLowerCase());f.links.push({url:u,kind:/github/i.test(u)?'GitHub':/linkedin/i.test(u)?'LinkedIn':/leetcode|kaggle|gitlab/i.test(u)?'Profile':'Portfolio'})}
  // name: a short title-case or caps line near the top
  const bad=/resume|curriculum|vitae|\bcv\b|profile|summary|objective|contact|email|phone|address|skills|experience|education|projects?|page|http|@|\d/i;
  for(const l0 of ls.slice(0,8)){const l=l0.replace(/^[#*>_\s]+/,'').split(/[|\u2022]/)[0].replace(/[,]+$/,'').trim();const w=l.split(/\s+/);if(w.length>=2&&w.length<=4&&l.length<=40&&!bad.test(l)&&w.every(x=>/^[A-Z][A-Za-z.'-]*$/.test(x)||/^[A-Z]{2,}$/.test(x)||/^[A-Z]{1,3}\.?$/.test(x)||/^[a-z]{1,3}\.?$/.test(x)&&w.length>2)){f.name=w.map(x=>x===x.toUpperCase()&&x.length>3?x[0]+x.slice(1).toLowerCase():x).join(' ');f.nameFrom='resume header';break}}
  if(!f.name){const sm=t.match(/\bname\s*[:\-]\s*([A-Z][A-Za-z.' -]{2,40})/);if(sm){f.name=sm[1].trim();f.nameFrom='"Name:" line'}}
  if(!f.name&&label){f.name=label;f.nameFrom='file name'}
  // location
  const lm=t.match(/\b(?:location|address|city|based in|lives in)\s*[:\-]\s*([^\n|]{3,60})/i);if(lm)f.location=lm[1].trim();
  else for(const l of ls.slice(0,10)){const m=l.match(CITY);if(m&&l.length<120&&!/university|college|institute|intern|engineer|developer/i.test(l.replace(m[0],''))){const seg=l.split(/[|\u2022]/).map(x=>x.trim()).find(x=>CITY.test(x));f.location=(seg||l).replace(/^.*?(?=[A-Z][a-z]+(?:,|$))/,'').slice(0,60)||m[0];break}}
  // education
  const eu=U.find(u=>u.sec==='edu'&&DEG.test(u.t))||U.find(u=>DEG.test(u.t)&&!/intern|worked|built/i.test(u.t));
  if(eu){f.eduQuote=snip(eu.t,130);f.hasDegree=true;f.edu=snip(eu.t.replace(/\s*\b(CGPA|GPA|percentage)\b.*$/i,''),100)}
  const im=t.match(/([A-Z][\w&.' -]{2,50}?\s(?:University|College|Institute of Technology|Institute|School of [A-Z]\w+)|\b(?:IIT|NIT|IIIT|BITS|VIT|SRM|Anna University)\b[\w ]{0,20})/);if(im)f.institution=im[0].trim();
  if(!f.hasDegree&&/\b(b\.?tech|m\.?tech|mba|bca|b\.?sc|graduate|bachelor|master)/i.test(t))f.hasDegree=true;
  const yrs=[];U.filter(u=>u.sec==='edu'||DEG.test(u.t)).forEach(u=>(u.t.match(/\b(19|20)\d\d\b/g)||[]).forEach(y=>yrs.push(+y)));
  const gm=t.match(/\b(?:class of|expected(?: graduation)?(?: in)?|graduating(?: in)?|batch)\s*:?\s*((?:19|20)\d\d)/i);
  f.gradYear=gm?gm[1]:yrs.length?String(Math.max(...yrs)):'';
  // experience months from date ranges (outside education lines)
  const nowD=new Date(),ym=(m,y)=>y*12+(m==null?0:m);const spans=[];
  const dr=new RegExp('(?:\\b('+MON+')[a-z]*\\.?\\s*,?\\s*)?\\b((?:19|20)\\d\\d)\\s*(?:-|to|until|till)\\s*(?:(present|current|now|ongoing|date)|(?:\\b('+MON+')[a-z]*\\.?\\s*,?\\s*)?\\b((?:19|20)\\d\\d)|(\\d\\d)\\b)','gi');
  U.forEach(u=>{if(u.sec==='edu'||DEG.test(u.t)||/cgpa|gpa|percent|school|class (x|xii)/i.test(u.t))return;
    for(const m of u.t.matchAll(dr)){const sm=m[1]?MI[m[1].toLowerCase()]:null,sy=+m[2],a=ym(sm??0,sy);let b;
      if(m[3])b=ym(nowD.getMonth(),nowD.getFullYear());else{const ey=m[5]?+m[5]:m[6]?2000+(+m[6]):null;if(ey==null)continue;const em=m[4]?MI[m[4].toLowerCase()]:null;b=ym(em??(sm??0),ey);if(em!=null&&sm!=null)b+=1}
      if(b<a||b-a>480)continue;spans.push([a,Math.max(b,a+1)])}});
  spans.sort((x,y)=>x[0]-y[0]);let months=0,cur=null;spans.forEach(s=>{if(!cur)cur=[...s];else if(s[0]<=cur[1])cur[1]=Math.max(cur[1],s[1]);else{months+=cur[1]-cur[0];cur=[...s]}});if(cur)months+=cur[1]-cur[0];
  let stated=0,plus=false;for(const m of t.matchAll(/(?<![\d-])(\d{1,2}(?:\.\d)?)\s*(\+)?\s*(?:years?|yrs?)\b(?:\s+of)?(?!\s*(?:old|ago))/gi)){const v=+m[1];if(v>0&&v<=40&&!/\d\s*-\s*$/.test(t.slice(Math.max(0,m.index-3),m.index))){if(v*12>stated){stated=v*12;plus=!!m[2]}}}
  let mo2=0;for(const m of t.matchAll(/\b(\d{1,2})\s*months?\b/gi)){const l=t.slice(Math.max(0,m.index-60),m.index+60);if(/intern|work|experience|freelance|trainee|role/i.test(l))mo2+=+m[1]}
  const best=Math.max(months,stated,mo2);f.expMonths=best;
  const fmt=n=>n<12?'~'+n+' month'+(n===1?'':'s'):'~'+(Math.round(n/6)/2).toString().replace(/\.0$/,'')+' yrs';
  if(best>=3){f.exp=fmt(best)+(plus?'+':'');f.expNote=months>=Math.max(stated,mo2)&&months?'from the dates in the resume':stated>=mo2?'as the resume states':'from the months stated'}
  else{const y=+f.gradYear;f.exp=y&&y>=nowD.getFullYear()-1?'Fresher / '+y+' Grad':y&&y<nowD.getFullYear()-1?'No dated work found (graduated '+y+')':'Not stated';f.expNote=y?'no dated roles found':'no dates or years found'}
  // evidence
  const metricRe=/(?:[\u20b9$]\s?\d[\d,.]*\s?(?:k|m|lakh|crore|cr)?\b)|(?:\b\d[\d,.]*\s?(?:%|x\b|k\+?\b|ms\b|users?|customers?|leads?|hours?|hrs?|days?|requests?|records?|candidates?|students?|tickets?|emails?|orders?|stars?|downloads?|lakh|crore|rows?)\b)/i;
  const evs=[];U.forEach(u=>{if(NEG.test(u.t)||isList(u)||u.t.length<25)return;const verb=VERB.test(u.t),ctx=u.sec==='exp'||u.sec==='proj';if(!verb&&!ctx)return;
    const kind=/\bintern/i.test(u.t)||/internship/i.test(u.sec)?'Internship':/\b(freelanc|worked as|engineer at|developer at|analyst|executive|trainee|employed|role)\b/i.test(u.t)||u.sec==='exp'&&verb?'Work':'Project';
    const dep=/\b(deployed|shipped|launched|live|production|hosted|released)\b/i.test(u.t);const mt=u.t.match(metricRe);
    evs.push({kind,quote:snip(u.t),metric:mt?mt[0].trim():'',deployed:dep})});
  f.evidence=evs.slice(0,8);f.metrics=evs.filter(e=>e.metric).slice(0,5);
  return f;
}
