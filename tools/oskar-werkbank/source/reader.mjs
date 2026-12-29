// Test helper. No access to hidden votes or grading code.
// Enumerate all total counts consistent with the currently visible sources.
export function read(s,alternative=false){
  const tally=new Map();
  let cut;
  for(const [i,row] of s.reports.entries()){
    if(tally.has(row.group))cut=i;
    tally.set(row.group,row.votes);
  }
  function possibilities(){
    let values=new Set([0]);
    for(const [i,size] of s.sizes.entries()){
      const counts=tally.has(i)?[tally.get(i)]:Array.from({length:size+1},(_,n)=>n);
      values=new Set([...values].flatMap(a=>counts.map(b=>a+b)));
    }
    const results=[...values].map(n=>n>=s.target);
    return [Math.min(...values),Math.max(...values),results.every(Boolean)?2:results.some(Boolean)?1:0];
  }
  if(s.reply===null){
    const choices=[];
    for(const i of s.sizes.keys()){
      if(tally.has(i))continue;
      tally.set(i,0);
      const [,zero,v]=possibilities();
      if(v===0)choices.push({request:i,zero,confirm:true});
      tally.delete(i);
    }
    return choices.at(alternative?-1:0);
  }
  tally.set(s.answer.request,s.reply);
  if(s.withdraw===null){
    const [low,high,result]=possibilities();
    return {cut,low,high,result,seal:true};
  }
  tally.delete(s.withdraw);
  const [min,max,next]=possibilities();
  return {min,max,next};
}
