// Template-based planner. Fills a bank of post templates from the brand brief. No AI.
export const EXAMPLE_BRIEF={biz:'Ambitio',audience:'Indian engineering students applying for an MS abroad',outcome:'an MS admit at a good university',objection:'I cannot afford studying abroad',offer:'a free 20-minute profile review'};
export const GOALS=['Book calls or demos','Grow followers','Drive signups','Sell the offer'];
export const PLATFORMS=['LinkedIn','Instagram','YouTube Shorts','X (Twitter)'];
const T={
 Proof:[['Result story','How {audience} got {outcome}: the exact steps, with a real example'],['Before/after','Before and after: what changed once a customer started with {biz}'],['Numbers','The real numbers behind {outcome}: what it takes and how long it takes'],['Case snippet','One customer, one number: {outcome} in their words'],['Walkthrough','The week-by-week path to {outcome}'],['Receipts','Proof post: share one real result and explain how it happened']],
 Education:[['Explainer','{outcome}: a plain-English guide for {audience}'],['Checklist','The checklist to run before you go for {outcome}'],['Myth buster','5 myths {audience} believe about {outcome}'],['Comparison','{biz} vs doing it yourself: time, cost and results'],['Walkthrough','How to start on {outcome} in 20 minutes'],['Mistakes','7 mistakes {audience} make chasing {outcome}'],['FAQ','5 questions {audience} ask about {outcome}, answered']],
 'Objection/Money':[['Cost breakdown','What {outcome} really costs, line by line'],['Objection','"{objection}": an honest answer'],['Value','Where {audience} waste money trying to get {outcome}'],['Sticker shock','Is {outcome} worth the price? Do the math out loud'],['Budget','How to plan for {outcome} on a tight budget'],['Tradeoffs','Cheap vs right: what corners really cost in {outcome}']],
 Community:[['Q&A','Ask us anything about {outcome}, live this Thursday'],['Poll','Biggest blocker to {outcome} right now?'],['Customer story','From stuck to {outcome}: a customer Q&A'],['Day in the life','A day at {biz}: what we do and why'],['Team spotlight','Meet the person behind {biz} and what they would do differently'],['Build in public','How {biz} works and where a human still makes the call']],
 Conversion:[['Offer','{offer}: what you get and who it is for'],['Case study','A teardown of a real customer problem, live on screen'],['FAQ','What happens when you work with {biz}, step by step'],['Direct offer','{offer}: this week only, and why it matters'],['Objection killer','"{objection}" - fair. Then read this'],['Steps','3 steps to start with {biz} this week']]};
const EXTRA=[['Reel','60-second mistakes {audience} make'],['Carousel','10 tips for {outcome}'],['Thread','What I wish I knew before going for {outcome}'],['Short','One-line tips for {outcome}'],['Poll','Which path fits you best?'],['Story','Reading a real customer result']];
const CTA={'Book calls or demos':'Book {offer} (link in comments).','Grow followers':'Follow for one tip a day.','Drive signups':'Sign up free, link in bio.','Sell the offer':'Get {offer}, link in comments.'};
export const briefOk=b=>b.biz.trim()&&b.audience.trim()&&b.outcome.trim();
export function generateIdeas(b,goal){
  const v={biz:b.biz.trim(),audience:b.audience.trim(),outcome:b.outcome.trim(),objection:(b.objection||'').trim()||'Is it worth it?',offer:(b.offer||'').trim()||'a free 20-minute call'};
  const fill=s=>{const r=s.replace(/\{(\w+)\}/g,(_,k)=>v[k]);return r[0].toUpperCase()+r.slice(1)};
  const order=['Proof','Education','Objection/Money','Community','Conversion'];
  const pools=Object.fromEntries(Object.entries(T).map(([k,x])=>[k,[...x]]));
  const out=[];let i=0;
  while(out.length<30){const k=order[i%5];const p=pools[k];
    if(p.length){const [f,t]=p.shift();out.push({pillar:k,format:f,idea:fill(t)})}
    else if(out.length>=20||i>40){const e=EXTRA[out.length%6];out.push({pillar:k,format:e[0],idea:fill(e[1])})}
    i++}
  return out.map((o,j)=>({day:j+1,week:Math.floor(j/7.5)+1,...o,cta:fill(CTA[goal])}));
}

export const VOICES=['Sharp & Practical','Data & Numbers','Founder Story','Direct & High-Urgency'];
export const FORMATS=['Poster & Carousel Cards','Short Video / Reel Scripts','Text & Authority Posts','Mixed Campaign'];
export const STATUSES=['Idea','Drafted','Poster Ready','Published'];
export function hooksFor(idea,b,voice){
  const aud=(b.audience||'').trim()||'your audience',out=(b.outcome||'').trim()||'the result',obj=(b.objection||'').trim()||'the usual doubts',biz=(b.biz||'').trim()||'we';
  const hs={
    'Sharp & Practical':[idea.idea,`Most ${aud} overcomplicate ${out}. Here is the simple version.`,`Save this if ${out} is on your list this year.`],
    'Data & Numbers':[`The real numbers behind ${out}, no fluff.`,`We looked at what ${out} actually takes. The data surprised us.`,`3 numbers ${aud} should know before starting ${out}.`],
    'Founder Story':[`When we started ${biz}, one thing kept coming up: "${obj}".`,`A customer asked us last week: "${obj}". Here is what we told them.`,`I wish someone had told me this about ${out} earlier.`],
    'Direct & High-Urgency':[`${out} does not wait. Neither should you.`,`Still putting off ${out}? Read this today.`,idea.idea]};
  return hs[voice]||hs['Sharp & Practical'];
}
const PLINE={Proof:'Real example, real steps. Save the breakdown.',Education:'Save this and send it to someone who needs it.','Objection/Money':'The honest answer, line by line.',Community:'Tell us in the comments - we read every one.',Conversion:'Spots are limited this month.'};
export function draftFor(idea,b,hook){
  const tag=s=>'#'+s.toLowerCase().replace(/[^a-z0-9]+/g,'');
  return `${hook}\n\n${idea.idea}. ${PLINE[idea.pillar]||''}\n\n${idea.cta}\n\n${tag(b.biz||'brand')} ${tag(idea.pillar)} #marketing`;
}
export function posterFrom(idea,b){
  const biz=(b.biz||'').trim()||'Your Brand',obj=(b.objection||'').trim()||'the usual doubts',out=(b.outcome||'').trim()||'the result';
  return{eyebrow:idea?idea.pillar:'Campaign',
    headline:idea?idea.idea.replace(/\.$/,''):`Get ${out}`,
    subtext:idea?`"${obj}"\n${out}: the honest path, step by step`:`${out}\nNo fluff, just the steps`,
    cta:'Book a free profile review',brand:biz};
}
