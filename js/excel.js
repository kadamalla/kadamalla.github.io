/* js/excel.js
   Makes a small Excel file (.xlsx) in the browser and saves it: the Report and Money report downloads.
   saveExcel(file name, sheet name, rows, column widths). A cell is a text, a number or null (empty).
   xlBold(...cells) is a row in bold. Text is always saved as text, so a name that starts with "=" is not a formula. */

const xlBold=(...c)=>Object.assign(c,{bold:true});
const saveExcel=(file,sheet,rows,widths)=>{
  const esx=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const cell=(v,ref,b)=>{
    if(v==null||v==="")return"";
    if(typeof v==="number"&&Number.isFinite(v)){v=Math.round(v*100)/100;return`<c r="${ref}" s="${(Number.isInteger(v)?2:4)+b}"><v>${v}</v></c>`}
    return`<c r="${ref}" s="${b}" t="inlineStr"><is><t xml:space="preserve">${esx(v)}</t></is></c>`};
  const X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',M="http://schemas.openxmlformats.org/",S=M+"spreadsheetml/2006/main",O=M+"officeDocument/2006/relationships",T="application/vnd.openxmlformats-officedocument.spreadsheetml.";
  const xf=(n,f)=>`<xf numFmtId="${n}" fontId="${f}" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>`,font=b=>`<font>${b}<sz val="11"/><name val="Calibri"/></font>`;
  const files={
    "[Content_Types].xml":`<Types xmlns="${M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${T}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/></Types>`,
    "_rels/.rels":`<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${O}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml":`<workbook xmlns="${S}" xmlns:r="${O}"><sheets><sheet name="${esx(sheet)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels":`<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${O}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${O}/styles" Target="styles.xml"/></Relationships>`,
    // cell styles: 0 text, 2 whole number, 4 number with cents; +1 = bold
    "xl/styles.xml":`<styleSheet xmlns="${S}"><fonts count="2">${font("")}${font("<b/>")}</fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6">${[0,3,4].map(n=>xf(n,0)+xf(n,1)).join("")}</cellXfs></styleSheet>`,
    "xl/worksheets/sheet1.xml":`<worksheet xmlns="${S}"><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.map((r,y)=>`<row r="${y+1}">${r.map((v,x)=>cell(v,String.fromCharCode(65+x)+(y+1),r.bold?1:0)).join("")}</row>`).join("")}</sheetData></worksheet>`};
  // an .xlsx is a zip file: here the parts are stored as they are (not pressed smaller)
  const crc=d=>{let c=-1;for(const b of d){c^=b;for(let i=0;i<8;i++)c=c>>>1^(c&1?0xEDB88320:0)}return(c^-1)>>>0};
  const le=(...L)=>new Uint8Array(L.flatMap(([v,n])=>Array.from({length:n},(_,i)=>v>>>8*i&255))),enc=new TextEncoder(),out=[],dir=[];
  let at=0,dl=0;
  for(const[n,s]of Object.entries(files)){
    const nb=enc.encode(n),d=enc.encode(X+s),h=[[20,2],[0,2],[0,2],[0,2],[33,2],[crc(d),4],[d.length,4],[d.length,4],[nb.length,2],[0,2]];
    const a=le([0x04034b50,4],...h),c=le([0x02014b50,4],[20,2],...h,[0,2],[0,2],[0,2],[0,4],[at,4]);
    out.push(a,nb,d);dir.push(c,nb);at+=a.length+nb.length+d.length;dl+=c.length+nb.length}
  const k=Object.keys(files).length;
  const url=URL.createObjectURL(new Blob([...out,...dir,le([0x06054b50,4],[0,2],[0,2],[k,2],[k,2],[dl,4],[at,4],[0,2])],{type:T+"sheet"}));
  const l=document.createElement("a");l.href=url;l.download=file;document.body.append(l);l.click();l.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
};
