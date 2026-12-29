// Only visible rows and the two orders. Enumerate water allocations, not upgrade sets.
export function solve({limits,prices,loads}) {
  const allocations=loads.map(([closed,n])=>{
    const rows=[];
    for(let a=0;a<=n;a++) for(let b=0;b<=n-a;b++) {
      const row=[a,b,n-a-b];
      if(closed<0 || row[closed]===0) rows.push(row);
    }
    return rows;
  });
  const result=[];
  for(const first of allocations[0]) for(const second of allocations[1]) {
    const need=first.map((x,i)=>Math.max(x,second[i]));
    if(limits.some((x,i)=>need[Math.floor(i/2)]>x+3)) continue;
    const pipes=limits.flatMap((x,i)=>need[Math.floor(i/2)]>x?[i]:[]);
    result.push({flow:first.concat(second),pipes,cost:pipes.reduce((s,i)=>s+prices[i],0)});
  }
  return result.sort((a,b)=>a.cost-b.cost);
}
