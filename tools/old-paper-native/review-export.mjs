// Rebuild solely from the visible PNGs and reviewed rectangles. In particular,
// no file metadata, actions, hidden layers, OCR, answers or attachments survive.
export function pageForPrint(p){
  const [w,h]=p.printSize||[];
  if([w,h].every(n=>Number.isFinite(n)&&n>=50&&n<=14400)&&
    Math.abs(w*p.height/h-p.width)<3)return [w,h];
  const k=Math.min(841.89/Math.max(p.width,p.height),595.28/Math.min(p.width,p.height));
  return [p.width*k,p.height*k];
}
export function widgetForPrint(p,f,i){
  if(![f.x,f.y,f.w,f.h,f.task,i].every(Number.isSafeInteger)||i<1||f.task<1||
    f.x<0||f.y<0||f.w<=0||f.h<=0||f.x+f.w>p.width||f.y+f.h>p.height)
    throw Error('Bitte die Positionen aller Antwortfelder prüfen.');
  const [w,h]=pageForPrint(p),sx=w/p.width,sy=h/p.height;
  const number=n=>String(n).padStart(2,'0');
  return {rect:[sx*f.x,h-sy*(f.y+f.h),sx*(f.x+f.w),h-sy*f.y],
    name:'Aufgabe'+number(f.task)+'_Feld'+number(i),
    label:'Aufgabe '+f.task+' · Antwortfeld '+i,multiline:f.kind==='textarea',
    centre:f.role==='cell'||f.role==='label'};
}
async function loadFormLibrary(){
  await import('/wilma/assets/vendor/pdf-lib-1.17.1.min.js');
  return globalThis.PDFLib;
}
export async function paperFormBytes(sheet,lib){
  if(!Array.isArray(sheet?.pages)||!sheet.pages.length||sheet.pages.length>8)
    throw Error('Bitte eine Probe mit bis zu acht Seiten wählen.');
  const count=sheet.pages.reduce((n,p)=>n+p.fields.length,0);
  if(!count||count>1000)throw Error('Bitte zwischen 1 und 1.000 Antwortfelder anlegen.');
  const {PDFDocument,PDFName,PDFString,PDFHexString}=lib||await loadFormLibrary();
  const pdf=await PDFDocument.create({updateMetadata:false});
  pdf.setTitle('Aufgabenblatt · Ausfüllbare Probe');
  const ctx=pdf.context,obj=value=>ctx.obj(value),ref=value=>ctx.register(obj(value));
  const helv=ref({Type:'Font',Subtype:'Type1',BaseFont:'Helvetica',Encoding:'WinAnsiEncoding'});
  const dr=obj({Font:{Helv:helv}});
  const fields=[],index=new Map();
  const da=n=>PDFString.of('/Helv '+n+' Tf 0.06 0.18 0.37 rg');
  for(const p of sheet.pages){
    if(!/^data:image\/png;base64,/.test(p.image)||!Number.isInteger(p.width)||!Number.isInteger(p.height)||
       p.width<1||p.width>1860||p.height<1||p.height>2860)throw Error('Bitte das Seitenbild prüfen.');
    const image=await pdf.embedPng(p.image);
    if(image.width!==p.width||image.height!==p.height)throw Error('Bitte das Seitenformat prüfen.');
    const [width,height]=pageForPrint(p);
    const page=pdf.addPage([width,height]);
    page.drawImage(image,{x:0,y:0,width,height});
    const annotations=[];
    for(const f of p.fields){
      const i=(index.get(f.task)||0)+1;
      index.set(f.task,i);
      const {rect,name,label,multiline,centre}=widgetForPrint(p,f,i);
      const blank=ctx.register(ctx.stream('/Tx BMC q Q EMC',{Type:'XObject',Subtype:'Form',FormType:1,
        Resources:dr,BBox:[0,0,rect[2]-rect[0],rect[3]-rect[1]]}));
      const widget=ref({Type:'Annot',Subtype:'Widget',FT:'Tx',T:PDFString.of(name),
        TU:PDFHexString.fromText(label),P:page.ref,Rect:rect,F:4,Ff:multiline?4096:0,
        V:PDFString.of(''),DV:PDFString.of(''),Border:[0,0,0],DA:da(multiline?10:0),Q:centre?1:0,AP:{N:blank}});
      annotations.push(widget);fields.push(widget);
    }
    page.node.set(PDFName.of('Annots'),obj(annotations));
    page.node.set(PDFName.of('Tabs'),PDFName.of('R'));
    await pdf.flush();
  }
  pdf.catalog.set(PDFName.of('AcroForm'),ref({Fields:fields,DA:da(0),DR:dr,NeedAppearances:false,Q:0}));
  return pdf.save({updateFieldAppearances:false,useObjectStreams:false});
}
export async function downloadPaperForm(doc,sheet,current){
  const bytes=await paperFormBytes(sheet);
  if(!current())return;
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
  const link=doc.createElement('a');link.download='Probe-ausfuellbar.pdf';link.href=url;
  doc.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
