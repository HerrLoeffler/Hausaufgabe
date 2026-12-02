import {mkdir,open,readFile,rename,rm,link} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {record} from './experiment-ledger.mjs';

// Offline only. Atomic replacement on one filesystem; no Firestore writes or provider calls.
async function atomic(path,state,{create=false}={}){
 const temp=path+'.'+randomUUID()+'.tmp';
 let handle;
 try{
  handle=await open(temp,'wx',0o600);
  await handle.writeFile(JSON.stringify(state)+'\n');
  await handle.sync();await handle.close();handle=null;
  if(create)await link(temp,path);
  else await rename(temp,path);
 }finally{
  if(handle)await handle.close().catch(()=>{});
  await rm(temp,{force:true});
 }
}

export const initFile=(path,state)=>atomic(path,state,{create:true});
export async function appendToFile(path,event){
 const lock=path+'.lock';
 try{await mkdir(lock,{mode:0o700});}catch(e){if(e.code==='EEXIST')throw Error('Journal is locked; inspect previous writer before resuming');throw e;}
 try{
  const before=JSON.parse(await readFile(path,'utf8'));
  const next=record(before,event);
  if(next!==before)await atomic(path,next);
  return next;
 }finally{await rm(lock,{recursive:true});}
}
