import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {models} from './raum.mjs';
import {mounts} from './raum-ui.mjs';

const [weg,schnitt,bezug,uhr,reise]=models;
const variants=m=>Array.from({length:20},(_,i)=>m.make(i));

for(const model of models) test(model.id+' · 20 Aufgaben und vier Bewertungsfälle',()=>{
  const tasks=variants(model);
  assert.equal(new Set(tasks.map(x=>x.prompt)).size,20);
  assert.equal(new Set(tasks.map(x=>JSON.stringify(x.data))).size,20);
  assert.throws(()=>model.make(20),RangeError);
  for(const task of tasks) {
    const {data,solution,alternative,partial,wrong}=JSON.parse(JSON.stringify(task));
    assert.deepEqual(task.data,data);
    assert.deepEqual([solution,alternative,partial,wrong].map(a=>model.gradeAnswer(data,a)),[2,2,1,0]);
    assert.notDeepEqual(solution,alternative);
    for(const a of [null,false,undefined,NaN,'2',[],{},[false,NaN],{...solution,points:2},[solution,wrong,null]]){
      assert.equal(model.gradeAnswer(data,a),0);
    }
    assert.equal(typeof mounts[model.id],'function');
  }
});
test('Weg · diagonale, rückläufige und zu lange Abkürzungen blockieren',()=>{
  for (const {data,solution:[[x],[,y]]} of variants(weg)) {
    for(const bad of [[[x,y]],[[x,0],[0,y],[0,0]],[[x,0],[-x,0]],[[0,0]],[[x,0],[0,NaN]]]) {
      assert.equal(weg.gradeAnswer(data,bad),0);
    }
    assert.equal(weg.gradeAnswer(data,[[0,y]]),1);
    assert.equal(weg.gradeAnswer(data,[[0,y],[x,0]]),2);
  }
});
test('Schnitte · alle 8.820 Kantenpaare, beide Reste und Größenvergleich',()=>{
  for(const {data} of variants(schnitt)) {
    let successes=0;
    for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){
      const expected=i===0||j===0||i===20||j===20?0:
        Number(data.larger==='A'?i>j:j>i)+Number((i+j)*2.5===data.percent);
      assert.equal(schnitt.gradeAnswer(data,[i,j]),expected);
      if(expected===2)successes++;
    }
    assert.ok(successes>=2);
  }
});
test('Bezugsgröße · variable Nenner und unabhängige Teilantworten',()=>{
  for(const {data,solution} of variants(bezug)){
    assert.notEqual(data.sample,data.group);
    for(let den=1;den<=16;den++)for(let num=0;num<=den;num++){
      assert.equal(bezug.gradeAnswer(data,{den,num,count:null}),Number(num/den===data.riders/data.sample));
    }
    assert.equal(bezug.gradeAnswer(data,{num:0,den:4,count:solution.count}),1);
    assert.equal(bezug.gradeAnswer(data,{...solution,den:0}),0);
  }
});
test('Uhr · volle Stunden, Viertelstunden und Wechsel über 12',()=>{
  const tasks=variants(uhr);
  assert.ok(tasks.some(t=>t.data.endText.includes('quarter')));
  assert.ok(tasks.some(t=>t.solution.dial<120));
  assert.deepEqual(tasks[0].data,{startText:'twenty past one',endText:'twenty-five past two'});
  assert.equal(uhr.gradeAnswer(tasks[0].data,{dial:145,h:null,m:65}),2);
  assert.equal(uhr.gradeAnswer(tasks[0].data,{dial:145,h:0,m:5}),1);
  assert.equal(uhr.gradeAnswer(tasks[0].data,{dial:145,h:2,m:-55}),0);
});
test('Reise · gleiche englische Wörter in verschiedenen Zusammenhängen',()=>{
  for(const {data,solution} of variants(reise)){
    assert.equal(reise.gradeAnswer(data,{text:' ',clue:null}),0);
    assert.equal(reise.gradeAnswer(data,{...solution,text:'  '+solution.text.toUpperCase()+' '}),2);
    assert.equal(reise.gradeAnswer(data,{...solution,text:'Unbekannt'}),1);
  }
  const bank=reise.make(0);
  assert.equal(reise.gradeAnswer(bank.data,{...bank.solution,text:'das Flussufer'}),2);
  assert.equal(reise.gradeAnswer(bank.data,{...bank.solution,text:'Geldinstitut'}),1);
});

