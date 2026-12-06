// Reads the first sheet of an .xlsx in the browser and returns CSV text. Nothing is uploaded.
const q=v=>{if(v==null)return '';if(v instanceof Date)return v.toISOString().slice(0,10);const s=String(v);return /[",\n;]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
export async function xlsxToCsv(file){
  const {readSheet}=await import('read-excel-file/web-worker');
  const rows=await readSheet(file);
  return rows.map(r=>r.map(q).join(',')).join('\n');
}
export async function readText(file){
  const buf=new Uint8Array(await file.arrayBuffer());
  if(buf[0]===0xFF&&buf[1]===0xFE)return new TextDecoder('utf-16le').decode(buf);
  if(buf[0]===0xFE&&buf[1]===0xFF)return new TextDecoder('utf-16be').decode(buf);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{return new TextDecoder('windows-1252').decode(buf)}
}
export async function fileText(file){
  if(file.size>10*1024*1024)throw new Error('file is over 10 MB, split it first');
  if(!file.size)throw new Error('the file is empty');
  if(/\.xlsx$/i.test(file.name))return xlsxToCsv(file);
  if(/\.xls$/i.test(file.name))throw new Error('old .xls not supported, save as .xlsx or .csv');
  const t=await readText(file);if(/^PK\u0003\u0004/.test(t))throw new Error('this looks like an Excel file, save it as .xlsx');return t;
}
