export const SAMPLE_JD=`AI Automation Intern. Build automations and AI tools for marketing, sales, HR and finance teams.
Must have: Python, JavaScript, API integrations, LLM prompting, workflow automation, SQL.
Nice to have: CRM tools (HubSpot or Zoho), Google Sheets scripting, React.
Bring one project you built end to end. 0-1 years experience.`;
const R=[
['Rhea Menon','rhea.menon26@gmail.com · +91 98410 22456\nB.Tech CSE 2026. Built a resume screening bot with Python, OpenAI API and Streamlit. Zapier workflows for a college fest CRM. SQL, JavaScript, REST API integration. 2 projects deployed, 1 internship (3 months, automation scripts).'],
['Sameer Ali','sameer.ali.ec@gmail.com · +91 90031 88274\nFinal year ECE. Python, C++, MATLAB. Built a LLM chatbot using LangChain and OpenAI. Google Sheets Apps Script automation for hostel billing. SQL basics. Hackathon finalist.'],
['Pooja Verma','MBA Marketing 2025. Managed HubSpot campaigns, Google Analytics, Excel dashboards. Basic Python. No coding projects.'],
['Arun Kumar','arun.kumar.it@gmail.com · +91 97890 34122\nB.Tech IT 2026. React, Node, JavaScript, TypeScript, REST APIs, MongoDB. Built a full-stack expense tracker. No AI experience listed.'],
['Kiran Rao','kiran.rao.ai@gmail.com · +91 96633 21098\nM.Tech AI. Machine learning research, PyTorch, transformers. Published paper. Python, SQL. Some API work for model serving. 1 year research assistant.'],
['Divya S','divya.s.maths@gmail.com · +91 94440 12783\nB.Sc Maths. Excel, Power BI, SQL, Python pandas. Built finance dashboards for a startup (internship 6 months). Zoho CRM reporting.'],
['Tarun Joshi','tarun.j@gmail.com · +91 90032 44556\nB.Tech Mech 2025. Interested in AI. Completed Coursera courses. No projects listed.'],
['Fatima Noor','fatima.noor.cs@gmail.com · +91 91766 83021\nB.Tech CSE. n8n and Make.com workflows, webhook integrations, Python scripts, GPT prompting for support replies. Deployed 3 automations for a local business. JavaScript.'],
['Gautam Bhat','gautam.bhat.bca@gmail.com · +91 97380 55214\nBCA 2025. Java, Spring, MySQL. Built a library app. Learning Python.'],
['Lakshmi P','lakshmi.p.cse@gmail.com · +91 98847 66530\nB.Tech CSE 2026. Python, Flask, LLM RAG project over PDFs, OpenAI, SQL. Built a HubSpot to Slack integration via webhooks. Open source contributor.'],
['Imran Sheikh','imran.sheikh.dev@gmail.com · +91 98200 41765\nFreelance. Wrote scripts to scrape and email leads. Python, Selenium, Gmail API, cron jobs. No formal degree listed. 2 years.'],
['Neel Das','neel.das26@gmail.com · +91 90920 73841\nB.Tech CSE 2026. Resume lists: AI, ML, Python, Java, C, SQL, React, Node, Docker, Kubernetes, AWS, Go, Rust. No project details.']];
export const SAMPLE_RESUMES=R.map(r=>r[0]+'\n'+r[1]).join('\n---\n');
import {normText,facts,units,canon,hasAlias,SKILLS,VERB,findDuplicates} from './hrparse';
const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const has=(t,k)=>new RegExp('(^|[^a-z0-9])'+esc(k)+'(s|es)?([^a-z0-9]|$)').test(t);
const list=(jd,key)=>{const m=jd.match(new RegExp('(?:'+key+')\\s*:([^\\n]*(?:\\n\\s*[-*\u2022\u00b7]\\s*[^\\n]*)*)'));return (m?m[1]:'').replace(/\(.*?\)/g,'').split(/,|;|\band\b|\n\s*[-*\u2022\u00b7]?\s*/).map(x=>x.replace(/^[-*\u2022\u00b7\s]+/,'').replace(/\.$/,'').trim()).filter(Boolean)};
const STOP=new Set('the and for with you your our are will this that from have has had can able who what when where why how not but all any but job description role roles position candidate candidates looking join team work working works experience years year months must nice good great strong skills skill knowledge ability required requirements requirement preferred plus bonus responsibilities responsible about company across including include such also more than into over their they them its via per use using used within should would could may might very well like other others new etc one two three four five six seven eight nine ten hiring hire apply applicants applicant opportunity opening full time part based location remote office day days week weeks month salary stipend benefits we us be is as in on of to a an or at by it if so do does done get got make made help helps able need needs needed want wanted seeking seek ideal person people someone understanding understand excellent communication familiarity familiar proficiency proficient preferably least minimum degree bachelor master'.split(/\s+/));
const autoTerms=jd=>{const seen=[];(jd.match(/[a-z][a-z0-9+#.\-]{1,}/g)||[]).forEach(w=>{w=w.replace(/[.\-]+$/,'');if(w.length>=3&&!STOP.has(w)&&!seen.includes(w))seen.push(w)});return seen.slice(0,15)};
const LOW=/\b(basic|basics|learning|beginner|familiar|exposure|coursework|currently)\b/i,NEGU=/\bno (coding |formal |\w+ )?(projects?|experience)\b|\binterested in\b|\bcoursera\b|\bcourses?\b/i;
const PROOFW=/\b(projects?|workflows?|chatbot|bot|dashboards?|hackathon|apps?|automations?|deployed|library|tracker|integrations? via|webhooks?)\b/i;
const isListU=u=>u.sec==='skills'||!PROOFW.test(u.t)&&((u.t.match(/,/g)||[]).length>=3&&!VERB.test(u.t)&&u.t.split(/\s+/).length<=40)||((u.t.match(/\s[|\/\u2022]\s/g)||[]).length>=3&&!VERB.test(u.t));
const W={demo:1,ctx:.7,list:.4};
// Level of proof for one skill in one resume: demo (built or used it in a role or project), ctx (named in a normal sentence), list (only in a skills list or marked basic).
function level(U,c){let best=null,q='';U.forEach(u=>{if(!hasAlias(u.t.toLowerCase(),c.al))return;
  let l=isListU(u)||LOW.test(u.t)?'list':(VERB.test(u.t)||PROOFW.test(u.t)||u.sec==='exp'||u.sec==='proj')&&!NEGU.test(u.t)?'demo':NEGU.test(u.t)?null:'ctx';
  if(!l)return;if(!best||W[l]>W[best]){best=l;q=u.t.length>150?u.t.slice(0,149).trim()+'...':u.t}});return{l:best,q}}
const titleCase=k=>k.replace(/\b[a-z]/g,x=>x.toUpperCase()).replace('Sql','SQL').replace('Llm','LLM').replace('Crm','CRM').replace('Api','API').replace('Ml','ML');
export const DLAB=d=>d==='Human review'?'Flagged for recruiter review (not rejected)':d;
export function screen(jdRaw,resumesRaw,meta={}){
  const jd=jdRaw.toLowerCase();let must=list(jd,'must have|must-have|required skills|requirements|required'),nice=list(jd,'nice to have|good to have|preferred|bonus');
  const T0=Object.keys(SKILLS).slice(0,9);
  let auto=false;if(!must.length){const sents=jd.split(/[.\n;]+/),soft=/\b(plus|nice|bonus|preferred|good to have|advantage)\b/;const where=k=>sents.filter(x=>hasAlias(x,SKILLS[k]));const ks=T0.filter(k=>where(k).length);must=ks.filter(k=>!where(k).every(x=>soft.test(x)));nice=[...nice,...ks.filter(k=>!must.includes(k))];auto=true}
  const generic=auto&&must.length<2;
  if(generic){must=autoTerms(jd);nice=[]}
  const noJd=!jd.trim();if(noJd){must=[];nice=[]}
  const mc=must.map(canon),nc=nice.map(canon);
  const blocks=resumesRaw.split(/\n-{3,}\n/).filter(b=>b.trim()).map((b,i)=>{const l=b.trim().split('\n');return l[0].length>60?{name:'Resume '+(i+1),t:l.join('\n')}:{name:l[0],t:l.slice(1).join('\n')}});
  const items=blocks.map(b=>{const m=meta[b.name]||{};const text=normText(b.t,{pages:m.pages});return{name:b.name,text,facts:facts(text,b.name),meta:m}});
  const dd=findDuplicates(items),uniq=dd.keep.map(i=>items[i]);
  const rows=uniq.map(r=>{
    const f=r.facts,t=r.text.toLowerCase(),U=units(r.text),m0=r.meta;
    const lv=c=>level(U,c);
    const ml=mc.map(c=>({k:c,...lv(c)})),nl=nc.map(c=>({k:c,...lv(c)}));
    const m=ml.filter(x=>x.l),mi=ml.filter(x=>!x.l),n=nl.filter(x=>x.l);
    const demo=m.filter(x=>x.l!=='list'),listed=m.filter(x=>x.l==='list');
    const ev=f.evidence,projN=ev.filter(e=>e.kind==='Project').length,workN=ev.filter(e=>e.kind!=='Project').length;
    const evid=Math.min(projN,2)/2*12+((workN>0||f.expMonths>=6)?7:0)+Math.min(f.metrics.length,2)/2*4+(ev.some(e=>e.deployed)?2:0);
    const mustS=must.length?60*m.reduce((a,x)=>a+W[x.l],0)/must.length:0,bonus=nice.length?15*n.reduce((a,x)=>a+W[x.l],0)/nice.length:0;
    const broad=Object.keys(SKILLS).filter(k=>{const l=level(U,{key:k,al:SKILLS[k]});return l.l&&l.l!=='list'}).length;
    let s=noJd?Math.min(broad,6)/6*40+evid/25*60:mustS+evid+bonus;
    const rv=[],risks=[];const low=!!m0.lowText||!t.trim(),short=!low&&(t.length<120||f.words<15);
    const listOnly=m.length>=2&&demo.length===0&&projN+workN===0||m.length>=3&&demo.length/m.length<.34&&evid<=4;
    const keywordDump=(r.text.match(/,/g)||[]).length>=10&&projN===0&&workN===0;
    if(low)rv.push(m0.ocr?'Text came from OCR and may contain reading errors. Check it by hand.':'Scanned / Low-Text PDF: almost no text could be read, so it was not scored. Check it by hand or run OCR.');
    else if(short)rv.push('Resume is very short, not enough to judge.');
    else if(listOnly||keywordDump){rv.push('Skills listed without project or role proof. A human should check.');s=Math.min(s,55)}
    const covered=must.length?m.length/must.length:0;
    if(!low&&!short&&!f.hasDegree&&f.expMonths>=12&&covered>=.5)rv.push('Unconventional profile (no degree listed, hands-on work). Needs human judgment.');
    if(!low&&!short&&!rv.length&&Math.abs(s-50)<7)rv.push('Borderline score. Worth a human look.');
    if(!rv.length&&!low&&/\bai\b/.test(t)&&evid===0&&m.length<3)rv.push('Interest stated without evidence.');
    if(low)s=0;
    s=Math.round(s);
    if(!f.email&&!f.phone)risks.push('No contact line in this resume');
    if(low)risks.push('Scanned / low-text');if(short)risks.push('Very short resume');if(listOnly||keywordDump)risks.push('Skills without proof');if(rv.some(x=>/Borderline/.test(x)))risks.push('Borderline score');
    if(!f.hasDegree&&!low)risks.push('No degree stated');
    const why=[];demo.slice().sort((a,b)=>W[b.l]-W[a.l]).slice(0,3).forEach(x=>why.push({head:titleCase(x.k.key)+(x.l==='demo'?' used in practice':' mentioned in context'),quote:x.q}));
    if(why.length<2)ev.filter(e=>!why.some(w=>w.quote===e.quote)).slice(0,2-why.length).forEach(e=>why.push({head:e.kind+' evidence'+(e.metric?' with a number ('+e.metric+')':''),quote:e.quote}));
    const gaps=[...mi.map(x=>titleCase(x.k.key)+' is a must-have and was not found'),...listed.map(x=>titleCase(x.k.key)+' is only listed or marked basic, no project or role shows it')];
    if(!noJd&&must.length&&!ev.length)gaps.push('No project, internship or work evidence found');
    if(f.exp.startsWith('Not stated'))gaps.push('Experience level is unclear');
    let dec=rv.length?'Human review':s>=65?'Shortlist':s>=45?'Maybe':'Reject for this role';
    if(dec==='Shortlist'&&m0.ocr){dec='Human review';rv.push('Scored as shortlist, but the text came from OCR and may contain errors, so a person should verify it before shortlisting.');risks.push('Read with OCR')}
    else if(m0.ocr&&!low)risks.push('Read with OCR');
    return{name:r.name,disp:f.name||r.name,auto:auto||generic,noJd,text:r.text,facts:f,s,parts:{must:Math.round(mustS),evid:Math.round(evid),bonus:Math.round(bonus)},
      m:m.map(x=>x.k.key),mi:mi.map(x=>x.k.key),n:n.map(x=>x.k.key),demo:demo.map(x=>x.k.key),listed:listed.map(x=>x.k.key),niceAll:nice.length,
      mAl:[...new Set([...m,...n].flatMap(x=>x.k.al))],proj:projN>0,flag:rv[0]||null,reasons:rv,risks,why,gaps,must:must.length,dec,lowText:low,ocr:!!m0.ocr,pages:m0.pages}
  }).sort((a,b)=>b.s-a.s||a.name.localeCompare(b.name));
  rows.dups=dd.dups;rows.must=must;rows.nice=nice;return rows;
}
