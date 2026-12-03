'use strict';

const {createHash}=require('node:crypto');
const {parseStructuredResponse}=require('../../../functions/lib/structured-response');
const {batches,assessBatch,cases}=require('./mapping-fastcheck.mjs');
const {buildGraph}=require('./graph.cjs');
const {present}=require('../review.cjs');

const RUN_ID='remy-mapping-quick-v1-20261203';
const OPERATOR='gc-visual255-e2e';
const LIMIT_MICROS=20000;
const scope=batches();
const manifestHash=createHash('sha256').update(JSON.stringify(scope)).digest('hex');
const caseById=new Map(cases.map(c=>[c.id,c]));
const shape=properties=>({type:'object',additionalProperties:false,properties,required:Object.keys(properties)});
const string={type:'string'};
const schema=shape({results:{type:'array',items:shape({
  id:string,kind:{type:'string',enum:['mapping','classic','free','plot','sequence']},prompt:string,
  pairs:{type:'array',items:shape({left:string,right:string})}
})}});

function requestFor(batch){
 return {model:'gpt-6-luna',store:false,max_output_tokens:2200,reasoning:{effort:'low'},
  input:[
   {role:'system',content:'Formuliere pro Fall einen kurzen, eigenständigen deutschen Schülerauftrag. Gib genau die mitgelieferte ID zurück. Wähle mapping nur für eine eindeutige Eins-zu-eins-Zuordnung; löse diese aus den gebotenen linken und rechten Begriffen, ohne sie zu ändern. Gib die Lösung nur als pairs zurück, nicht im öffentlichen prompt. Wenn die Lernhandlung keine Zuordnung ist, wähle classic, free, plot oder sequence und lass pairs leer. Füge keine Namen oder Daten aus fremden Quellen hinzu. Gib genau einen Datensatz pro Eingabe aus.'},
   {role:'user',content:JSON.stringify({inputs:batch.inputs})}
  ],text:{format:{type:'json_schema',name:'gradecrew_mapping_quick',strict:true,schema}}};
}

function permitted(uid){
 if(uid!==OPERATOR)throw Error('Nur das bestehende synthetische Testkonto darf den Sammellauf starten.');
}

function path(db,part=''){return db.doc('taskLearningRuns/'+RUN_ID+part);}
async function status(db){
 const [run,...results]=await db.getAll(path(db),...scope.map(b=>path(db,'/quickResults/'+b.operationId)));
 const value=run.data();
 if(!run.exists)return {runId:RUN_ID,status:'not-started',expected:20,batches:[],spentMicros:0,reservedMicros:0};
 if(value.ownerId!==OPERATOR||value.manifestHash!==manifestHash)throw Error('Nicht eindeutiger Sammellauf');
 const entries=scope.map((b,i)=>results[i].data()??{operationId:b.operationId,status:'pending'});
 const pending=entries.filter(b=>b.status==='pending');
 const receipts=pending.length?await db.getAll(...pending.map(b=>path(db,'/providerCalls/'+b.operationId))):[];
 for(let i=0;i<pending.length;i++){
   const receipt=receipts[i].data();
   if(receipt?.status==='dispatching'||receipt?.status==='uncertain')pending[i].status=receipt.status;
   else if(receipt?.status==='completed'&&!receipt.response)pending[i].status='provider-failed';
   else if(receipt?.status==='completed')pending[i].status='receipt-saved';
 }
 const terminal=new Set(['screened','invalid-response','provider-failed']);
 return {runId:RUN_ID,status:entries.every(b=>terminal.has(b.status))?'finished':'in-progress',expected:20,
   batches:entries,spentMicros:value.spentMicros,reservedMicros:value.reservedMicros};
}

function screened(batch,response){
 const parsed=parseStructuredResponse(response);
 if(!Array.isArray(parsed.results))throw Error('Antwortliste fehlt.');
 const rows=parsed.results.map(r=>({...r,pairs:Array.isArray(r.pairs)?r.pairs.map(p=>[p?.left,p?.right]):null}));
 const results=assessBatch(batch,rows), byId=new Map(rows.map(row=>[row.id,row]));
 return results.map(r=>{
   if(r.state!=='machine-pass')return r;
   // The existing visual builder and public projection keep the answer key out of the result.
   const example=caseById.get(r.id), row=byId.get(r.id),pairs=row.pairs;
   const nodes=pairs.flatMap(([l,t],i)=>[{id:'source'+i,role:'source',label:l},{id:'target'+i,role:'target',label:t}]);
   const links=pairs.map((_,i)=>({from:'source'+i,to:'target'+i}));
   const q=buildGraph({kind:'mapping',title:'Zuordnung · '+example.subject,subject:example.subject,
     text:row.prompt,sourceRole:'Karte',targetRole:'Ziel',nodes,links},{id:r.id});
   return {...r,task:present('training:'+RUN_ID,'training',q)};
 });
}

async function handle({db,uid,data,secret,client},{providerCall}){
 if(data.action==='trainingQuickStatus')return status(db);
 if(data.action!=='trainingQuickRun')throw Error('Unbekannter Schnelltest.');
 permitted(uid);
 if(!Number.isInteger(data.batchIndex)||data.batchIndex<0||data.batchIndex>=scope.length)throw Error('Ungültiges Paket.');
 const batch=scope[data.batchIndex],run=path(db),out=path(db,'/quickResults/'+batch.operationId);
 await db.runTransaction(async tx=>{
   const prior=await tx.get(run);
   if(prior.exists){
    const val=prior.data();if(val.ownerId!==uid||val.manifestHash!==manifestHash||val.limitMicros!==LIMIT_MICROS)throw Error('Sammellauf wurde verändert.');
    return;
   }
   tx.create(run,{id:RUN_ID,ownerId:uid,manifestHash,limitMicros:LIMIT_MICROS,spentMicros:0,reservedMicros:0,
     status:'running',createdAt:new Date().toISOString(),expected:20});
 });
 if((await out.get()).exists)return status(db);
 // Existing providerCall reserves funds transactionally, settles the exact receipt and does not
 // dispatch again for an uncertain/previous operation. Keep the stable batch operation ID.
 const response=await providerCall({db,runId:RUN_ID,stepId:batch.operationId,phase:'mapping-quick',secret,client,customRequest:requestFor(batch)});
 let result;
 try{result={operationId:batch.operationId,status:'screened',at:new Date().toISOString(),rows:screened(batch,response)};}
 catch{result={operationId:batch.operationId,status:'invalid-response',at:new Date().toISOString(),rows:[]};}
 await db.runTransaction(async tx=>{if(!(await tx.get(out)).exists)tx.create(out,result);});
 return status(db);
}
module.exports={RUN_ID,LIMIT_MICROS,requestFor,handle};
