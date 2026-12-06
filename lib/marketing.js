// Template-based planner. Fills a bank of post templates from the brand brief. No AI.
export const EXAMPLE_BRIEF={biz:'Ambitio',audience:'Indian engineering students applying for an MS abroad',outcome:'an MS admit at a good university',objection:'I cannot afford studying abroad',offer:'a free 20-minute profile review'};
export const GOALS=['Book calls or demos','Grow followers','Drive signups','Sell the offer'];
export const PLATFORMS=['LinkedIn','Instagram','YouTube Shorts','X (Twitter)'];
const T={
 Proof:[['Result story','How {audience} got {outcome}: the exact steps, with a real example'],['Before/after','Before and after: what changed once a customer started with {biz}'],['Numbers','The real numbers behind {outcome}: what it takes and how long it takes']],
 Education:[['Explainer','{outcome}: a plain-English guide for {audience}'],['Checklist','The checklist to run before you go for {outcome}'],['Myth buster','5 myths {audience} believe about {outcome}'],['Comparison','{biz} vs doing it yourself: time, cost and results'],['Walkthrough','How to start on {outcome} in 20 minutes']],
 Money:[['Cost breakdown','What {outcome} really costs, line by line'],['Objection','"{objection}": an honest answer'],['Value','Where {audience} waste money trying to get {outcome}']],
 'Behind the scenes':[['Day in the life','A day at {biz}: what we do and why'],['Team spotlight','Meet the person behind {biz} and what they would do differently'],['Build in public','How {biz} works and where a human still makes the call']],
 Community:[['Q&A','Ask us anything about {outcome}, live this Thursday'],['Poll','Biggest blocker to {outcome} right now?'],['Customer story','From stuck to {outcome}: a customer Q&A']],
 Conversion:[['Offer','{offer}: what you get and who it is for'],['Case study','A teardown of a real customer problem, live on screen'],['FAQ','What happens when you work with {biz}, step by step']]};
const EXTRA=[['Reel','60-second mistakes {audience} make'],['Carousel','10 tips for {outcome}'],['Thread','What I wish I knew before going for {outcome}'],['Short','One-line tips for {outcome}'],['Poll','Which path fits you best?'],['Story','Reading a real customer result']];
const CTA={'Book calls or demos':'Book {offer} (link in comments).','Grow followers':'Follow for one tip a day.','Drive signups':'Sign up free, link in bio.','Sell the offer':'Get {offer}, link in comments.'};
export const briefOk=b=>b.biz.trim()&&b.audience.trim()&&b.outcome.trim();
export function generateIdeas(b,goal){
  const v={biz:b.biz.trim(),audience:b.audience.trim(),outcome:b.outcome.trim(),objection:(b.objection||'').trim()||'Is it worth it?',offer:(b.offer||'').trim()||'a free 20-minute call'};
  const fill=s=>{const r=s.replace(/\{(\w+)\}/g,(_,k)=>v[k]);return r[0].toUpperCase()+r.slice(1)};
  const order=['Proof','Education','Money','Conversion','Community','Behind the scenes'];
  const pools=Object.fromEntries(Object.entries(T).map(([k,x])=>[k,[...x]]));
  const out=[];let i=0;
  while(out.length<30){const k=order[i%6];const p=pools[k];
    if(p.length){const [f,t]=p.shift();out.push({pillar:k,format:f,idea:fill(t)})}
    else if(out.length>=24||i>40){const e=EXTRA[out.length%6];out.push({pillar:k,format:e[0],idea:fill(e[1])})}
    i++}
  const days=['Mon','Tue','Wed','Thu','Fri','Sat'];
  return out.map((o,j)=>({slot:`Week ${Math.floor(j/7)+1} ${days[j%6]}`,...o,cta:fill(CTA[goal])}));
}
