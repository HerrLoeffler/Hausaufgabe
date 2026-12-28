import {test} from 'node:test';
import assert from 'node:assert/strict';
import {layeredDraft,layerPlan} from './paper-flow.mjs';
import {readOriginalCrop,originalImageAlt} from './original-view.mjs';
import {answerFieldLabels,answerFieldsComplete} from './answer-fields.mjs';
import {buildFieldPlan} from './fields.mjs';

const rect={x:0,y:0,w:1240,h:1380};
const fields=Array.from({length:29},(_,i)=>({x:80+i%2*560,y:60+Math.floor(i/2)*82,w:410,h:50}));
const sample=n=>({page:1,id:'1',rect,width:rect.w,height:rect.h,fields:fields.slice(0,n),includesHeading:true,
  labels:fields.slice(0,n).map(()=> 'Antwort'),imageDataUrl:'data:image/jpeg;base64,/9j/2Q=='});
const draft=crop=>layeredDraft({sheet:{pages:[{page:1,width:rect.w,height:rect.h}]},
  crops:[crop],elements:{pages:[]},points:[3],makeId:()=> 'q1',current:()=>true});
for(const n of [2,12,13,14,24,28])test('an original with '+n+' fields keeps all inputs, order and geometry',async()=>{
  const crop=sample(n);
  assert.equal(layerPlan([crop],[])[0].mode,'group');
  const {questions:[q]}=await draft(crop);
  assert.equal(answerFieldLabels(q).length,n);
  assert.equal(answerFieldsComplete(q,answerFieldLabels(q).map(s=>s+': 2').join('\n')),true);
  assert(q.imageAlt.length<=300);
  const reopened=await readOriginalCrop(q);
  assert.deepEqual(reopened.fields,crop.fields);
  assert.equal(await readOriginalCrop({...q,points:3.5}),null);
  assert.equal(await readOriginalCrop({...q,imageAlt:q.imageAlt.slice(0,-3)+'xx]'}),null);
});
test('a very dense task is never silently replaced by one response',async()=>{
  const crop=sample(29);
  await assert.rejects(draft(crop),/teilen|28/);
  await assert.rejects(originalImageAlt({type:'text',text:'Feld',points:2},crop));
});

