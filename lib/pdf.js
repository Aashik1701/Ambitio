// Reads text out of a PDF in the browser. Nothing is uploaded. Every page is read.
// Words are grouped into lines by position, and two-column pages are read left column then right column.
const LOW=40; // fewer characters than this on a page = the page is probably a scan
export async function pdfRead(file,onProgress){
  const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
  const doc=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
  const pages=[],lowPages=[];let chars=0;
  for(let i=1;i<=doc.numPages;i++){
    const pg=await doc.getPage(i),c=await pg.getTextContent(),vp=pg.getViewport({scale:1});
    const lines=pageLines(c.items,vp.width,vp.height);const txt=lines.join('\n'),n=txt.replace(/\s/g,'').length;
    chars+=n;if(n<LOW)lowPages.push(i);pages.push(lines);onProgress&&onProgress({page:i,pages:doc.numPages});pg.cleanup()}
  try{doc.destroy()}catch{}
  return{pages,pageCount:doc.numPages,lowPages,chars,text:pages.map(p=>p.join('\n')).join('\n')};
}
export const pdfText=async f=>(await pdfRead(f)).text;
function pageLines(items,W,H){
  const its=items.filter(x=>x.str&&x.str.trim()).map(x=>({s:x.str,x:x.transform[4],y:x.transform[5],w:x.width||x.str.length*4,h:Math.abs(x.height)||Math.abs(x.transform[3])||9}));
  if(!its.length)return[];
  // find an empty vertical gutter below the header area -> two columns
  const body=its.filter(i=>i.y<H*0.86),bins=new Array(100).fill(0);
  body.forEach(i=>{const a=Math.max(0,Math.floor(i.x/W*100)),b=Math.min(99,Math.floor((i.x+i.w)/W*100));for(let k=a;k<=b;k++)bins[k]++});
  let gut=-1,best=0;for(let k=22;k<=70;){if(bins[k]===0){let e=k;while(e<99&&bins[e]===0)e++;if(e-k>=3&&e-k>best&&k>=22&&e<=78){best=e-k;gut=(k+e)/2/100*W}k=e}else k++}
  const rowsOf=arr=>{const sorted=[...arr].sort((a,b)=>b.y-a.y||a.x-b.x),rows=[];
    sorted.forEach(i=>{const r=rows.find(r=>Math.abs(r.y-i.y)<=Math.max(2.5,i.h*0.45));if(r)r.it.push(i);else rows.push({y:i.y,it:[i]})});
    return rows.sort((a,b)=>b.y-a.y).map(r=>{r.it.sort((a,b)=>a.x-b.x);let s='',end=null;r.it.forEach(i=>{if(end!=null){const gap=i.x-end;s+=gap>i.h*2.2?'  |  ':gap>i.h*0.15||(!/\s$/.test(s)&&!/^\s/.test(i.s)&&gap>0.5)?' ':''}s+=i.s;end=i.x+i.w});return s.replace(/\s+$/,'')})};
  if(gut>0){const left=its.filter(i=>i.y>=H*0.86||i.x+i.w/2<gut&&i.y<H*0.86),right=its.filter(i=>i.y<H*0.86&&i.x+i.w/2>=gut);
    const top=its.filter(i=>i.y>=H*0.86);const l2=left.filter(i=>i.y<H*0.86);
    if(right.length>=6&&l2.length>=6)return[...rowsOf(top),...rowsOf(l2),...rowsOf(right)]}
  return rowsOf(its);
}
