import {execute} from './kern.mjs';
function fail(code){throw Object.assign(new Error(code),{code})}
// Only the synthetic, authenticated teacher preview. No AI, arbitrary calls or user-supplied scores.
export function dispatch(db,user,request,synthetic){
 const uid=user?.uid;
 if(synthetic!=='yes'||db.projectId!=='hausaufgabe-staging'||user?.emailVerified!==true||
    typeof uid!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(uid))fail('permission-denied');
 const p=db.value('users/'+uid);
 if(p?.status!=='active'||p.role!=='teacher'||p.suspended||p.blocked||p.disabled||
    p.accountDeletionId||p.isTestAccountArchived||db.value('accountDeletions/'+uid))fail('permission-denied');
 try{return execute(request)}catch{fail('invalid-argument')}
}
