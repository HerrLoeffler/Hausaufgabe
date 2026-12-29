// Receives only the printed geometry. Project the strip onto the wall instead
// of intersecting a ray halfway. No imports from the author or evaluator.
export function plans({lamps,sensor,width,min,max}) {
  const tests=[];
  for(let b=min;b<=max;b++) {
    const forecast=lamps.map(y=>Number(2*b-y<sensor && sensor<2*(b+width)-y));
    tests.push({b,forecast});
  }
  const options=[];
  for(const a of tests) for(const b of tests) {
    if(a.b>=b.b) continue;
    const codes=lamps.map((_,j)=>[a.forecast[j],b.forecast[j]].join(''));
    if(codes.every((code,i)=>codes.indexOf(code)===i))
      options.push({bottom:[a.b,b.b],forecast:[a.forecast,b.forecast]});
  }
  return options;
}

export function infer({lamps,width},plan,observations) {
  const possible=lamps.flatMap((_,i)=>plan.forecast.every((col,j)=>col[i]===observations[j])?[i]:[]);
  if(possible.length!==1) throw Error('Kein eindeutiger Schluss.');
  const lamp=possible[0];
  const edges=[plan.bottom[1],plan.bottom[1]+width].map(edge=>{
    const rise=edge-lamps[lamp];
    return edge+2*rise;
  });
  return {lamp,edges};
}
