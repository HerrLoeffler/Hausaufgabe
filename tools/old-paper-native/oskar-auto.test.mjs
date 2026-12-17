import {test} from 'node:test';
import assert from 'node:assert/strict';
import {proposeOskar,coversTableCells} from './oskar-auto.mjs';
import {modelSuggestions} from './paper-check.mjs';

const wishes=modelSuggestions({issues:['table','points','labels','steps','answer'].map(format=>({format})),hints:[]}).map(x=>x.wish);
const wish=wishes[0];
function fixture(){
  const id='00000000-0000-4000-8000-000000000001';
  const offer={status:'idle',enabled:true,inFlight:false,wishReady:true,reservedMicros:0,limitMicros:450000,
    stepToken:'initial',once:{id,op:'wish',modelId:null,limitMicros:2000000,until:Date.now()+60000}};
  const running={id,wish,status:'running',phase:'wish',gate:{kind:'wish',canContinue:true},
    limitMicros:2000000,spentMicros:0,reservedMicros:0,calls:[],enabled:true,inFlight:false,stepToken:'work'};
  const options=Array.from({length:8},(_,i)=>({family:i===3?'balance':'order',title:'Vorschlag '+i}));
  const chosen={...running,status:'choose',spentMicros:8500,calls:[{role:'oskar'}],stepToken:'choice',options};
  const rows={status:offer,wish:running,step:chosen,receipt:chosen};
  const requests=[];
  const opts={wish,current:()=>true,call:async payload=>{
    requests.push(payload);
    const row=rows[payload.op];
    if(row instanceof Error)throw row;
    return structuredClone(row);
  },convert:dto=>({title:dto.title,question:{type:'visual',text:'Fülle die Tabelle aus.',points:2,visualTask:'{}'}})};
  return {opts,requests,rows,ops:()=>requests.map(x=>x.op)};
}
test('only fixed requests prepare the displayed server offer, no implicit start',async()=>{
  assert.equal(wishes.length,5);
  for(const neutral of wishes){
    const f=fixture(),p=await proposeOskar({...f.opts,wish:neutral});
    assert.equal(p.status,'pending');
    assert.equal(p.limitMicros,2000000);
    assert.match(p.message,/2,00 USD/);
    assert.deepEqual(f.ops(),['status']);
  }
  for(const text of [wish+' Max',undefined,'',{},'Persönliche Antwort']){
    const f=fixture();
    assert.equal((await proposeOskar({...f.opts,wish:text})).status,'unavailable');
    assert.deepEqual(f.ops(),[]);
  }
});
test('single explicit start, fresh binding, one provider step and one optional editable copy',async()=>{
  const f=fixture(),p=await proposeOskar(f.opts);
  const [a,b]=await Promise.all([p.confirm(),p.confirm()]);
  assert.equal(a.status,'ready');assert.equal(a.title,'Vorschlag 3');
  assert.equal(a.question.type,'visual');assert.equal(b.status,'unavailable');
  assert.deepEqual(f.ops(),['status','status','wish','step']);
  const common={action:'generateRecipe',workshop:1,id:f.rows.wish.id};
  assert.deepEqual(f.requests[2],{...common,op:'wish',wish,confirm:true,stepToken:'initial'});
  assert.deepEqual(f.requests[3],{...common,op:'step',stepToken:'work'});
});
test('blocked, occupied, expired or changed offers fail closed',async()=>{
  for(const patch of [{enabled:false},{wishReady:false},{inFlight:true},{reservedMicros:1},
    {status:'running'},{status:'blocked'},{status:'choose'},{stepToken:''},{once:null}]){
    const f=fixture();Object.assign(f.rows.status,patch);
    assert.equal((await proposeOskar(f.opts)).status,'unavailable');assert.deepEqual(f.ops(),['status']);
  }
  for(const patch of [{id:'wrong'},{modelId:'other'},{until:0},{limitMicros:3000000},{op:'research'}]){
    const f=fixture();Object.assign(f.rows.status.once,patch);
    assert.equal((await proposeOskar(f.opts)).status,'unavailable');
  }
  for(const patch of [{stepToken:'new'},{wishReady:false},{reservedMicros:1}]){
    const f=fixture(),p=await proposeOskar(f.opts);
    Object.assign(f.rows.status,patch);
    assert.equal((await p.confirm()).status,'unavailable');assert.deepEqual(f.ops(),['status','status']);
  }
});
test('server permission failure, account change and declined authority never start work',async()=>{
  const f=fixture();f.rows.status=new Error('private');
  assert.equal((await proposeOskar(f.opts)).status,'unavailable');
  const g=fixture(),p=await proposeOskar({...g.opts,current:()=>g.ops().length<2});
  assert.equal((await p.confirm()).status,'unavailable');assert.deepEqual(g.ops(),['status','status']);
  const h=fixture();await proposeOskar({...h.opts,authorize:()=>false});
  assert.deepEqual(h.ops(),['status']);
});
test('only the exact displayed grant may be used, even if its replacement costs less',async()=>{
  for(const patch of [{limitMicros:450000},{until:Date.now()+90000},{id:'00000000-0000-4000-8000-000000000003'}]){
    const f=fixture(),p=await proposeOskar(f.opts);
    Object.assign(f.rows.status.once,patch);
    assert.equal((await p.confirm()).status,'unavailable');
    assert.deepEqual(f.ops(),['status','status']);
  }
  const f=fixture();f.rows.status.once.limitMicros=450000;
  assert.match((await proposeOskar(f.opts)).message,/0,45 USD/);
});
test('do not advance unrelated, unconfirmed, charged or blocked work',async()=>{
  for(const patch of [{id:'other'},{wish:'other'},{gate:{canContinue:false}},{phase:'remy'},
    {calls:[{}]},{spentMicros:50},{reservedMicros:1},{batchId:'other'},{ziel:{}},{recheck:{}},{stepToken:'initial'}]){
    const f=fixture();Object.assign(f.rows.wish,patch);
    const p=await proposeOskar(f.opts);
    assert.equal((await p.confirm()).status,'pending');
    assert.deepEqual(f.ops(),['status','status','wish']);
  }
});
test('lost response or stalled step never triggers blind retry or leaks server text',async()=>{
  for(const op of ['wish','step']){
    const f=fixture();f.rows[op]=new Error('private provider details');
    const p=await proposeOskar(f.opts),r=await p.confirm();
    assert.equal(r.status,'pending');assert.doesNotMatch(r.message,/private/);
    await p.confirm();assert.equal(f.ops().filter(x=>x===op).length,1);
  }
  const f=fixture();f.rows.step=f.rows.wish;
  assert.equal((await proposeOskar({...f.opts,authorize:()=>true})).status,'pending');
  assert.deepEqual(f.ops(),['status','status','wish','step']);
});
test('in-flight work is only polled by receipt, bounded to two reads',async()=>{
  const f=fixture();f.rows.step={...f.rows.wish,inFlight:true};f.rows.receipt=f.rows.step;
  const p=await proposeOskar(f.opts);
  assert.equal((await p.confirm()).status,'pending');
  assert.deepEqual(f.ops(),['status','status','wish','step','receipt','receipt']);
});
test('no transfer with editor gaps, unsupported series, extra keys or account change',async()=>{
  for(const convert of [()=>{throw Error('private')},()=>({editorGap:'missing'}),dto=>{
    const x=fixture().opts.convert(dto);x.question.authorId='private';return x;
  }]){
    const f=fixture(),p=await proposeOskar({...f.opts,convert});
    assert.equal((await p.confirm()).status,'failed');
  }
  const g=fixture();g.rows.step.options.forEach(x=>x.family='parabel');
  assert.equal((await (await proposeOskar(g.opts)).confirm()).status,'failed');
  let live=true;
  const f=fixture();
  const p=await proposeOskar({...f.opts,current:()=>live,convert:dto=>{live=false;return f.opts.convert(dto)}});
  assert.equal((await p.confirm()).status,'unavailable');
});

test('a visual alternative must cover each expected table cell exactly once',()=>{
  const cells=Array.from({length:6},(_,i)=>({id:'c'+i,input:true}));
  const q={type:'visual',visualTask:JSON.stringify({format:'table',spec:{rows:[cells]},solution:{cells}})};
  assert(coversTableCells(q,6));
  for(const n of [0,2,7,13,undefined])assert(!coversTableCells(q,n));
  for(const broken of ['{}','bad',q.visualTask.replace('c0','c1'),q.visualTask.replace('table','balance')])
    assert(!coversTableCells({...q,visualTask:broken},6));
});
