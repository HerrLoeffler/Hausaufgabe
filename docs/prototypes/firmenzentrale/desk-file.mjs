import {mountDesk,download} from './desk-view.mjs';
import {snapshot} from './desk-snapshot.mjs';
import {areaNames,readPublic} from './desk-model.mjs';

const key='gradecrew.management.v1',feedKey=key+'.github';
const insist=(value,message='Ungültige Eingabe.')=>{if(!value)throw Error(message);};
function text(value,n=2000){
 insist(typeof value==='string'&&value.trim()&&value.length<=n,'Bitte alle benötigten Felder ausfüllen und die Textlänge prüfen.');
 return value.trim();
}
function verifySteps(labels){
 insist(Array.isArray(labels)&&labels.length<=16&&new Set(labels.map(x=>text(x,150).toLowerCase())).size===labels.length,'Bis zu 16 unterschiedliche Schritte mit jeweils maximal 150 Zeichen angeben.');
}
export function localChange(items,path,p,now=new Date().toISOString()){
 const t=items.find(r=>r.id===p.id);
 if(path==='/api/desk/new'){
  if(t)return t;
  verifySteps(p.steps);insist(Object.hasOwn(areaNames,p.domainId));
  const entry={id:p.id,key:p.id,domainId:p.domainId,title:text(p.title,160),scope:text(p.scope),next:text(p.next,400),priority:2,localOnly:true,
   revision:1,source:{kind:'local_entry',at:now},desk:{responsible:text(p.responsible,160),steps:p.steps.map(label=>({label,done:false})),history:[{action:'created',at:now}]}};
  insist(p.priority===undefined||[1,2,3].includes(p.priority));
  entry.priority=p.priority??2;
  if(p.inquiry!==undefined){
   insist(['mail','phone','form','other'].includes(p.inquiry));
   entry.desk.inquiry={channel:p.inquiry,state:'open',at:now};
  }
  items.push(entry);return entry;
 }
 insist(path==='/api/desk'&&t&&t.revision===p.revision,'Dieser Vorgang hat sich geändert. Bitte neu öffnen.');
 const d=t.desk??={},e={action:p.action,at:now};
 switch(p.action){
 case 'plan':
  insist(Number.isInteger(p.priority)&&p.priority>0&&p.priority<=99&&(!p.due||/^\d{4}-\d\d-\d\d$/.test(p.due)));
  d.responsible=e.responsible=text(p.responsible,160);d.due=e.due=p.due;t.priority=e.priority=p.priority;t.next=e.next=text(p.next);break;
 case 'inquiry':{
  insist(d.inquiry&&['open','waiting','closed'].includes(p.state)&&p.state!==d.inquiry.state);
  e.state=p.state;e.message=text(p.message,800);
  Object.assign(d.inquiry,{state:p.state,reason:e.message,updatedAt:now});break;
 }
 case 'step':{
  insist(Number.isInteger(p.index));const s=d.steps?.[p.index];insist(s&&s.source!=='project'&&typeof p.done==='boolean'&&p.done!==s.done);
  Object.assign(s,{reason:text(p.reason,800),done:p.done,source:'local',at:now});Object.assign(e,s);break;
 }
 case 'add':{
  const steps=d.steps??=[];e.label=text(p.label,150);verifySteps([...steps.map(s=>s.label),e.label]);steps.push({label:e.label,done:false});break;
 }
 case 'raise':insist(!d.incident);d.incident={message:e.message=text(p.message),at:now};break;
 case 'resolve':insist(d.incident);e.message=text(p.message);delete d.incident;break;
 case 'question':
  insist(t.review?.question?.state!=='open');(t.review??={}).question={text:e.message=text(p.message),state:'open',at:now};break;
 case 'answer':{
  insist(['review','catalog'].includes(p.source));const q=p.source==='review'?t.review?.question:t.decision;insist(q?.state==='open');
  e.message=text(p.message);e.reason=text(p.reason,800);e.question=q.text||q.question;
  Object.assign(q,{state:'answered',answer:e.message,reason:e.reason,answeredAt:now});break;
 }
 case 'note':e.message=text(p.message);break;
 case 'seen':d.seen=e.key=text(p.key,180);break;
 default:throw Error('Aktion nicht verfügbar.');
 }
 (d.history??=[]).push(e);t.revision++;return t;
}
const clone=v=>JSON.parse(JSON.stringify(v));
export function portableClient(seed,storage,fetcher){
 let error='',doc={format:key,rev:0,log:[]},items=clone(seed.items),cached=null;
 const listeners=new Set();
 const read=()=>storage.getItem(key);
 function validate(raw){
  const value=JSON.parse(raw);
  insist(value?.format===key&&Array.isArray(value.log)&&value.log.length<=10000&&Number.isSafeInteger(value.rev)&&value.rev>=0,'Keine passende Sicherung.');
  const copy=clone(seed.items);
  for(const entry of value.log){
   insist(typeof entry.p?.id==='string'&&/^[a-f0-9-]{36}$/.test(entry.p.id)&&Number.isFinite(Date.parse(entry.at))&&typeof entry.at==='string');
   if(entry.path==='/api/desk/new')insist(!copy.some(t=>t.id===entry.p.id));
   localChange(copy,entry.path,entry.p,entry.at);
  }
  return {doc:value,items:copy};
 }
 let initial=null;
 try{
  initial=read();if(initial){const restored=validate(initial);doc=restored.doc;items=restored.items;}
  cached=JSON.parse(storage.getItem(feedKey)||'null');
  if(!Array.isArray(cached?.runs)||!Array.isArray(cached?.prs))cached=null;
 }catch{error='Der Browser kann den gespeicherten Stand nicht lesen. Sichere die vorhandenen Daten. Änderungen sind gesperrt.';storage=null;}
 function save(next,copy){
  insist(storage,'Speicher nicht verfügbar. Datei in Safari oder Chrome öffnen.');
  insist(initial===read(),'In einer anderen Ansicht geändert. Datei bitte neu laden.');
  const serialized=JSON.stringify(next);
  insist(next.log.length<=10000&&new Blob([serialized]).size<=4000000,'Speichergrenze erreicht. Bitte den Arbeitsstand sichern.');
  storage.setItem(key,serialized);initial=serialized;doc=next;items=copy;
 }
 const client={portable:true,auto:false,busy:false,error,validate,
  subscribe(fn){listeners.add(fn);fn(client.state,client.error);return()=>listeners.delete(fn);},
  refresh(){
   client.state={operations:{items},evidence:seed.evidence,publicFeed:cached?{...snapshot,...cached}:snapshot};
   for(const fn of listeners)fn(client.state,client.error);
  },
  post(path,p){
   const copy=clone(items),at=new Date().toISOString(),saved=localChange(copy,path,p,at);
   if(path==='/api/desk/new'&&items.some(t=>t.id===p.id))return saved;
   save({format:key,rev:doc.rev+1,log:[...doc.log,{path,p,at}]},copy);return saved;
  },
  async sync(){
   if(client.busy)return;client.busy=true;client.refresh();
   const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),16000);
   try{
    cached=await readPublic(async path=>{
     const response=await fetcher('https://api.github.com/repos/HerrLoeffler/Hausaufgabe/'+path,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:ctrl.signal});
     if(!response.ok)throw Error('GitHub nicht erreichbar');
     return response.json();
    });
    client.error=error;
    try{storage?.setItem(feedKey,JSON.stringify(cached));}catch{client.error='GitHub gelesen. Dieser Stand konnte nicht dauerhaft gespeichert werden.';}
   }catch{client.error='GitHub-Abgleich nicht möglich. Der letzte Datenstand bleibt sichtbar.';}
   finally{clearTimeout(timeout);client.busy=false;client.refresh();}
  },
  toggle(){client.auto=!client.auto;client.refresh();if(client.auto)return client.sync();},
  backup(){return JSON.stringify(doc,null,2);},
  restore(data){save({...data.doc,rev:doc.rev+1},data.items);client.refresh();}
 };
 client.refresh();return client;
}
export function startFile(seed,brand){
 let store=null;try{store=window.localStorage;}catch{}
 const client=portableClient(seed,store,window.fetch.bind(window));
 let off;
 function render(){
  off?.();
  const [,section,sub]=location.hash.replace(/^#\/?/,'').split('/');
  off=mountDesk(document.getElementById('executive'),client,brand,section,sub);
  window.scrollTo(0,0);
 }
 window.addEventListener('hashchange',render);
 window.addEventListener('storage',e=>{if(e.key===key){client.error='In einer anderen Ansicht geändert. Bitte diese Seite neu laden.';client.refresh();}});
 setInterval(()=>{if(client.auto&&!document.hidden)client.sync();},300000);
 document.addEventListener('visibilitychange',()=>{if(client.auto&&!document.hidden&&Date.now()-Date.parse(client.state.publicFeed.seenAt)>300000)client.sync();});
 render();
}
