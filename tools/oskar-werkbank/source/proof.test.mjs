import {test} from 'node:test';
import assert from 'node:assert/strict';
import {create,open} from './desk.mjs';

const example={votes:[8,5,4,1,2],sizes:[10,8,7,9,4],repeat:0,at:2,target:24};
test('Nur die große Lücke erlaubt hier eine Widerlegung. Die Abschrift fällt mit dem Original aus.',async()=>{
  for(const [request,range,after,points] of [[3,[18,22,0],[10,24,1],7],[4,[19,28,1],[11,30,1],6]]){
    const desk=await open(create(example),memory());
    assert.equal(desk.grade().points,0);
    for(const [key,value] of Object.entries({request,zero:request===3?21:26,confirm:true,cut:2,
      low:range[0],high:range[1],result:range[2],seal:true,min:after[0],max:after[1],next:after[2]}))
      await desk.send(desk.view().revision,{key,value});
    assert.equal(desk.grade().points,points);
  }
});
function memory(){
 let saved=null;
 return {read:()=>saved,save:(rev,data)=>{if((saved?.revision??0)!==rev)return false;saved=structuredClone(data);return true}};
}

import {mount} from './view.mjs';
import {read} from './reader.mjs';
import {variants,draft} from './author.mjs';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

function fakeUI(desk){
  const element=()=>({dataset:{},children:[],append(child){this.children.push(child)},style:{},focus(){},setAttribute(){}});
  const root={...element(),ownerDocument:{createElement:element},replaceChildren(){this.children=[]}};
  mount(root,desk.view(),desk.send);
  function all(el){return [el,...el.children.filter(x=>typeof x==='object').flatMap(all)]}
  return async(key,value)=>{
    const el=all(root).find(x=>x.dataset.key===key);
    assert.ok(el&&!el.disabled,key);
    const before=desk.view().revision;
    if(el.onclick)await el.onclick();
    else{
      assert.ok(el.children.some(c=>c.value===String(value)),key);
      el.value=String(value);
      await el.onchange();
    }
    assert.equal(desk.view().revision,before+1);
  };
}
async function run(recipe,alternative=false){
  const dir=mkdtempSync(join(tmpdir(),'source-test-')),path=join(dir,'record.json');
  const storage={
    read:()=>existsSync(path)?JSON.parse(readFileSync(path,'utf8')):null,
    save(rev,data){
      if((this.read()?.revision??0)!==rev)return false;
      writeFileSync(path,JSON.stringify(data));
      return true;
    }
  };
  try{
    let desk=await open(recipe,storage);
    for(let i=0;i<3;i++){
      const click=fakeUI(desk);
      const fields=read(desk.view(),alternative);
      for(const [key,value] of Object.entries(fields))await click(key,value);
      const previous=desk.view();
      desk=await open(recipe,storage);
      assert.deepEqual(desk.view(),previous);
    }
    assert.equal(desk.grade().points,7);
    return desk.view().answer;
  }finally{rmSync(dir,{recursive:true,force:true})}
}
test('20 Fälle, zwei mögliche Anfragen bei fünf Fällen, jedes Mal öffnen und fortsetzen',async()=>{
  const results=new Set(),routes=new Set();
  let extra=0;
  for(const recipe of variants()){
    const solution=await run(recipe);
    results.add(solution.result);
    routes.add([solution.cut,recipe.order[recipe.repeat],recipe.order[recipe.withdraw],solution.request].join('/'));
    const other=read((await open(recipe,memory())).view(),true);
    if(other.request!==solution.request){
      extra++;
      await run(recipe,true);
    }
  }
  assert.equal(extra,5);
  assert.equal(results.size,3);
  assert.equal(routes.size,20);
});
test('Zwei nach dem Löser ergänzte Fälle, unabhängige gleiche Zahlen und exakte Schwelle',async()=>{
  assert.throws(()=>create({votes:[1,1,1,0,0],sizes:[1,2,2,1,1],at:3,repeat:1,target:5}));
  await run({votes:[1,2,2,0,0],sizes:[1,2,2,1,1],at:3,repeat:1,target:7,withdraw:0,
    order:[0,1,2,4,3]});
  const b=await run({votes:[30,30,30,30,0],sizes:[30,30,30,30,1],at:1,repeat:0,target:120,withdraw:2});
  assert.equal(b.result,2);
});
test('Gleiche Antwort der angefragten Liste, dieselben Folgeeingaben, andere Beweiskraft',async()=>{
  for(const request of [3,4]){
    const desk=await open({...example,votes:[8,5,4,1,1]},memory());
    for(const [key,value] of Object.entries({request,zero:21,confirm:true,cut:2,low:18,high:22,result:0}))
      await desk.send(desk.view().revision,{key,value});
    assert.equal(desk.view().reply,1);
    assert.equal(desk.grade().points,request===3?5:1);
  }
});
test('Kein Wechsel nach Aufdeckung, keine Punkte für ein bloßes Urteil, kein Überschreiben',async()=>{
  const store=memory(),desk=await open(example,store),other=await open(example,store);
  const act=(key,value)=>desk.send(desk.view().revision,{key,value});
  await assert.rejects(act('confirm',true));
  await assert.rejects(act('request',2));
  await act('request',3);
  await assert.rejects(other.send(0,{key:'request',value:4}));
  assert.equal(other.view().answer.request,null);
  await act('zero',21);
  await act('request',4);
  assert.equal(desk.view().answer.zero,null);
  await act('undo',true);
  assert.equal(desk.view().answer.zero,21);
  await act('confirm',true);
  await assert.rejects(act('undo',true));
  await assert.rejects(act('request',4));
  await assert.rejects(act('points',7));
  await assert.rejects(act('min',5));
  await act('result',0);
  await act('cut',0);
  assert.equal(desk.grade().points,2);
  await assert.rejects(open({...example,target:23},store));
});
test('Änderung und Rücknahme, unzulässige Änderung bewahrt letzte Fassung',async()=>{
  const author=draft(example);
  const before=await run(author.read());
  const changed=author.edit({votes:[8,5,4,7,2]});
  assert.equal(before.result,0);
  assert.equal((await run(changed)).result,2);
  for(const patch of [{sizes:[10,8,7,9,10]},'Bild entfernen','Tausche das Bild aus',{target:14},{order:[0,0,1,2,3]}])
    assert.throws(()=>author.edit(patch));
  assert.deepEqual(author.read(),changed);
  assert.deepEqual(await run(author.edit('Rückgängig')),before);
  assert.notDeepEqual(await run(author.edit('Andere Zahlen')),before);
});
test('2000 deterministische Streuversuche über zulässige Felder',async()=>{
  let seed=493;
  const choose=n=>(seed=seed*16807%2147483647)%n;
  for(const r of variants())for(let i=0;i<100;i++){
    const d=await open(r,memory());
    const pick=()=>choose(r.sizes.reduce((a,b)=>a+b)+1);
    for(const [key,value] of Object.entries({request:r.order[3+choose(2)],zero:pick(),confirm:true,
      cut:choose(4),low:pick(),high:pick(),result:choose(3),seal:true,min:pick(),max:pick(),next:choose(3)}))
      await d.send(d.view().revision,{key,value});
    assert.ok(d.grade().points<7);
  }
});
test('Vor Öffnung sind geänderte Antworten unsichtbar. Ein fehlgeschlagener Schreibvorgang öffnet keine Liste.',async()=>{
  const storage=memory(),desk=await open(example,storage);
  const second=await open({...example,votes:[8,5,4,8,1]},memory());
  assert.deepEqual(desk.view(),second.view());
  await desk.send(0,{key:'request',value:3});
  await desk.send(1,{key:'zero',value:21});
  storage.save=()=>false;
  await assert.rejects(desk.send(2,{key:'confirm',value:true}));
  assert.equal(desk.view().reply,null);
  assert.deepEqual((await open(example,storage)).view(),desk.view());
});
