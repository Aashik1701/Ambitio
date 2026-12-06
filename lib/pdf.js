// Reads text out of a PDF in the browser. Nothing is uploaded.
export async function pdfText(file){
  const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
  const doc=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
  let out='';
  for(let i=1;i<=Math.min(doc.numPages,8);i++){
    const pg=await doc.getPage(i),c=await pg.getTextContent();
    out+=c.items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('')+'\n';
  }
  return out.replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n').trim();
}
