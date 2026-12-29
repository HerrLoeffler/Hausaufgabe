import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAttempt} from './attempt.mjs';
import {trial,recipeFor} from './core.mjs';
import {plans,infer} from './blind.mjs';
import {mount} from './view.mjs';

// Minimal simulated controls, no claims about layout, native pickers or hardware.
function surface(){
  const nodes=[];
  const doc={
    createElement(tag){
      const el={tag,style:{},append(){},focus(){},setAttribute(k,v){this[k]=v}};
      nodes.push(el);
      return el;
    },
    createElementNS(_,tag){return this.createElement(tag)}
  };
  const root={ownerDocument:doc,append(){},replaceChildren(){nodes.length=0}};
  const all=tag=>nodes.filter(n=>n.tag===tag);
  return {root,all};
}
function student({all}) {
  const values=text=>text.match(/\d+/g).map(Number);
  const heights=values(all('p')[1].textContent);
  const width=values(all('p')[2].textContent)[1];
  const options=all('option').filter(x=>x.value!=='').map(x=>Number(x.value));
  return {lamps:heights.slice(0,4),sensor:heights[4],width,min:Math.min(...options),max:Math.max(...options)};
}
function controls({all}){
  return {
    async choose(i,value){
      const field=all('select')[i];
      field.value=String(value);
      await field.onchange();
    },
    click:label=>all('button').find(b=>b.textContent===label).onclick()
  };
}
async function play(recipe){
  const folder=await mkdtemp(join(tmpdir(),'oskar-sicht-'));
  const file=join(folder,'synthetic.json');
  try {
    const storage={
      async read(){
        try{return JSON.parse(await readFile(file,'utf8'))}
        catch(e){if(e.code==='ENOENT') return null;throw e}
      },
      // Sequential test double. No concurrency claim for this file backend.
      async compareAndSet(revision,record){
        if(((await this.read())?.log.length??0)!==revision) return false;
        await writeFile(file,JSON.stringify(record));
        return true;
      }
    };
    const screen=surface();
    const {choose,click}=controls(screen);
    async function resume(){
      const host=await openAttempt(recipe,storage);
      mount(screen.root,host.snapshot(),host.submit);
    }
    await resume();
    const visible=student(screen);
    const plan=plans(visible)[0];
    await choose(0,plan.bottom[0]);
    await choose(5,plan.bottom[1]);
    for(let i=0;i<2;i++) for(let j=0;j<4;j++) await choose(5*i+1+j,plan.forecast[i][j]);
    await resume();
    await click('Rückgängig');
    await choose(9,plan.forecast[1][3]);
    await click('Beide Messungen ausführen');
    await resume();
    const observed=screen.all('p').filter(p=>p.textContent.includes('Sensor war')).map(p=>Number(p.textContent.endsWith('dunkel')));
    const {lamp,edges}=infer(visible,plan,observed);
    await choose(0,lamp);
    await choose(1,edges[0]);
    await resume();
    await choose(2,edges[1]);
    assert.doesNotMatch(screen.all('p').map(p=>p.textContent).join(' '),/Punkte|falsch|richtig|Lösung/);
    const saved=trial(recipe,await storage.read());
    assert.equal(saved.grade().points,6);
    assert.deepEqual(saved.view().answer.edges,edges);
  } finally {await rm(folder,{recursive:true,force:true})}
}

test('Bedienelemente simuliert, echte lokale JSON-Speicherung, Neustart vor und nach Messung',async()=>{
  for(let i=0;i<20;i++) await play(recipeFor(i,[1,3,2,0,3,1,0,2,1,2,3,0,0,2,1,3,2,3,0,1][i]));
});
test('Zwei nach Entwicklung des Lösers getrennt angelegte Geometrien außerhalb der Tabelle',async()=>{
  await play({lamps:[49,43,59,53],sensor:50,width:5,source:2});
  await play({lamps:[55,47,51,41],sensor:52,width:5,source:0});
});

test('Verspätete Eingaben, Schreibfehler und fremde Felder ändern die bindende Messung nicht',async()=>{
  let saved=null,offline=true;
  const storage={
    read:async()=>saved,
    async compareAndSet(rev,record){
      if(offline) throw Error('offline');
      if((saved?.log.length??0)!==rev)return false;
      saved=record;
      return true;
    }
  };
  const r=recipeFor(0,3);
  const a=await openAttempt(r,storage),b=await openAttempt(r,storage);
  const action={op:'set',index:0,value:a.snapshot().task.min};
  await assert.rejects(a.submit(0,action),/offline/);
  assert.deepEqual(a.snapshot(),b.snapshot());
  offline=false;
  const first=a.submit(0,action);
  await assert.rejects(a.submit(0,action),/schon gespeichert/);
  await first;
  await assert.rejects(b.submit(0,action),/neu öffnen/);
  await assert.rejects(a.submit(1,{...action,points:6}));
  assert.equal(saved.log.length,1);
  assert.doesNotMatch(JSON.stringify(a.snapshot()),/source|binding|grade|points/);
});
