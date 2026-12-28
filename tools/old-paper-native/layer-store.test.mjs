import test from 'node:test';
import assert from 'node:assert/strict';
import {savedPaperLayout,restoreSavedPaperLayout,savePaperLayers,loadPaperLayers,forgetPaperLayers} from './layer-store.mjs';
import {currentLayerCard,applyLayerChange,layeredDraft} from './paper-flow.mjs';

// Tiny asynchronous IDB boundary double. Values cross the structured-clone
// boundary exactly as when one teacher closes a tab and opens a new one.
function storage(){
  const data=new Map();
  const idb={data,open(name,version){
    assert.equal(version,1);assert.equal(name,'gradecrew-paper-layers-v1');
    const req={};
    queueMicrotask(()=>{
      if(idb.blocked)return req.onblocked();
      req.result={
        close(){},createObjectStore(){},
        transaction(){
          const tx={abort(){tx.aborted=true;tx.onabort();}};
          const action=fn=>{
            const request={};
            queueMicrotask(()=>{
              if(idb.fail)return tx.abort();
              idb.during?.();
              request.onsuccess();
              if(!tx.aborted){request.result=fn();tx.oncomplete();}
            });
            return request;
          };
          tx.objectStore=()=>({
            get:key=>action(()=>structuredClone(data.get(key))),
            delete:key=>action(()=>data.delete(key)),
            put:(value,key)=>action(()=>data.set(key,structuredClone(value)))
          });
          return tx;
        }
      };
      req.onupgradeneeded();req.onsuccess();
    });
    return req;
  }};
  return idb;
}
const current=()=>true;
async function fixture(){
  const rect={x:0,y:0,w:640,h:410};
  const crop={id:'1',width:rect.w,height:rect.h,page:1,rect,includesHeading:true,
    fields:[{x:10,y:180,w:280,h:45},{x:310,y:180,w:280,h:45}],
    imageDataUrl:'data:image/jpeg;base64,/9j/2Q=='};
  const items=[{kind:'text',x:10,y:10,w:310,h:45,text:'Originaltitel'},
    {kind:'image',x:340,y:20,w:100,h:100}];
  const {questions:[q]}=await layeredDraft({sheet:{pages:[{page:1,width:rect.w,height:rect.h}]},
    crops:[crop],elements:{pages:[{page:1,items}]},points:[3],makeId:()=> 'first-card',current});
  q.comments='private comment';q.solutionAudioDataUrl='private recording';
  const ctx={uid:'teacher-login',quizId:'quiz-id',questions:[q],current,indexedDB:storage()};
  const reopen=async(patch={},overrides={})=>{
    const fresh={...structuredClone(q),...patch};
    const result=await loadPaperLayers({...ctx,...overrides,questions:[fresh]});
    return {result,fresh,card:currentLayerCard(fresh)};
  };
  return {ctx,q,crop,items,reopen};
}
test('exact public text and image edits survive a new question object and Undo',async()=>{
  const {q,ctx,crop,items,reopen}=await fixture();
  const edits=[{...items[0],text:'Neuer Titel'},{...items[1],imageDataUrl:'data:image/jpeg;base64,/9j/AA=='}];
  const before=q.text;
  const imageDataUrl='data:image/jpeg;base64,/9j/AAAA';
  assert(await applyLayerChange(q,currentLayerCard(q),{edits,imageDataUrl},current));
  assert.deepEqual(await savePaperLayers(ctx),{status:'saved',count:1});
  assert.doesNotMatch(JSON.stringify([...ctx.indexedDB.data]),/teacher-login|quiz-id|first-card|solutionAudio|private recording|private comment|acceptedAnswers/);
  const {result,fresh,card}=await reopen({acceptedAnswers:['new private key']});
  assert.deepEqual(result,{status:'loaded',count:1});
  assert.deepEqual(card.edits,edits);
  assert.deepEqual(card.parts,items);
  assert.equal(card.crop.imageDataUrl,crop.imageDataUrl);
  assert.equal(fresh.imageDataUrl,imageDataUrl);
  assert(await applyLayerChange(fresh,card,{edits:[]},current));
  assert.equal(fresh.imageDataUrl,crop.imageDataUrl);
  assert.equal(fresh.text,before);
  assert.deepEqual(fresh.acceptedAnswers,[]);
});
test('isolated by account, quiz, card and exact public revision',async()=>{
  const {ctx,reopen}=await fixture();await savePaperLayers(ctx);
  for(const scope of [{uid:'another'},{quizId:'different'}])assert(!((await reopen({},scope)).card));
  for(const patch of [{id:'different'},{text:'other'},{points:4},{imageAlt:'other'},
    {imageDataUrl:'data:image/jpeg;base64,/9j/AA=='},{manualReview:false},{type:'number'}])
    assert(!(await reopen(patch)).card);
  assert((await reopen()).card);
  await forgetPaperLayers({...ctx,uid:'another'});assert((await reopen()).card);
  assert.equal((await forgetPaperLayers(ctx)).status,'forgotten');assert.equal(ctx.indexedDB.data.size,0);
  assert(!(await reopen()).card);
});
test('corrupt cache, changed original and remote replacement fail closed',async()=>{
  const {ctx,reopen}=await fixture();
  for(const tamper of [
    r=>r.data.crop.imageDataUrl='https://invalid.example/file',
    r=>r.data.parts[0].x=-1,
    r=>r.data.edits.push({...r.data.parts[1],imageDataUrl:'data:image/svg+xml;base64,abc'}),
    r=>r.data.parts[0].text='Altered',
    r=>r.data.baseText='Changed',
    r=>r.digest='0'.repeat(64)
  ]){
    await savePaperLayers(ctx);
    const [row]=[...ctx.indexedDB.data.values()][0];
    tamper(row);
    assert(!(await reopen()).card);
  }
});
test('account changes before or inside transaction never attach stale material',async()=>{
  const {ctx,reopen}=await fixture();
  let active=true;ctx.current=()=>active;
  ctx.indexedDB.during=()=>{active=false;};
  assert.equal((await savePaperLayers(ctx)).status,'stale');assert(!ctx.indexedDB.data.size);
  active=true;delete ctx.indexedDB.during;
  assert.equal((await savePaperLayers(ctx)).status,'saved');
  ctx.indexedDB.during=()=>{active=false;};
  assert(!(await reopen()).card);
  assert.equal((await forgetPaperLayers(ctx)).status,'stale');
  assert.equal(ctx.indexedDB.data.size,1);
});
test('blocked or quota-limited storage reports unavailable without losing edits',async()=>{
  const {ctx,q,reopen}=await fixture();
  const before=structuredClone(q);
  for(const field of ['blocked','fail']){
    ctx.indexedDB[field]=true;
    assert.equal((await savePaperLayers(ctx)).status,'unavailable');
    assert.equal((await reopen()).result.status,'unavailable');
    delete ctx.indexedDB[field];
  }
  assert.deepEqual(q,before);assert(currentLayerCard(q));
});
test('private grading changes survive only in server state, never in the layer cache',async()=>{
  const {ctx,q,reopen}=await fixture();
  q.acceptedAnswers=['PRIVATE-KEY-ORIGINAL'];
  assert.equal(currentLayerCard(q),null);
  assert.equal((await savePaperLayers(ctx)).count,1);
  assert(!JSON.stringify([...ctx.indexedDB.data]).includes('PRIVATE-KEY-ORIGINAL'));
  const {fresh,card}=await reopen({acceptedAnswers:['PRIVATE-KEY-UPDATED']});
  assert(card);assert.deepEqual(fresh.acceptedAnswers,['PRIVATE-KEY-UPDATED']);
  assert(await applyLayerChange(fresh,card,{imageDataUrl:'data:image/jpeg;base64,/9j/AAAA',edits:[{...card.parts[0],text:'Neu'}]},current));
  assert.deepEqual(fresh.acceptedAnswers,[]);
});

