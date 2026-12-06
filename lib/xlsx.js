// Reads the first sheet of an .xlsx in the browser and returns CSV text. Nothing is uploaded.
const q=v=>{if(v==null)return '';if(v instanceof Date)return v.toISOString().slice(0,10);const s=String(v);return /[",\n;]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
export async function xlsxToCsv(file){
  const {readSheet}=await import('read-excel-file/web-worker');
  const rows=await readSheet(file);
  return rows.map(r=>r.map(q).join(',')).join('\n');
}
export async function fileText(file){
  if(/\.xlsx$/i.test(file.name))return xlsxToCsv(file);
  if(/\.xls$/i.test(file.name))throw new Error('old .xls not supported, save as .xlsx or .csv');
  return file.text();
}
