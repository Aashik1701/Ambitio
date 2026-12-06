// Reads text out of a .docx in the browser (a docx is a zip with word/document.xml). Nothing is uploaded.
export async function docxText(file){
  const b=new Uint8Array(await file.arrayBuffer()),v=new DataView(b.buffer);
  let e=-1;for(let i=b.length-22;i>=Math.max(0,b.length-70000);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error('not a valid .docx');
  let p=v.getUint32(e+16,true);const cnt=v.getUint16(e+10,true),dec=new TextDecoder();
  for(let k=0;k<cnt;k++){
    if(v.getUint32(p,true)!==0x02014b50)break;
    const method=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
    const name=dec.decode(b.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
    if(name!=='word/document.xml')continue;
    const st=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true),raw=b.subarray(st,st+cs);
    let xml;
    if(method===0)xml=dec.decode(raw);
    else{const ds=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));xml=dec.decode(await new Response(ds).arrayBuffer())}
    return xml.replace(/<\/w:p>/g,'\n').replace(/<w:(tab|br)\/>/g,' ').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n').trim();
  }
  throw new Error('no text found in this .docx');
}