// Optional existing jsdom installation. No downloading and no external content.
const require=createRequire(import.meta.url);
let JSDOM;
try {({JSDOM}=require(process.env.JSDOM_PATH||'jsdom'))} catch(e) { if(process.env.JSDOM_PATH) throw e; }
test('Alle 100 Interaktionen per Tasten und Felder bedienen und wieder öffnen', {skip:!JSDOM},()=>{
  const dom=new JSDOM('<div id="slot"></div>');
  const previous=globalThis.document;
  try {
    globalThis.document=dom.window.document;
    const slot=document.getElementById('slot');
    const buttons=()=>[...slot.querySelectorAll('button')];
    const click=(i,times=1)=>{for(let k=0;k<times;k++)buttons()[i].click()};
    const put=(i,v)=>{
      const el=slot.querySelectorAll('input')[i];
      el.value=String(v);
      el.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
    };
    for(const model of models)for(const {data,solution} of variants(model)){
      let current=null;
      mounts[model.id](slot,data,a=>{current=a},null);
      assert.equal(current,null);
      switch(model.id){
        case 'weg':{
          const [[x],[,y]]=solution;
          click(x<0?0:1,Math.abs(x)); click(y<0?2:3,Math.abs(y));break;
        }
        case 'schnitt':put(0,solution[0]);put(1,solution[1]);break;
        case 'bezug':put(0,solution.den);put(1,solution.num);put(2,solution.count);break;
        case 'uhr':click(4);click(1,Math.floor(solution.dial/60));click(3,(solution.dial%60)/5);put(0,solution.h);put(1,solution.m);break;
        case 'reise':put(0,solution.text);click(solution.clue);break;
      }
      assert.deepEqual(current,solution);
      assert.equal(model.gradeAnswer(data,current),2);
      const prior=slot.textContent, fields=[...slot.querySelectorAll('input')].map(e=>e.value);
      mounts[model.id](slot,data,()=>assert.fail('Antwort beim Öffnen verändert'),JSON.parse(JSON.stringify(current)));
      assert.equal(slot.textContent,prior);
      assert.deepEqual([...slot.querySelectorAll('input')].map(e=>e.value),fields);
    }
  } finally {globalThis.document=previous;dom.window.close()}
});
test('Reise · zusätzliche Synonyme und geänderte Kontexte benötigen Handprüfung',()=>{
  const {data,solution}=reise.make(0);
  assert.equal(reise.reviewReason(data,solution),'');
  assert.equal(reise.reviewReason(data,{text:'   ',clue:0}),'');
  assert.match(reise.reviewReason(data,{text:'Uferbereich',clue:0}),/Übersetzung/);
  const edit={...data,target:'We were sitting on the bank.'};
  assert.equal(reise.gradeAnswer(edit,solution),2);
  assert.match(reise.reviewReason(edit,solution),/Kontext/);
  assert.equal(reise.gradeAnswer({...data,sceneId:null},solution),0);
});
test('Eingaben · beide Wischrichtungen und Stundenwechsel am Zifferblatt', {skip:!JSDOM},()=>{
  const dom=new JSDOM('<div></div>'), previous=globalThis.document;
  try {
    globalThis.document=dom.window.document;
    const slot=document.querySelector('div');
    let answer;
    function gesture(type,x,y){
      const svg=slot.querySelector('svg');
      svg.setPointerCapture=()=>{};
      svg.getBoundingClientRect=()=>({left:0,top:0,width:304,height:304});
      const e=new dom.window.Event(type,{bubbles:true});
      Object.assign(e,{isPrimary:true,pointerId:1,clientX:x,clientY:y});
      svg.dispatchEvent(e);
    }
    for (const {data,alternative} of variants(weg)){
      mounts.weg(slot,data,a=>{answer=a},null);
      for(const [x,y] of alternative){
        gesture('pointerdown',x<0?245:32,y>0?245:32);
        gesture('pointerup',(x<0?245:32)+32*x,(y>0?245:32)-32*y);
      }
      assert.deepEqual(answer,alternative);
    }
    mounts.uhr(slot,uhr.make(0).data,a=>{answer=a},null);
    gesture('pointerdown',100,62);
    assert.equal(answer.dial,55);
    gesture('pointermove',152,50);
    assert.equal(answer.dial,60);
    gesture('pointermove',100,62);
    assert.equal(answer.dial,55);
  } finally {globalThis.document=previous;dom.window.close()}
});

