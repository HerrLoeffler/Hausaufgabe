'use strict';
const {assess}=require('./scorecard.cjs');
const {transfer}=require('./transfer.cjs');
const {hash}=require('./evidence.cjs');
const distinct=xs=>[...new Set(xs)];
const lenses=['Direkt','Fehlersuche','Gegenprobe'];
const id=x=>hash(x).slice(0,24);
const signature=p=>id([p.kind,p.kind==='system'?p.steps:[...p.steps].sort(),p.lens||'Direkt']);
const blank=binding=>({schema:'learn.1',binding,revision:0,rows:[],grants:{},revoked:{},serial:0});
function eligible(c){
 const s=c.score;
 return Boolean(c.transfer&&s&&s.total>=28&&s.total<=36&&s.criteria.length===12&&
   s.criteria.every(x=>Number.isInteger(x.score)&&x.score>=2&&x.score<=3)&&
   s.criteria.reduce((sum,x)=>sum+x.score,0)===s.total&&!s.blocked.length&&
   s.variants===20&&s.blind===2&&lenses.every(l=>s.lenses.includes(l)))
}
function last(m,p){return m.rows.findLast(x=>x.signature===signature(p))}
function weight(m,p){
 const rows=m.rows.slice(-120).filter(r=>r.kind===p.kind);
 return (last(m,p)?.vote==='reject'?-30:0)+
  rows.reduce((v,r)=>v+(r.vote==='reject'?-2:r.vote==='accept'?1:0),0)/Math.max(1,rows.length);
}
function options(G,p,plans){
 const seed=G.creative.seed(p.kind);
 const views=distinct([p.view,seed.view,...plans.map(q=>q.view)]).filter(Boolean);
 const levels=distinct([p.level,seed.level,...plans.map(q=>q.level)]).filter(x=>x!=null);
 const out=[],seen=new Set();
 const offer=q=>{
  const k=id([q.kind,q.steps,q.lens,q.view,q.level]);if(seen.has(k))return;
  try{if(G.creative.validate(q)===false)return}catch{return}
  seen.add(k);out.push(q)
 };
 offer(p);
 for(const level of levels.length?levels:[undefined])for(const view of views.length?views:[undefined])
  for(const lens of lenses)offer({...p,...(level!=null?{level}:{}),...(view?{view}:{}),lens});
 return out
}
function explore(G,plans,m,seed){
 const bins=plans.map(p=>options(G,p,plans)),all=[],seen=new Set();
 for(let i=0;i<Math.max(0,...bins.map(b=>b.length))&&all.length<100;i++){
  for(const bin of bins){
   const q=bin[i];if(!q)continue;
   const k=id([q.kind,q.steps,q.view,q.level,q.lens]);if(seen.has(k))continue;
   seen.add(k);all.push({plan:q,source:i?'Variation':'KI',priority:weight(m,q),salt:id([seed,k])});
   if(all.length===100)break
  }
 }
 const sorted=all.slice().sort((a,b)=>b.priority-a.priority||a.salt.localeCompare(b.salt));
 const candidates=[],used=new Set();
 function offer(row){
  if(!row||used.has(row)||candidates.length===20)return;
  used.add(row);candidates.push(row)
 }
 for(const r of all.filter(x=>x.source==='KI'))offer(r);
 for(const r of sorted)if(!candidates.some(x=>signature(x.plan)===signature(r.plan)))offer(r);
 for(const r of sorted)offer(r);
 return {explored:all.length,candidates}
}
function check(G,p,seed,source,version=1,previous=[]){
 const key=id([seed,p,version]);
 let score,example=null;
 try{
  score=assess(G,p);
  delete score.preview;
  example=transfer(G,p,Number.parseInt(key.slice(0,6),16)%100)
 }catch{
  score=score||{total:0,criteria:[],variants:0,blind:0,lenses:[],tactic:'',blocked:[],open:[]};
  score.blocked.push('Die Prüfung oder der Fachwechsel war für diesen Entwurf nicht vollständig möglich.')
 }
 const name=score.tactic,field=G.discovery.fields[p.kind]||p.kind;
 return {id:key,plan:p,kind:p.kind,field,source,version,previous,score,transfer:example,tactic:name,key:id(['learning-v1',name]),
  title:p.title,scene:p.scene,reason:p.reason||p.note||'',view:p.view||'',lens:p.lens||'Direkt',vote:null}
}
function rank(lab,m){
 const seen=new Set(m.rows.filter(r=>r.origin===lab.origin).map(r=>r.signature));
 const open=lab.cards.filter(c=>!c.vote&&!seen.has(signature(c.plan))&&eligible(c)&&last(m,c.plan)?.vote!=='reject');
 const number=c=>c.score.total+weight(m,c.plan)+(m.rows.some(r=>r.tactic===c.tactic&&r.vote==='accept'&&r.kind!==c.kind)&&
    !m.rows.some(r=>r.tactic===c.tactic&&r.vote==='accept'&&r.kind===c.kind)?1:0);
 const list=open.sort((a,b)=>number(b)-number(a)||a.id.localeCompare(b.id));
 const picked=[];
 for(const test of [
  c=>!picked.some(x=>x.kind===c.kind||x.tactic===c.tactic),
  c=>!picked.some(x=>x.kind===c.kind),
  c=>!picked.some(x=>x.title===c.title||signature(x.plan)===signature(c.plan))
 ])for(const c of list)if(picked.length<5&&!picked.includes(c)&&test(c))picked.push(c);
 return picked.map(c=>c.id)
}
function start(G,plans,m,seed,origin=seed){
 if(!Array.isArray(plans)||!plans.length||plans.length>10||!origin)throw Error('Keine gültige Ausgangsserie.');
 const {explored,candidates}=explore(G,plans,m,seed);
 const lab={seed,origin,originals:plans,explored,revision:0,cards:candidates.map(x=>check(G,x.plan,seed,x.source))};
 if(!lab.cards.length)throw Error('Keine prüfbaren Ideen.');
 lab.top=rank(lab,m);
 return lab
}
function morning(G,plans,m,seed,origin){return start(G,plans,m,seed,origin)}
function evidence(m,k){
 const after=m.revoked[k]?.after||0;
 const rows=m.rows.filter(r=>r.key===k&&r.seq>after&&r.vote==='accept'&&r.origin&&
   !m.rows.some(other=>other.seq>r.seq&&other.signature===r.signature&&other.vote==='reject'));
 if(['origin','signature'].some(f=>distinct(rows.map(r=>r[f])).length<3)||
    ['kind','field','lens'].some(f=>distinct(rows.map(r=>r[f])).length<2))return [];
 // Find a genuine independent triple even when many siblings share one origin.
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
  const a=rows[i],b=rows[j];if(a.origin===b.origin||a.signature===b.signature)continue;
  for(let t=j+1;t<rows.length;t++){
   const trio=[a,b,rows[t]];
   if(['origin','signature'].every(f=>distinct(trio.map(r=>r[f])).length===3)&&
      ['kind','field','lens'].every(f=>distinct(trio.map(r=>r[f])).length>=2))return trio
  }
 }
 return []
}
const revision=(lab,m)=>id([lab.seed,lab.origin,lab.revision,m.revision]);
function shortlist(lab,m){
 const ids=new Set(lab.top);
 return rank({...lab,cards:lab.cards.filter(c=>ids.has(c.id))},m)
}
function view(lab,m){
 const top=shortlist(lab,m),ready=new Map();
 const cards=lab.cards.map(c=>{
  const {plan,previous,key,...row}=c;
  const rejected=last(m,plan)?.vote==='reject';
  const ok=eligible(c)&&!rejected;
  const live=Boolean(m.grants[key]);
  if(!ready.has(key))ready.set(key,c.vote==='accept'&&!live&&evidence(m,key).length===3);
  if(c.vote==='accept'&&!live&&!ready.get(key))ready.set(key,evidence(m,key).length===3);
  return {...row,live:live&&c.vote==='accept',canRelease:c.vote==='accept'&&!live&&ready.get(key),
   verdict:ok?'recommended':c.score.blocked.length?'blocked':'review',
   why:c.score.blocked[0]||(rejected?'Zuletzt verworfen. Oskar sucht einen anderen Denkweg.':
    ok?c.tactic+' · '+c.transfer.method:'Für die Aufnahme fehlt ein Qualitätsnachweis.')}
 });
 return {revision:revision(lab,m),explored:lab.explored,count:cards.length,cards,top,
  variants:cards.reduce((n,c)=>n+c.score.variants,0),blind:cards.reduce((n,c)=>n+c.score.blind,0)}
}
function history(m){
 const n=vote=>m.rows.filter(r=>r.vote===vote).length;
 const recent=m.rows.slice(-4).reverse(),seen=distinct(m.rows.filter(r=>r.vote==='accept').map(r=>r.origin));
 return {origins:seen.length,usage:{included:m.report?.retained||0,attempted:m.report?.count||0,positive:m.report?.good||0,negative:m.report?.bad||0},
  accepted:n('accept'),refined:n('revise'),rejected:n('reject'),active:Object.keys(m.grants).length,
  next:recent[0]?.vote==='reject'?'Den verworfenen Aufbau meiden und eine andere Perspektive testen.':'Dasselbe Vorgehen in einem zweiten Fach und mit einem anderen Denkauftrag prüfen.',
  lessons:recent.map(r=>(r.vote==='reject'?'Meiden':r.vote==='revise'?'Überarbeiten':'Bestätigt')+' · '+r.field+' · '+r.lens+' · '+(r.lesson?.use||r.tactic))}
}
function revoke(m,k,reason){
 const g=m.grants[k];
 if(g){m.revoked[k]={version:g.version,after:m.serial,reason};delete m.grants[k]}
}
function decide(G,lab,m,d){
 if(d.revision!==revision(lab,m))throw Error('Der Stand hat sich geändert. Bitte neu laden.');
 const top=shortlist(lab,m),bulk=d.idea==='top';
 if(bulk&&d.vote!=='accept')throw Error('Nur geprüfte Vorschläge können zusammen bestätigt werden.');
 const cards=bulk?top.map(k=>lab.cards.find(c=>c.id===k)):[lab.cards.find(c=>c.id===d.idea)];
 if(!cards.length||!cards.every(Boolean))throw Error('Vorschlag nicht verfügbar.');
 for(const c of cards){
  const k=c.key,g=m.grants[k],sig=signature(c.plan);
  if(d.vote==='withdraw'||d.vote==='release'){
   if(c.vote!=='accept')throw Error('Freigabe erfordert eine Bestätigung.');
   if(d.vote==='withdraw'){if(!g)throw Error('Methode bereits zurückgezogen.');revoke(m,k,'Zurückgezogen');continue}
   const rows=evidence(m,k);
   if(g||!eligible(c)||rows.length!==3||last(m,c.plan)?.vote==='reject')throw Error('Belege unvollständig oder bereits freigegeben.');
   const version=(m.revoked[k]?.version||0)+1;
   const examples=rows.map(({kind,field,lens,lesson,origin})=>({kind,field,lens,lesson,origin}));
   const ids=rows.map(x=>x.id),signatures=rows.map(x=>x.signature);
   m.grants[k]={key:k,name:c.tactic,version,ids,signatures,examples,proof:hash([k,version,examples,ids])};continue
  }
  if(c.vote||!['accept','reject','revise'].includes(d.vote))throw Error('Entscheidung nicht mehr möglich.');
  if(d.vote==='accept'&&(!eligible(c)||last(m,c.plan)?.vote==='reject'))throw Error('Qualität reicht noch nicht.');
  if(d.vote==='revise'){
   if(c.version>=3)throw Error('Zwei weitere Fassungen sind bereits geprüft.');
   const prev=[...c.previous,{id:c.id,signature:sig,total:c.score.total,blocked:c.score.blocked}];
   const available=options(G,c.plan,lab.cards.map(q=>q.plan)).filter(q=>!prev.some(x=>x.signature===signature(q)));
   const best=available.slice(0,8).map((q,i)=>check(G,q,[lab.seed,c.id,i],'Überarbeitung',c.version+1,prev))
    .sort((a,b)=>Number(eligible(b))-Number(eligible(a))||b.score.total-a.score.total||weight(m,b.plan)-weight(m,a.plan))[0];
   if(!best)throw Error('Keine weitere eigenständige Fassung möglich.');
   lab.cards[lab.cards.indexOf(c)]=best;lab.top=lab.top.map(k=>k===c.id?best.id:k)
  }else c.vote=d.vote;
  const lesson=c.transfer?{use:c.transfer.method,limit:c.transfer.limit,transfer:c.transfer.to}:null;
  m.rows.push({seq:++m.serial,id:c.id,signature:sig,key:k,vote:d.vote,origin:lab.origin,kind:c.kind,field:c.field,lens:c.lens,tactic:c.tactic,lesson});
  if(d.vote==='reject'&&g?.signatures.includes(sig))revoke(m,k,'Bestätigtes Muster verworfen')
 }
 m.rows=m.rows.slice(-360);m.revision++;lab.revision++
}
module.exports={start,blank,eligible,view,history,decide,morning,signature,evidence,rank};
