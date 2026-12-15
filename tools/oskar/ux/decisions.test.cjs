'use strict';
// A network-free contract test. Real layout, focus visibility and native form behaviour require a browser.
const source=require('node:fs').readFileSync(__dirname+'/decisions.js','utf8');
const test=require('node:test');
function ok(v,message='unexpected state'){if(!v)throw Error(message)}
function equal(a,b){ok(JSON.stringify(a)===JSON.stringify(b),JSON.stringify({actual:a,expected:b}))}
const card=(id,rest={})=>({id,title:'Aufgabe '+id,field:'Musik',source:'KI',lens:'Gegenprobe',version:1,view:'Zeitachse',
 tactic:'Vorhersagen',scene:'Vergleiche die Tonspuren.',why:'Prüft eine Vorhersage.',verdict:'recommended',
 score:{total:31,blocked:[],open:[],criteria:[{name:'Lösung',score:3,reason:'eindeutig'}],variants:20,blind:2},...rest});
function state(cards=[card('A'),card('B')],top=['A','B']){
 return {role:'admin',version:5,latest:'r',round:{id:'r',at:10,plans:cards,status:'done',cost:1200,
 lab:{cards,top,revision:8,count:cards.length,variants:40,explored:100,blind:4}},memory:{active:1}};
}
function mount(...responses){
 const doc={};const win={confirm:()=>true,crypto:{randomUUID:()=>'r'}};
 const node=(tag,value='')=>({
  tag,value,children:[],dataset:{},classList:{add(){}},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(){},
  set textContent(v){this.value=v;this.children=[]},get textContent(){return this.value+this.children.map(c=>c.textContent).join('')},
  replaceChildren(){this.children=[]},focus(){doc.activeElement=this},remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}
 });
 const add=(p,t,v='',cl='')=>{const el=node(t,v);el.className=cl;el.parent=p;p.children.push(el);return el};
 const button=(p,v,fn)=>{const b=add(p,'button',v);b.onclick=fn;return b};
 const body=node('main'),status=node('aside'),sent=[];
 const call=async m=>{sent.push(m);const r=responses.shift();if(r instanceof Error)throw r;return typeof r==='function'?r():r};
 const api=Function('win','doc','body','status','add','button','call','openStudio','openArchive','playTransfer',
 'const valid=()=>true,access=async()=>{},oskarScope="test";let dialog,busy=false;const setBusy=f=>{busy=f};'+source+';return {render,request,load}')(win,doc,body,status,add,button,call,()=>{},()=>{},()=>{});
 const nodes=e=>[e,...e.children.flatMap(nodes)];
 const find=regex=>nodes(body).find(n=>n.tag==='button'&&regex.test(n.textContent));
 const click=async rex=>{const b=find(rex);ok(b,String(rex));b.onclick();for(let i=0;i<12;i++)await Promise.resolve()};
 return {win,body,status,doc,api,sent,click,find,nodes:()=>nodes(body)};
}
test('An older response cannot trigger evaluation of another request',async()=>{
 const old=state();delete old.round.lab;const x=mount(old);
 await x.api.request({op:'roundStart',requestId:'another'});
 equal(x.sent.map(m=>m.op),['roundStart']);ok(x.status.textContent.includes('geändert'));
});
test('On role loss during evaluation no previous state is shown',async()=>{
 const d=state();delete d.round.lab;const x=mount(d,Object.assign(new Error('role'),{code:'functions/permission-denied'}));
 await x.api.request({op:'roundStart',requestId:'r'});
 equal(x.sent.map(m=>m.op),['roundStart','roundCheck']);equal(x.body.children.length,0);
 ok(x.status.textContent.includes('Administrationszugang'));
});
test('Recovery first, never initiate a paid retry in a check',async()=>{
 const d=state();d.round.status='saved';const x=mount(state());x.api.render(d);
 await x.click(/Antwort erneut prüfen/);equal(x.sent,[{op:'roundRecover',roundId:'r'}]);
 ok(x.body.textContent.includes('40 Varianten insgesamt'));ok(!x.body.textContent.includes('je 40'));
});
test('No approvals implied by an empty shortlist; release and withdrawal accessible',async()=>{
 const d=state([card('A',{vote:'accept',canRelease:true}),card('B',{vote:'accept',live:true,tactic:'Erklären'}),card('C',{verdict:'blocked'})],[]);
 const released=state([card('A',{vote:'accept',live:true}),card('B',{vote:'accept',live:true,tactic:'Erklären'})],[]);
 released.round.lab.revision=9;
 const back=state([card('A',{vote:'accept',live:false}),card('B',{vote:'accept',live:true,tactic:'Erklären'})],[]);
 back.round.lab.revision=10;
 const x=mount(released,back);x.api.render(d);ok(x.body.textContent.includes('Keine offenen Vorschläge'));
 ok(!x.find(/^Übernehmen$/));
 for(const [vote,label] of [['release',/Für Remy freigeben/],['withdraw',/Zurückziehen/]]){
  for(let n=x.find(label);n;n=n.parent)ok(n.tag!=='details');
  await x.click(label);equal(x.sent.at(-1).vote,vote);
 }
});
test('Choice is version bound; focus moves to the next open idea',async()=>{
 const after=state([card('A',{vote:'accept'}),card('B')],['B']);
 after.round.lab.revision=9;const x=mount(after);x.api.render(state());await x.click(/^Übernehmen$/);
 equal(x.sent,[{op:'roundVote',roundId:'r',revision:8,idea:'A',vote:'accept'}]);
 equal(x.doc.activeElement.textContent,'Aufgabe B');
 await x.click(/Aufgabe A/);equal(x.doc.activeElement.textContent,'Aufgabe A');ok(!x.find(/Aus Fundus entfernen|Verwerfen/));
});
test('Another idea opens in place, titles stay plain text',async()=>{
 const d=state([card('A'),card('B',{title:'<img src=x>'})],['A']);const x=mount();x.api.render(d);
 await x.click(/<img/);equal(x.doc.activeElement.textContent,'<img src=x>');equal(x.sent.length,0);ok(!source.includes('innerHTML'));
});
test('Prior unresolved cost and empty personal history can coexist',()=>{
 const x=mount();x.api.render({...state(),round:null,priorUnresolved:true});
 ok(x.body.textContent.includes('Kosten ungeklärt'));ok(x.status.textContent.includes('Noch keine eigene'));equal(x.sent.length,0);
});
test('Cancel has no effect, duplicate clicks start exactly once',async()=>{
 const x=mount(state());x.api.render(state());const b=x.find(/Neue KI-Runde/);
 x.win.confirm=()=>false;b.onclick();equal(x.sent.length,0);
 x.win.confirm=()=>true;b.onclick();b.onclick();for(let i=0;i<12;i++)await Promise.resolve();
 equal(x.sent.map(m=>m.op),['roundStart']);equal(x.sent[0].confirm,true);
});
test('Morning actions are bound to their date, including the batch',async()=>{
 const d=state();d.round.day='2026-12-15';const x=mount(d);x.api.render(d);
 await x.click(/Alle 2 Empfehlungen/);equal(x.sent,[{op:'roundVote',roundId:'r',revision:8,idea:'top',vote:'accept',day:'2026-12-15'}]);
});
test('A pending session cannot trigger a new paid request',()=>{
 const x=mount();x.api.render({...state(),busy:true});ok(!x.find(/Neue KI-Runde/));equal(x.sent.length,0);
});
test('A blocked last revision offers neither accept nor revision',async()=>{
 const x=mount();x.api.render(state([card('A',{version:3,verdict:'blocked',score:{blocked:['Lösung sichtbar']}})],[]));
 await x.click(/Aufgabe A/);ok(!x.find(/^Übernehmen|Weiterentwickeln/));ok(x.find(/Verwerfen/));
});
test('Status and history reads never start automatic checks or generation',async()=>{
 const d=state();delete d.round.lab;d.round.previous='old';const older=state();older.round.id='old';
 const x=mount(d,older);await x.api.load();ok(x.find(/^Kostenlos prüfen$/));await x.click(/Vorherige Runde/);
 equal(x.sent,[{op:'roundState'},{op:'roundState',roundId:'old'}]);
});
test('Review follows revised position even when the new card has a fresh id',async()=>{
 const revised=state([card('new',{version:2,source:'Überarbeitung'}),card('B')],['B','new']);
 revised.round.lab.revision=9;const x=mount(revised);x.api.render(state());await x.click(/Weiterentwickeln/);
 equal(x.doc.activeElement.textContent,'Aufgabe new');equal(x.sent[0].vote,'revise');
});
test('Previously rejected or blocked proposals never expose a release control',()=>{
 const d=state([card('A',{vote:'accept',verdict:'review',canRelease:true})],[]);
 const x=mount();x.api.render(d);ok(!x.find(/Für Remy freigeben/));
});
test('An unchanged response cannot be shown as an approved decision',async()=>{
 const x=mount(state());x.api.render(state());await x.click(/^Übernehmen$/);
 ok(x.status.textContent.includes('nicht bestätigt'));ok(x.find(/^Übernehmen$/).disabled);
 ok(!x.find(/Neue KI-Runde/));await x.click(/^Übernehmen$/);equal(x.sent.length,1);
});
test('An unrelated revision does not prove a successful Remy release',async()=>{
 const d=state([card('A',{vote:'accept',canRelease:true})],[]);
 const unrelated=state([card('A',{vote:'accept',canRelease:true})],[]);unrelated.round.lab.revision=12;
 const x=mount(unrelated);x.api.render(d);await x.click(/Für Remy freigeben/);
 ok(x.status.textContent.includes('nicht bestätigt'));ok(x.find(/Für Remy freigeben/).disabled);
});