test('Uhr · 20 Ausdrücke aus zehn API-Zuordnungen gegen unabhängig abgelesene Uhrzeiten',()=>{
  const ends = ['02:25','06:55','02:10','04:40','08:15','10:25','03:20','05:45','01:30','05:25',
    '01:55','06:20','07:10','09:30','02:45','08:25','11:20','06:05','05:30','09:40'];
  const starts = ['01:20','05:45','12:55','03:20','06:50','08:55','01:45','04:05','11:45','03:35',
    '12:00','05:15','06:00','08:15','01:25','07:00','09:50','04:30','03:50','07:55'];
  const read = text => (Number(text.slice(0,2))%12)*60 + Number(text.slice(3));
  variants(uhr).forEach(({data,solution},i)=>{
    const dial=read(ends[i]), m=(dial-read(starts[i])+720)%720;
    assert.equal(solution.dial,dial);
    assert.equal(uhr.gradeAnswer(data,{dial,h:0,m}),2);
    assert.equal(uhr.gradeAnswer(data,{dial,h:1,m:m-60}),2);
    assert.equal(uhr.gradeAnswer(data,{dial:read(starts[i]),h:0,m}),1);
    assert.equal(uhr.gradeAnswer(data,{dial,h:0,m:m-5}),1);
  });
});
test('Wald · 10 unabhängige Zielorte, bisherige 10 Wege erhalten, keine doppelten Koordinaten',()=>{
  const tasks=variants(weg);
  const old = [[1,1,3,5],[7,1,5,3],[1,7,3,2],[7,7,5,4],[1,1,4,7],[7,1,4,5],[1,7,4,5],[7,7,4,2],[1,1,5,4],[7,1,3,7]];
  const forest = [[1,1,2,4],[1,1,5,0],[2,2,1,3],[2,1,3,4],[1,2,3,4],[1,1,4,4],[1,2,4,1],[2,1,4,4],[2,2,3,4],[1,1,3,5]];
  const views=new Set();
  for(const [i,{data,solution,wrong,prompt}] of tasks.entries()){
    const [x,y,X,Y]=i===0?[2,1,7,5]:[...old,...forest][i];
    assert.deepEqual(data.start,[x,y]);
    assert.deepEqual(data.target,[X,Y]);
    assert.deepEqual(solution,[[X-x,0],[0,Y-y]]);
    if(i<10)assert.deepEqual(data,{start:[x,y],target:[X,Y]});
    else assert.ok(prompt.includes(data.context));
    views.add([...data.start,...data.target].join(','));
    assert.ok(wrong[0][0]!==0 && wrong[1][1]!==0);
    assert.ok([x+wrong[0][0],y+wrong[1][1]].every(n=>n>=0 && n<=8));
    assert.equal(weg.gradeAnswer(data,[solution[0],wrong[1]]),1);
    assert.equal(weg.gradeAnswer(data,[wrong[0],solution[1]]),1);
    assert.equal(weg.gradeAnswer(data,[solution[0],[0,9-y]]),0);
    assert.equal(weg.gradeAnswer(data,[[0,Y-y],[-1-x,0]]),0);
  }
  assert.equal(views.size,20);
  assert.equal(tasks[13].data.context,'Pilzforschung');
  assert.equal(tasks[19].data.context,'Farne');
  for(const previous of old)assert.ok(views.has(previous.join(',')));
});

test('Reise · der Beleg passt zum Kontext und die Nummer verrät seine Position nicht',()=>{
  const clues = ['river','account','seats','football team','bedrooms','hills','grams','dark','railway',
    'football skills','reserve','chapter','left','mistake','coins','different bus','our car','trees','score','candle'];
  const firstByParity=[0,0];
  for(const [seed,word] of clues.entries()){
    const {data}=reise.make(seed);
    const clue=data.sentences.findIndex(text=>text.includes(word));
    assert.notEqual(clue,-1);
    assert.equal(reise.gradeAnswer(data,{text:'',clue}),1);
    assert.equal(reise.gradeAnswer(data,{text:'',clue:1-clue}),0);
    if(clue===0) firstByParity[seed%2]++;
  }
  assert.deepEqual(firstByParity,[5,5]);
});

test('Zahleneingaben · ungültige zweite Eingabe von echter Teilantwort unterscheiden',async()=>{
  const {execute}=await import('./kern.mjs');
  for(const [id,partial,invalid] of [
    ['uhr',{dial:145,h:null,m:null},[{h:2,m:0},{h:2,m:-55},{m:120},{m:1.5},{h:'1'},{extra:1}]],
    ['bezug',{num:2,den:5,count:null},[{count:36},{count:-1},{count:1.5},{count:'14'},{extra:1}]]
  ]){
    const {revision}=execute({op:'open',id,seed:0});
    const score=answer=>execute({op:'score',id,seed:0,revision,answer});
    assert.equal(score(partial).points,1);
    for(const bad of invalid){
      const reply=score({...partial,...bad});
      assert.equal(reply.points,null);
      assert.match(reply.manual,/Eingabe/);
    }
  }
});
