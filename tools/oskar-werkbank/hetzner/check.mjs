import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const root=pathToFileURL(resolve(process.argv[2],'overlay/suite/oskar')+'/');
const {dispatch}=await import(new URL('dispatch.mjs',root));
const user={uid:'teacher_01',emailVerified:true};
const profile={role:'teacher',status:'active'};
const db={projectId:'hausaufgabe-staging',value:p=>p==='users/'+user.uid?profile:undefined};
const send=body=>dispatch(db,user,body,'yes');
const list={op:'list'};
for(const u of [null,{...user,emailVerified:false},{...user,uid:'unknown'}])
 assert.throws(()=>dispatch(db,u,list,'yes'),{code:'permission-denied'});
assert.throws(()=>dispatch(db,user,list,'no'),{code:'permission-denied'});
for(const change of [{role:'student'},{blocked:true},{disabled:true},{suspended:true},{status:'pending'}])
 assert.throws(()=>dispatch({...db,value:()=>({...profile,...change})},user,list,'yes'),{code:'permission-denied'});
for(const op of ['oskarDiscoverStart','publish','call'])assert.throws(()=>send({op}),{code:'invalid-argument'});
const models=(await Promise.all(['raum','probe'].map(async name=>(await import(new URL(name+'.mjs',root))).models))).flat();
assert.equal(send(list).length,10);
for(const {id} of send(list))for(let seed=0;seed<20;seed++){
 const open=send({op:'open',id,seed});
 assert.ok(!Object.hasOwn(open,'solution'));
 const answer=models.find(m=>m.id===id).make(seed).solution;
 const score={op:'score',id,seed,revision:open.revision,answer};
 assert.equal(send(score).points,2);
 assert.throws(()=>send({...score,points:2}));
 assert.throws(()=>send({...score,revision:'old'}));
}
console.log('200 variants passed, restricted to synthetic active teachers. No provider.');
