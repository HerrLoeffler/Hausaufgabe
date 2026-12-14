// Compiled into the existing discovery closure. No separate set of question renderers.
function blind(d){
 // Nightly series have already drawn two independent cases before asking for review.
 if(d.id==='transfer')return [d.batch[0],d.batch.at(-1)].map(({plan,i})=>C.sample(plan,i));
 const samples=new Set(d.batch.map(({plan,i})=>JSON.stringify(C.sample(plan,i).student)));
 const used=new Set(d.batch.map(b=>b.i));
 const ways=[...new Map(d.batch.map(({plan})=>[plan.lens,plan])).values()];
 let first;
 for(let j=0;j<100;j++){
  const i=(97+31*j)%100;
  if(used.has(i))continue;
  for(const plan of ways){
   const t=C.sample(plan,i);
   if(samples.has(JSON.stringify(t.student)))continue;
   if(!first){first={t,i,lens:plan.lens};continue}
   if(i!==first.i&&first.lens!==plan.lens&&JSON.stringify(first.t.key)!==JSON.stringify(t.key)&&
      JSON.stringify(first.t.student)!==JSON.stringify(t.student))return [first.t,t]
  }
 }
 throw Error('Für diese Serie fehlen zwei neue Gegenproben. Ändere die Schrittfolge.')
}