const load=()=>import('./layout-repair.mjs');
function sheet(){
  return {version:1,sourceSha256:'7'.repeat(64),pages:[{page:1,width:620,height:850,
    tasks:[],fields:[],image:'data:image/png;base64,KEEP'}]};
}
function paper(){
  const data=new Uint8ClampedArray(620*850*4).fill(255);
  const bar=(x,y,w,h=1,color=[48,53,56],step=1)=>{
    for(let i=0;i<w;i+=step)for(let j=0;j<h;j++)data.set(color,4*((y+j)*620+x+i));
  };
  return {bar,data,width:620,height:850};
}
const text=(text,x,y,w=100)=>({kind:'text',x,y,w,h:14,text});
test('recover numeric headings, thin and dotted rules, skip identity lines and preserve the original',async()=>{
  const {repairPage}=await load(),p=sheet().pages[0],src=paper();
  src.bar(80,57,195);src.bar(118,208,240);src.bar(119,242,235);
  src.bar(146,433,206,1,[60,61,60],4);
  src.bar(68,665,400,2);
  const items=[text('Name:',20,46,46),text('1. Berechne.',40,120),text('2. Ergänze.',40,350),text('Aufgabe 3',40,579)];
  const page=repairPage(p,src,{items},0);
  assert.deepEqual(page.tasks.map(t=>t.task),[1,2,3]);
  assert.deepEqual(page.fields.map(f=>f.task),[1,1,2,3]);
  assert(page.fields.every((f,i)=>Math.abs(f.y+f.h-[208,242,433,665][i])<5));
  assert.equal(page.image,p.image);
  assert.deepEqual(p.fields,[]);
  assert.deepEqual(buildFieldPlan({pages:[page],sourceSha256:'a'.repeat(64)}).issues,[]);
});
test('keep writing areas out of coloured artwork and de-duplicate widgets and lines',async()=>{
  const {repairPage}=await load(),p=sheet().pages[0],src=paper();
  src.bar(405,160,130,48,[20,157,150]);
  src.bar(130,236,206);
  p.fields=[{x:405,y:160,w:130,h:22,kind:'input',role:'line',task:1}];
  const page=repairPage(p,src,{items:[text('1. Preis',34,105)],
    widgets:[{x:130,y:214,w:206,h:23,kind:'input'}]},4);
  assert.equal(page.fields.length,1);
  const [field]=page.fields;
  assert.equal(field.x,130);assert.equal(field.y,214);assert.equal(field.task,5);
  assert.equal(field.h,23);assert.equal(field.role,'box');
});
test('retain a page without lines or a task frame, do not invent an input',async()=>{
  const {repairPage}=await load(),p=sheet().pages[0];
  const page=repairPage(p,paper(),{items:[]},6);
  assert.deepEqual(page.tasks.map(t=>[t.task,t.x,t.y,t.w,t.h]),[[7,0,0,620,850]]);
  assert.deepEqual(page.fields,[]);
});
test('take only blank visible widget bounds, apply PDF rotation and strip all metadata',async()=>{
  const {emptyTextWidgets}=await import('./pdf-elements.mjs');
  const field={subtype:'Widget',fieldType:'Tx',rect:[10,20,110,40],fieldName:'secret',actions:['not a field']};
  const items=emptyTextWidgets([field,{...field,fieldValue:'private'},{...field,defaultFieldValue:'secret'},
    {...field,readOnly:true},{...field,annotationFlags:32},{...field,fieldType:'Btn'},{...field,password:true}],
    [0,2,2,0,0,0],{width:620,height:840});
  assert.deepEqual(items,[{x:40,y:20,w:40,h:200,kind:'input'}]);
});
test('a scan does not lose tasks before and after the only frame or a related illustration',async()=>{
  const {repairPage,layoutInside}=await load(),p=sheet().pages[0],src=paper();
  p.tasks=[{task:1,x:40,y:280,w:540,h:230}];
  src.bar(55,102,165,10);src.bar(443,140,80,68,[25,126,185]);src.bar(135,213,224);
  src.bar(50,340,104,11);src.bar(121,400,223);
  src.bar(49,585,109,11);src.bar(122,645,289);
  const a=repairPage(p,src,{},3);
  assert.deepEqual(a.tasks.map(t=>t.task),[4,5,6]);
  assert.deepEqual(a.fields.map(f=>f.task),[4,5,6]);
  assert(layoutInside({x:443,y:140,w:80,h:68},a.tasks[0]));
  assert.equal(a.image,p.image);
});
test('recover separated answer groups on a scan without turning the identity row into answers',async()=>{
  const {repairPage}=await load(),p=sheet().pages[0],src=paper();
  src.bar(106,90,120);src.bar(400,90,137);
  src.bar(40,160,103,10);src.bar(104,225,222);src.bar(104,265,222);
  src.bar(40,350,137,10);src.bar(67,414,457);src.bar(67,452,457);
  src.bar(40,585,142,10);src.bar(68,649,220);
  const r=repairPage(p,src);
  assert.deepEqual(r.fields.map(f=>f.task),[1,1,2,2,3]);
  assert.equal(r.tasks[0].y,0);
  assert.equal(r.tasks.at(-1).y+r.tasks.at(-1).h,p.height);
});
test('a small dropout in a dotted line must not make two separate controls',async()=>{
  const {repairPage}=await load(),p=sheet().pages[0],src=paper();
  src.bar(70,180,158,1,[60,61,60],4);
  src.bar(236,180,155,1,[60,61,60],4);
  const r=repairPage(p,src);
  assert.equal(r.fields.length,1);assert(r.fields[0].w>312);
});
test('reject disguised non-images, abort promptly and recognize documented image types',async()=>{
  const {identifyPhoto,isPagePhoto,readPagePhoto,resemblesSolution}=await import('./photo-page.mjs');
  const bytes=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
  assert.equal(identifyPhoto(bytes('<svg version="1.1"/>')),null);
  assert.equal(identifyPhoto(bytes('RIFF0000WEBPVP8X')),'image/webp');
  assert.equal(identifyPhoto(bytes('\x89PNG\r\n\x1a\n0000')),'image/png');
  assert.equal(identifyPhoto(bytes('\xff\xd8\xff000000000')),'image/jpeg');
  assert(isPagePhoto({name:'Probe.JPEG'}));
  assert(!isPagePhoto({name:'Bild.svg'}));
  assert(!resemblesSolution('Arbeitsblatt_ohne_Lösungen.pdf'));
  assert(resemblesSolution('Lo\u0308sungsblatt.jpg'));
  const disguised=new File(['<svg version="1.1"/>'],'Probe.jpg',{type:'image/jpeg'});
  await assert.rejects(readPagePhoto(disguised),/Einzelbild/);
  await assert.rejects(readPagePhoto(disguised,{signal:AbortSignal.abort()}),{name:'AbortError'});
});
test('a short header with name, date and points above task frames stays outside the tasks',async()=>{
  const {repairPage}=await load(),p=sheet().pages[0],src=paper();
  p.tasks=[{x:36,y:165,w:548,h:275,task:1},{x:36,y:478,w:548,h:301,task:2}];
  src.bar(494,91,70);src.bar(84,127,241);src.bar(385,127,102);
  src.bar(104,266,222);src.bar(67,649,220);
  const a=repairPage(p,src);
  assert.deepEqual(a.tasks,p.tasks);assert.deepEqual(a.fields.map(f=>f.task),[1,2]);
});
