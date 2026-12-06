// Optional OCR for scanned PDFs. Runs in this browser tab. The OCR engine and English language file are downloaded
// the first time it is used (not the resume); the resume pages never leave the browser. Loaded only when asked for.
export async function ocrPdf(file,onProgress,maxPages=6){
  const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');pdfjs.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';
  const {createWorker}=await import('tesseract.js');
  const doc=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
  const worker=await createWorker('eng');let out='';const n=Math.min(doc.numPages,maxPages);
  try{for(let i=1;i<=n;i++){
    const pg=await doc.getPage(i),vp=pg.getViewport({scale:2.2}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
    await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
    const r=await worker.recognize(c);out+=r.data.text+'\n';c.width=c.height=0;onProgress&&onProgress({page:i,pages:n})}}
  finally{await worker.terminate();try{doc.destroy()}catch{}}
  return{text:out.trim(),pages:n,total:doc.numPages};
}
