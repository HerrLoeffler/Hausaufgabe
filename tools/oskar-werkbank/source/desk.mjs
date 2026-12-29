// Trusted host only. Each storage instance belongs to one authenticated attempt.
import {isDeepStrictEqual as equal} from 'node:util';
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
const check=(ok,message='Eingabe nicht möglich.')=>{if(!ok)throw new RangeError(message)};
const reports=r=>{
  const order=r.order.slice(0,3);
  order.splice(r.at,0,r.order[r.repeat]);
  let count=0;
  return order.map(group=>({group,votes:r.votes[group],total:count+=r.votes[group]}));
};
function bounds(r,request,withdraw=null){
  let low=0,high=0;
  r.sizes.forEach((size,i)=>{
    const known=(r.order.indexOf(i)<3||i===request)&&i!==withdraw;
    low+=known?r.votes[i]:0;
    high+=known?r.votes[i]:size;
  });
  return [low,high,high<r.target?0:low>=r.target?2:1];
}
export function create({sizes,votes,at,repeat,target,withdraw=repeat,order=[0,1,2,3,4]}){
  const r=structuredClone({sizes,votes,at,repeat,target,withdraw,order});
  check(Array.isArray(order)&&order.length===5&&new Set(order).size===5&&Array.from(order).every(i=>int(i,4)),'Prüfe die fünf Listen.');
  check([sizes,votes].every(xs=>Array.isArray(xs)&&xs.length===5&&
    Array.from(xs).every(n=>int(n,30)))&&sizes.every((n,i)=>n>0&&votes[i]<=n)&&
    int(at,3)&&at>0&&int(repeat,at-1)&&int(withdraw,2)&&int(target,150),'Prüfe Gruppen, Stimmen und Reihenfolge.');
  const known=sum(order.slice(0,3).map(i=>votes[i]));
  const [u,v]=order.slice(3).map(i=>sizes[i]);
  check(known<target&&target<=known+votes[order[repeat]]&&
    known+Math.min(u,v)<target&&target<=known+u+v,
    'Die Meldung muss zunächst offen sein. Eine einzige Nachfrage muss sie bei null Ja-Stimmen widerlegen können.');
  return r;
}
function state(r,log){
  const a={request:null,zero:null,confirm:false,cut:null,low:null,high:null,result:null,seal:false,min:null,max:null,next:null};
  const history=[];
  const phases=[['request','zero'],['cut','low','high','result'],['min','max','next']];
  for(const event of log){
    const {key,value}=event;
    const fields=phases[a.seal?2:a.confirm?1:0];
    if(key==='undo'){
      check(value===true&&history.length>0);
      Object.assign(a,history.pop());
    }else if(key===(a.confirm?'seal':'confirm')&&!a.seal){
      check(value===true&&fields.every(k=>a[k]!==null),'Fülle zuerst alle Felder aus.');
      a[key]=true;
      history.length=0;
    }else{
      if(key==='request'&&value!==null)check(r.order.slice(3).includes(value));
      const limit={request:4,cut:3,result:2,next:2}[key]??sum(r.sizes);
      check(fields.includes(key)&&(value===null||int(value,limit)));
      history.push({...a});
      if(key==='request'&&value!==a.request)a.zero=null;
      a[key]=value;
    }
  }
  return {a,canUndo:history.length>0};
}
function assess(r,a){
  const [l,h,v]=bounds(r,a.request);
  const [x,y,z]=bounds(r,a.request,r.order[r.withdraw]);
  const zero=a.confirm?h-r.votes[a.request]:null;
  const predicted=a.confirm&&a.zero===zero;
  const first=a.low===l&&a.high===h;
  const later=a.min===x&&a.max===y;
  const rubric={
    limit:predicted,
    probe:predicted&&zero<r.target, repair:a.cut===r.at,
    interval:first, conclusion:first&&a.result===v,
    withdrawal:later, revision:later&&a.next===z
  };
  return {rubric,points:Object.values(rubric).filter(Boolean).length,outOf:7};
}
export async function open(input,storage){
  const r=create(input);
  let record=structuredClone(await storage.read());
  if(record===null)record={recipe:r,revision:0,log:[]};
  check(equal(record.recipe,r)&&Array.isArray(record.log)&&record.log.length===record.revision,'Andere Aufgabenfassung oder defekter Versuch.');
  let current=state(r,record.log),busy=false;
  function view(){
    const {a,canUndo}=current;
    return structuredClone({sizes:r.sizes,target:r.target,reports:reports(r),answer:a,
      reply:a.confirm?r.votes[a.request]:null,withdraw:a.seal?r.order[r.withdraw]:null,
      revision:record.revision,canUndo});
  }
  return {view,grade:()=>assess(r,current.a),async send(revision,action){
    check(!busy&&revision===record.revision,'Bitte den aktuellen Stand öffnen.');
    check(typeof action?.key==='string'&&Object.hasOwn(action,'value'));
    const next={recipe:r,revision:revision+1,log:[...record.log,{key:action.key,value:action.value}]};
    const proposed=state(r,next.log);
    busy=true;
    try{
      check(await storage.save(revision,structuredClone(next))===true,'Speicherstand unklar. Bitte erneut öffnen.');
      record=next;
      current=proposed;
      return view();
    } finally {busy=false}
  }};
}
