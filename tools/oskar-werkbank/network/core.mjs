// Private evaluator. The browser receives only the validated task.
const cases = [
  [[3, 5, 6, 3, 6, 5], [2, 4, 4, 1, 4, 2], [0, 11], [1, 9]],
  [[6, 7, 6, 3, 4, 3], [6, 1, 1, 2, 6, 1], [1, 12], [2, 10]],
  [[7, 5, 5, 2, 4, 7], [4, 6, 3, 4, 4, 6], [2, 11], [0, 9]],
  [[6, 7, 2, 5, 2, 4], [6, 5, 2, 4, 5, 5], [0, 9], [-1, 13]],
  [[5, 2, 4, 7, 2, 3], [4, 4, 2, 5, 2, 4], [1, 6], [0, 7]],
  [[5, 7, 3, 6, 5, 2], [3, 1, 3, 4, 6, 1], [2, 12], [1, 9]],
  [[4, 2, 3, 6, 4, 4], [6, 3, 3, 4, 2, 6], [0, 11], [1, 9]],
  [[6, 4, 2, 4, 3, 3], [5, 1, 4, 3, 5, 3], [1, 8], [-1, 14]],
  [[4, 6, 2, 3, 3, 6], [6, 3, 6, 6, 3, 1], [2, 8], [0, 9]],
  [[2, 6, 6, 7, 5, 6], [4, 1, 1, 2, 3, 1], [0, 16], [2, 9]],
  [[7, 7, 6, 5, 7, 4], [3, 3, 6, 2, 3, 5], [1, 12], [0, 14]],
  [[6, 2, 2, 3, 6, 6], [5, 5, 6, 3, 6, 1], [2, 8], [-1, 11]],
  [[6, 5, 7, 4, 7, 6], [1, 6, 1, 2, 3, 3], [0, 12], [1, 15]],
  [[5, 4, 2, 3, 3, 3], [4, 2, 3, 5, 5, 2], [1, 12], [2, 7]],
  [[5, 2, 3, 7, 2, 2], [3, 4, 4, 4, 3, 4], [2, 9], [0, 10]],
  [[3, 2, 4, 4, 3, 6], [1, 2, 2, 1, 1, 4], [0, 8], [-1, 13]],
  [[6, 5, 5, 2, 2, 3], [1, 3, 3, 1, 3, 4], [1, 8], [0, 6]],
  [[4, 2, 3, 2, 4, 3], [5, 1, 2, 3, 3, 6], [2, 9], [1, 8]],
  [[7, 6, 7, 4, 4, 7], [2, 5, 3, 6, 1, 4], [0, 10], [1, 15]],
  [[7, 6, 6, 7, 5, 2], [1, 5, 4, 4, 1, 1], [1, 12], [-1, 19]],
  [[5, 3, 5, 3, 5, 3], [1, 2, 2, 6, 6, 2], [2, 10], [0, 9]],
  [[4, 4, 7, 2, 3, 2], [5, 1, 2, 2, 2, 1], [0, 5], [2, 11]],
];

const vector = (a,n,lo,hi) => Array.isArray(a) && a.length===n &&
  Array.from(a).every(x=>Number.isInteger(x) && x>=lo && x<=hi);

function analyse({limits,prices,loads}, mask) {
  const capacity = [0,2,4].map(i=>Math.min(...[i,i+1].map(j=>limits[j]+3*((mask>>j)&1))));
  const routes = loads.map(([closed])=>capacity.map((x,i)=>i===closed?0:x));
  const price = prices.reduce((sum,p,i)=>sum+p*((mask>>i)&1),0);
  return {price,routes,works:routes.every((r,i)=>r[0]+r[1]+r[2]>=loads[i][1])};
}

export function make(index, edits={}) {
  if (!Number.isInteger(index) || !cases[index] || !edits ||
      Object.keys(edits).some(k=>!['limits','prices','loads'].includes(k)))
    throw new RangeError('Prüfe Fall und Änderungswunsch.');
  const [limits,prices,a,b] = cases[index];
  const t = structuredClone({limits,prices,loads:[a,b],...edits});
  if (!vector(t.limits,6,1,7) || !vector(t.prices,6,1,9) ||
      !Array.isArray(t.loads) || t.loads.length!==2 ||
      !Array.from(t.loads).every(pair=>vector(pair,2,-1,30) && pair[0]<=2 && pair[1]>0) ||
      t.loads[0][0]===t.loads[1][0] || t.loads[0][1]===t.loads[1][1])
    throw new RangeError('Wähle sechs Grenzen (1–7), sechs Preise (1–9) und zwei verschiedene Sperren und Mengen.');
  if (!analyse(t,63).works || analyse(t,0).routes.some((r,i)=>r[0]+r[1]+r[2]>=t.loads[i][1]))
    throw new RangeError('Beide Aufträge sollen einen Ausbau brauchen und damit lösbar sein. Welche Menge soll sich ändern?');
  return {...t,version:JSON.stringify(['netz1',t])};
}

export function grade(index, edits, answer) {
  const t=make(index,edits);
  if (!answer || answer.version!==t.version || Object.keys(answer).sort().join()!=='flow,mask,version' ||
      !Number.isInteger(answer.mask) || answer.mask<0 || answer.mask>63 ||
      !Array.isArray(answer.flow) || answer.flow.length!==6 ||
      !vector(Array.from(answer.flow,x=>x===null?0:x),6,0,10))
    throw new RangeError('Ungültige oder veraltete Antwort.');
  const plans=Array.from({length:64},(_,i)=>analyse(t,i));
  const plan=plans[answer.mask];
  const valid=plan.routes.map((r,i)=>{
    const v=answer.flow.slice(3*i,3*i+3);
    return v.every((x,j)=>x!==null && x<=r[j]) && v[0]+v[1]+v[2]===t.loads[i][1];
  });
  const robust=valid.every(Boolean);
  const necessary=robust && t.limits.every((_,j)=>!plans[answer.mask & ~(1<<j)].works || !(answer.mask & (1<<j)));
  const cheapest=robust && !plans.some(p=>p.works && p.price<plan.price);
  return {loads:valid,necessary,cheapest,points:valid.filter(Boolean).length+Number(necessary)+Number(cheapest),total:4};
}