test('fresh device can edit the latest visible parts without receiving removed material',async()=>{
  const {q,ctx,crop,items}=await fixture();
  const edits=[{...items[0],text:'Neuer Titel'},{...items[1],imageDataUrl:'data:image/jpeg;base64,/9j/AA=='}];
  assert(await applyLayerChange(q,currentLayerCard(q),{edits,imageDataUrl:'data:image/jpeg;base64,/9j/AAAA'},current));
  q.acceptedAnswers=['private answer'];
  const raw=await savedPaperLayout(ctx,q);
  assert.match(raw,/Neuer Titel/);
  assert.doesNotMatch(raw,/Originaltitel|teacher-login|quiz-id|first-card|imageDataUrl|base64|private|answer|solution|edits|acceptedAnswers/i);
  const fresh=structuredClone(q);
  assert(await restoreSavedPaperLayout(ctx,fresh,raw));
  const card=currentLayerCard(fresh);
  assert.equal(card.parts[0].text,'Neuer Titel');
  assert.equal(card.parts[1].kind,'image');
  assert.equal(card.crop.imageDataUrl,q.imageDataUrl);
  assert.notEqual(card.crop.imageDataUrl,crop.imageDataUrl);
  assert.deepEqual(card.edits,[]);
  assert.equal(await savedPaperLayout(ctx,fresh),raw);
  assert(await applyLayerChange(fresh,card,{edits:[{...items[0],text:'Dritter Titel'}],imageDataUrl:'data:image/jpeg;base64,/9j/AAAB'},current));
  assert.deepEqual(fresh.acceptedAnswers,[]);
});
test('reject stale, modified, oversized or injected layouts and preserve local Undo',async()=>{
  const {q,ctx}=await fixture(),raw=await savedPaperLayout(ctx,q);
  const other=structuredClone(q);
  for(const scope of [{uid:'someone'},{quizId:'other'},{current:()=>false}])
    assert(!await restoreSavedPaperLayout({...ctx,...scope},other,raw));
  for(const data of ['bad',raw.replace('Originaltitel','Neu'),raw.replace('"x":10','"x":20'),raw+' ',raw.repeat(1000),null])
    assert(!await restoreSavedPaperLayout(ctx,other,data));
  for(const change of [{id:'other'},{points:4},{text:'other'},{imageDataUrl:'data:image/jpeg;base64,/9j/AAAA'}])
    assert(!await restoreSavedPaperLayout(ctx,{...other,...change},raw));
  assert(!currentLayerCard(other));
  assert(!await restoreSavedPaperLayout(ctx,q,raw));
});

