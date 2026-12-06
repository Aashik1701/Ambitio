export const SAMPLE_JD=`AI Automation Intern. Build automations and AI tools for marketing, sales, HR and finance teams.
Must have: Python, JavaScript, API integrations, LLM prompting, workflow automation, SQL.
Nice to have: CRM tools (HubSpot or Zoho), Google Sheets scripting, React.
Bring one project you built end to end. 0-1 years experience.`;
const R=[
['Rhea Menon','B.Tech CSE 2026. Built a resume screening bot with Python, OpenAI API and Streamlit. Zapier workflows for a college fest CRM. SQL, JavaScript, REST API integration. 2 projects deployed, 1 internship (3 months, automation scripts).'],
['Sameer Ali','Final year ECE. Python, C++, MATLAB. Built a LLM chatbot using LangChain and OpenAI. Google Sheets Apps Script automation for hostel billing. SQL basics. Hackathon finalist.'],
['Pooja Verma','MBA Marketing 2025. Managed HubSpot campaigns, Google Analytics, Excel dashboards. Basic Python. No coding projects.'],
['Arun Kumar','B.Tech IT 2026. React, Node, JavaScript, TypeScript, REST APIs, MongoDB. Built a full-stack expense tracker. No AI experience listed.'],
['Kiran Rao','M.Tech AI. Machine learning research, PyTorch, transformers. Published paper. Python, SQL. Some API work for model serving. 1 year research assistant.'],
['Divya S','B.Sc Maths. Excel, Power BI, SQL, Python pandas. Built finance dashboards for a startup (internship 6 months). Zoho CRM reporting.'],
['Tarun Joshi','B.Tech Mech 2025. Interested in AI. Completed Coursera courses. No projects listed.'],
['Fatima Noor','B.Tech CSE. n8n and Make.com workflows, webhook integrations, Python scripts, GPT prompting for support replies. Deployed 3 automations for a local business. JavaScript.'],
['Gautam Bhat','BCA 2025. Java, Spring, MySQL. Built a library app. Learning Python.'],
['Lakshmi P','B.Tech CSE 2026. Python, Flask, LLM RAG project over PDFs, OpenAI, SQL. Built a HubSpot to Slack integration via webhooks. Open source contributor.'],
['Imran Sheikh','Freelance. Wrote scripts to scrape and email leads. Python, Selenium, Gmail API, cron jobs. No formal degree listed. 2 years.'],
['Neel Das','B.Tech CSE 2026. Resume lists: AI, ML, Python, Java, C, SQL, React, Node, Docker, Kubernetes, AWS, Go, Rust. No project details.']];
export const SAMPLE_RESUMES=R.map(r=>r[0]+'\n'+r[1]).join('\n---\n');
const TERMS={'python':['python'],'javascript':['javascript','typescript','node','react'],'api integrations':['api','webhook','rest','integration'],'llm prompting':['llm','openai','gpt','langchain','rag','prompt'],'workflow automation':['zapier','n8n','make.com','workflow','automation','apps script','cron'],'sql':['sql','mysql','postgres'],'crm tools':['hubspot','zoho','salesforce','crm'],'google sheets scripting':['apps script','google sheets','sheets'],'react':['react']};
const kw=s=>TERMS[s]||[s,s.split(' ')[0]];
const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const has=(t,k)=>new RegExp('(^|[^a-z0-9])'+esc(k)+'(s|es)?([^a-z0-9]|$)').test(t);
const list=(jd,key)=>{const m=jd.match(new RegExp('(?:'+key+')\\s*:([^\\n]*(?:\\n\\s*[-*\u2022\u00b7]\\s*[^\\n]*)*)'));return (m?m[1]:'').replace(/\(.*?\)/g,'').split(/,|;|\band\b|\n\s*[-*\u2022\u00b7]?\s*/).map(x=>x.replace(/^[-*\u2022\u00b7\s]+/,'').replace(/\.$/,'').trim()).filter(Boolean)};
const STOP=new Set('the and for with you your our are will this that from have has had can able who what when where why how not but all any but job description role roles position candidate candidates looking join team work working works experience years year months must nice good great strong skills skill knowledge ability required requirements requirement preferred plus bonus responsibilities responsible about company across including include such also more than into over their they them its via per use using used within should would could may might very well like other others new etc one two three four five six seven eight nine ten hiring hire apply applicants applicant opportunity opening full time part based location remote office day days week weeks month salary stipend benefits we us be is as in on of to a an or at by it if so do does done get got make made help helps able need needs needed want wanted seeking seek ideal person people someone understanding understand excellent communication familiarity familiar proficiency proficient preferably least minimum degree bachelor master'.split(/\s+/));
const autoTerms=jd=>{const seen=[];(jd.match(/[a-z][a-z0-9+#.\-]{1,}/g)||[]).forEach(w=>{w=w.replace(/[.\-]+$/,'');if(w.length>=3&&!STOP.has(w)&&!seen.includes(w))seen.push(w)});return seen.slice(0,15)};
export function screen(jdRaw,resumesRaw){
  const jd=jdRaw.toLowerCase();let must=list(jd,'must have|must-have|required skills|requirements|required'),nice=list(jd,'nice to have|good to have|preferred|bonus');
  let auto=false;if(!must.length){const sents=jd.split(/[.\n;]+/),soft=/\b(plus|nice|bonus|preferred|good to have|advantage)\b/;const where=k=>sents.filter(x=>TERMS[k].some(w=>has(x,w)));const ks=Object.keys(TERMS).filter(k=>where(k).length);must=ks.filter(k=>!where(k).every(x=>soft.test(x)));nice=[...nice,...ks.filter(k=>!must.includes(k))];auto=true}
  const generic=auto&&must.length<2;
  if(generic){must=autoTerms(jd);nice=[]}
  const noJd=!jd.trim();if(noJd){must=[];nice=[]}
  const rs=resumesRaw.split(/\n-{3,}\n/).filter(b=>b.trim()).map((b,i)=>{const l=b.trim().split('\n');return l[0].length>60?{name:'Resume '+(i+1),t:l.join(' ')}:{name:l[0],t:l.slice(1).join(' ')}});
  return rs.map(r=>{
    const t=r.t.toLowerCase(),hit=a=>kw(a).some(k=>has(t,k));
    const m=must.filter(hit),mi=must.filter(x=>!hit(x)),n=nice.filter(hit);
    const proj=/(built|deployed|shipped|project|hackathon|open source)/.test(t.replace(/\bno (\w+ )?projects?\b/g,'')),exp=/(intern|freelance|year)/.test(t);
    const breadth=Object.keys(TERMS).filter(k=>TERMS[k].some(w=>has(t,w))).length;
    let s=noJd?Math.min(breadth,6)/6*40+(proj?30:0)+(exp?20:0)+(t.length>300?10:0):(must.length?m.length/must.length*60:0)+(nice.length?n.length/nice.length*15:0)+(proj?15:0)+(exp?10:0);
    const listy=(r.t.match(/,/g)||[]).length>=10&&!proj;let flag=null;
    if(!t.trim())flag='No readable text (a scanned or image PDF?). Not scored. Check it by hand.';
    else if(listy){flag='Long keyword list with no project evidence. A human should check.';s=Math.min(s,55)}
    else if(t.length<120)flag='Resume is very short, not enough to judge.';
    else if(Math.abs(s-50)<7)flag='Borderline score. Worth a human look.';
    if(!flag&&/\bai\b/.test(t)&&!proj&&m.length<3)flag='Interest stated without evidence.';
    s=Math.round(s);
    return{name:r.name,auto:auto||generic,noJd,text:r.t,s,m,mi,n,proj,flag,must:must.length,dec:flag?'Human review':s>=65?'Shortlist':s>=45?'Maybe':'Reject for this role'}
  }).sort((a,b)=>b.s-a.s);
}
