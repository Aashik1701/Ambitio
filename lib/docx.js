// Reads text out of a .docx in the browser (a docx is a zip with word/document.xml). Nothing is uploaded.
// Paragraphs, table cells (one table row per line, cells joined with " | "), text boxes, headers and footers are read.
async function inflate(raw,method){if(method===0)return new TextDecoder().decode(raw);
  const ds=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return new TextDecoder().decode(await new Response(ds).arrayBuffer())}
const unesc=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCharCode(parseInt(n,16))).replace(/&amp;/g,'&');
export function xmlToText(xml){
  return unesc(xml.replace(/<\/w:p>(\s*<\/w:tc>)/g,"$1").replace(/<w:tab\/>/g,' ').replace(/<w:br[^>]*\/>/g,'\n').replace(/<\/w:p>/g,'\n').replace(/<\/w:tc>/g,' | ').replace(/<\/w:tr>/g,'\n')
    .replace(/<w:instrText[^>]*>[^<]*<\/w:instrText>/g,'').replace(/<[^>]+>/g,''))
    .replace(/[ \t]*\|[ \t]*(?=\n)/g,'').replace(/(\s\|\s)(\s*\|\s)+/g,' | ').replace(/[ \t]+/g,' ').replace(/ ?\n ?/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}
export async function docxText(file){
  const b=new Uint8Array(await file.arrayBuffer()),v=new DataView(b.buffer);
  let e=-1;for(let i=b.length-22;i>=Math.max(0,b.length-70000);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error('not a valid .docx');
  let p=v.getUint32(e+16,true);const cnt=v.getUint16(e+10,true),dec=new TextDecoder(),parts={};
  for(let k=0;k<cnt;k++){
    if(v.getUint32(p,true)!==0x02014b50)break;
    const method=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
    const name=dec.decode(b.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
    if(!/^word\/(document|header\d*|footer\d*)\.xml$/.test(name))continue;
    const st=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true);parts[name]=await inflate(b.subarray(st,st+cs),method)}
  if(!parts['word/document.xml'])throw new Error('no text found in this .docx');
  const hf=Object.keys(parts).filter(n=>n!=='word/document.xml').sort().map(n=>xmlToText(parts[n])).filter(Boolean);
  const main=xmlToText(parts['word/document.xml']);
  return {text:main,headerFooter:hf.join('\n')};
}