import {rememberPaperAdjustment,reconcilePaperAdjustment,publicLayerCard} from './paper-flow.mjs';
import {readOriginalCrop} from './original-view.mjs';

test('explicit point and field name edits keep the original and the private editable parts on reopen',async()=>{
  const {ctx,q,crop}=await fixture();
  const marker=q.imageAlt;
  rememberPaperAdjustment(q);
  q.points=1;
  rememberPaperAdjustment(q);
  q.points=2.5;
  rememberPaperAdjustment(q);
  q.text=q.text.replace(/Antwortfelder: .+$/u,'Antwortfelder: Weg · Ergebnis');
  assert.equal(await readOriginalCrop(q),null);
  assert(await reconcilePaperAdjustment(q,current));
  assert.notEqual(q.imageAlt,marker);
  assert.deepEqual((await readOriginalCrop(q)).fields,crop.fields);
  assert(currentLayerCard(q));
  const raw=await savedPaperLayout(ctx,q);
  const reopened=structuredClone(q);
  assert(await restoreSavedPaperLayout(ctx,reopened,raw));
  assert.equal(currentLayerCard(reopened).base.points,2.5);
  assert.equal(currentLayerCard(reopened).base.text,q.text);
});
test('undo after score change restores the prior pixels and keeps the new score',async()=>{
  const {q,items,crop}=await fixture();
  const edits=[{...items[0],text:'Korrigierte Aufgabe'}];
  assert(await applyLayerChange(q,currentLayerCard(q),{edits,imageDataUrl:'data:image/jpeg;base64,/9j/AAAA'},current));
  rememberPaperAdjustment(q);q.points=5;
  assert(await reconcilePaperAdjustment(q,current));
  assert.equal((await readOriginalCrop(q)).imageDataUrl,q.imageDataUrl);
  assert(await applyLayerChange(q,currentLayerCard(q),{edits:[]},current));
  assert.equal(q.points,5);
  assert.equal((await readOriginalCrop(q)).imageDataUrl,crop.imageDataUrl);
});
test('new private grading guidance stays private after a score update',async()=>{
  const {q,ctx}=await fixture();
  rememberPaperAdjustment(q);q.points=4;q.acceptedAnswers=['private answer'];
  assert(await reconcilePaperAdjustment(q,current));
  assert(publicLayerCard(q));
  assert.doesNotMatch(await savedPaperLayout(ctx,q),/private answer/);
});
test('never bless stale, changed, unbound, concurrent or relabelled-to-fewer originals',async()=>{
  for(const kind of ['stale','replace','body','unbound','abort','count','id','race']){
    const {q}=await fixture();
    if(kind==='stale')q.points=9;
    if(kind!=='unbound')rememberPaperAdjustment(q);
    const alt=q.imageAlt;
    q.points=5;
    if(kind==='replace')q.imageDataUrl='data:image/jpeg;base64,/9j/AAAA';
    if(kind==='body')q.text='Neue Aufgabe\nAntwortfelder: A · B';
    if(kind==='count')q.text=q.text.split('\nAntwortfelder:')[0];
    if(kind==='id')q.id='another-card';
    const ok=reconcilePaperAdjustment(q,()=>kind!=='abort');
    if(kind==='race')q.points=7;
    assert.equal(await ok,false,kind);
    assert.equal(q.imageAlt,alt,kind);
    assert.equal(await readOriginalCrop(q),null,kind);
  }
});
