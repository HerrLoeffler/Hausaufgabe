// Private evaluator. The browser receives only the validated task.
const original = [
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

// Keep the original local task data available for the trusted archive path.
// Only the two orders change. Pipe constraints, prices and rubric stay fixed.
const revised = new Map([
  [1, [[1,12],[2,13]]], [2, [[2,11],[0,10]]], [3, [[0,10],[-1,18]]],
  [5, [[2,11],[1,9]]], [6, [[0,9],[1,8]]], [7, [[1,10],[-1,14]]],
  [9, [[0,15],[2,10]]], [10, [[1,15],[0,14]]], [11, [[2,8],[-1,15]]],
  [13, [[1,11],[2,9]]], [15, [[0,8],[2,7]]], [18, [[0,12],[1,15]]],
  [19, [[1,12],[0,13]]], [21, [[0,8],[2,11]]]
]);

function build(index, edits, archived) {
  if (!Number.isInteger(index) || !original[index] || !edits || typeof edits!=='object' || Array.isArray(edits) ||
      Object.keys(edits).some(k=>!['limits','prices','loads'].includes(k)))
    throw new RangeError('Prüfe Fall und Änderungswunsch.');
  const [limits,prices,a,b] = original[index];
  const loads = archived ? [a,b] : revised.get(index) ?? [a,b];
  const t = structuredClone({limits,prices,loads,...edits});
  if (!vector(t.limits,6,1,7) || !vector(t.prices,6,1,9) ||
      !Array.isArray(t.loads) || t.loads.length!==2 ||
      !Array.from(t.loads).every(pair=>vector(pair,2,-1,30) && pair[0]<=2 && pair[1]>0) ||
      t.loads[0][0]===t.loads[1][0] || t.loads[0][1]===t.loads[1][1])
    throw new RangeError('Wähle sechs Grenzen (1–7), sechs Preise (1–9) und zwei verschiedene Sperren und Mengen.');
  if (!analyse(t,63).works || analyse(t,0).routes.some((r,i)=>r[0]+r[1]+r[2]>=t.loads[i][1]))
    throw new RangeError('Beide Aufträge sollen einen Ausbau brauchen und damit lösbar sein. Welche Menge soll sich ändern?');
  if (!archived && !bothMatter(plansFor(t), t.loads))
    throw new RangeError('Ein günstiger Plan für nur einen Tag reicht schon für beide. Welche Bestellung möchtest du ändern?');
  return {...t,version:JSON.stringify(['netz1',t])};
}

function plansFor(t) {
  return Array.from({length:64},(_,i)=>analyse(t,i));
}

// Every cheapest plan for either day alone must fail on the other day.
// Compare costs, not just one tie-broken solution.
function bothMatter(plans,loads) {
  const minimum=[Infinity,Infinity,Infinity];
  for (const {routes,price} of plans) {
    const [a,b]=routes.map((r,i)=>r[0]+r[1]+r[2]>=loads[i][1]);
    if (a) minimum[0]=Math.min(minimum[0],price);
    if (b) minimum[1]=Math.min(minimum[1],price);
    if (a && b) minimum[2]=Math.min(minimum[2],price);
  }
  return Number.isFinite(minimum[2]) && minimum[2]>Math.max(minimum[0],minimum[1]);
}

export function make(index, edits={}) { return build(index,edits,false); }

// Teacher-only suggestion. Enumerate the finite feasible range; never change a
// submitted task or a rejected draft in place. Keep both closures and prices.
export function alternatives(index, edits={}) {
  const task=make(index,edits);
  const plans=plansFor(task);
  const totals=i=>plans[i].routes.map(r=>r[0]+r[1]+r[2]);
  const [lo1,lo2]=totals(0), [hi1,hi2]=totals(63);
  const [[c1,x],[c2,y]]=task.loads;
  const result=[];
  for(let a=lo1+1;a<=hi1;a++) for(let b=lo2+1;b<=hi2;b++){
    if(a===b || (a===x && b===y)) continue;
    const loads=[[c1,a],[c2,b]];
    if(bothMatter(plans,loads)) result.push(loads);
  }
  return result;
}

export function grade(index, edits, answer) {
  return evaluate(make(index,edits),answer);
}

// Selection belongs to the stored task, never to the student response.
export const archiveV1 = Object.freeze({
  make: (index,edits={})=>build(index,edits,true),
  grade: (index,edits={},answer)=>evaluate(build(index,edits,true),answer)
});

function evaluate(t,answer) {
  if (!answer || answer.version!==t.version || Object.keys(answer).sort().join()!=='flow,mask,version' ||
      !Number.isInteger(answer.mask) || answer.mask<0 || answer.mask>63 ||
      !Array.isArray(answer.flow) || answer.flow.length!==6 ||
      !vector(Array.from(answer.flow,x=>x===null?0:x),6,0,10))
    throw new RangeError('Ungültige oder veraltete Antwort.');
  const plans=plansFor(t);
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

// Host owns the teacher draft. persist must reject stale writes atomically if
// a second author session is present. Never overwrite an assigned assessment.
export function orders(index, edits, persist) {
  function prepare(recipe) {
    return {task:make(index,recipe),options:alternatives(index,recipe)};
  }
  const base=structuredClone(edits??{});
  let current=prepare(base),pending=false;
  return {
    read:()=>structuredClone(current),
    async commit(version,loads) {
      if(pending || version!==current.task.version)
        throw new RangeError('Die Fassung hat sich geändert oder wird gerade gespeichert. Bitte erneut öffnen.');
      const next=prepare({...base,loads});
      if(next.task.version===version) return structuredClone(current);
      pending=true;
      try {
        const {limits,prices,loads:orders}=next.task;
        await persist(version,structuredClone({limits,prices,loads:orders}));
        current=next;
        return structuredClone(current);
      } finally {pending=false}
    }
  };
}
