// Private host only. Public snapshots never contain the source or a grading function.
const check=(ok,message='Eingabe prüfen.')=>{if(!ok) throw new RangeError(message)};
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const exact=(v,keys)=>v && Object.getPrototypeOf(v)===Object.prototype &&
  Object.keys(v).length===keys.length && keys.every(k=>Object.hasOwn(v,k));
const positions=t=>Array.from({length:t.max-t.min+1},(_,i)=>t.min+i);

// Opaque strip at x=30 between source x=0 and sensor x=60. Work in doubled cm.
function read(t,bottom) {
  return t.lamps.map(y=>Number(2*bottom<y+t.sensor && y+t.sensor<2*(bottom+t.width)));
}
function distinct(a,b) {
  return new Set(a.map((x,i)=>2*x+b[i])).size===4;
}
function publicTask(recipe){
  check(exact(recipe,['lamps','sensor','width','source']) &&
    Array.isArray(recipe.lamps) && recipe.lamps.length===4 &&
    Array.from(recipe.lamps).every(y=>integer(y,1,80)&&y%2===1) &&
    new Set(recipe.lamps).size===4 && integer(recipe.sensor,2,80) && recipe.sensor%2===0 &&
    integer(recipe.width,2,6) && integer(recipe.source,0,3),
    'Wähle vier verschiedene ungerade Lampenhöhen, eine gerade Sensorhöhe und eine Blende von 2 bis 6 cm.');
  const {lamps,sensor,width}=recipe;
  const min=Math.floor((Math.min(...lamps)+sensor)/2)-width+1;
  const max=Math.floor((Math.max(...lamps)+sensor)/2);
  check(3*min-2*Math.max(...lamps)>=0 && 3*(max+width)-2*Math.min(...lamps)<=99,
    'Der Schatten verlässt die Wand. Sollen die Lampen näher zusammenrücken?');
  const task={lamps:[...lamps],sensor,width,min,max};
  const options=positions(task).map(y=>read(task,y));
  let pairs=0;
  for(let i=0;i<options.length;i++)
    for(let j=0;j<i;j++) if(distinct(options[i],options[j])) pairs++;
  check(pairs>=2,'Es fehlen zwei verschiedene Messpläne. Welche Lampenhöhe oder Blendenbreite soll sich ändern?');
  return task;
}

const shapes=[
  [2,1,1,1], [3,1,1,2], [3,1,2,1], [3,1,2,2], [3,1,2,3],
  [3,1,2,4], [3,2,1,2], [3,2,1,3], [3,2,2,2], [4,1,1,3],
  [4,1,2,2], [4,1,2,3], [4,1,3,1], [4,1,3,2], [4,1,3,3],
  [4,2,1,2], [4,2,1,4], [4,2,2,1], [4,2,2,3], [4,2,2,4]
];
export function recipeFor(i,source){
  check(integer(i,0,shapes.length-1),'Unbekannte Anordnung.');
  const [width,...gaps]=shapes[i];
  const heights=[41];
  for(const gap of gaps) heights.push(heights.at(-1)+2*gap);
  const lamps=[0,2,3,1].map(j=>heights[(j+i)%4]);
  const recipe={lamps,sensor:48+2*(i%3),width,source};
  publicTask(recipe);
  return recipe;
}

function evaluate(t,a) {
  const {bottom,forecast,measurement,lamp,edges}=a;
  const columns=bottom.map(b=>b===null?null:read(t,b));
  const proof=columns.map((col,i)=>Boolean(col && new Set(col).size===2 &&
    col.every((x,j)=>forecast[i][j]===x)));
  const design=proof.every(Boolean) && distinct(...columns);
  // A weak design may still give a conclusive reading for one particular lamp.
  const possible=measurement ? t.lamps.flatMap((_,i)=>
    measurement.every((x,k)=>x===columns[k][i]) ? [i] : []) : [];
  const identified=proof.every(Boolean) && possible.length===1 && lamp===possible[0];
  // Follow-through credit for projecting the chosen lamp, even if misidentified.
  const projected=edges.map((edge,k)=>Boolean(measurement && lamp!==null &&
    edge===3*(bottom[1]+k*t.width)-2*t.lamps[lamp]));
  return {proof,design,identified,projected,total:6,
    points:[...proof,design,identified,...projected].filter(Boolean).length};
}

const initial=()=>({bottom:[null,null],forecast:[[null,null,null,null],[null,null,null,null]],
  measurement:null,lamp:null,edges:[null,null]});

// The caller owns a trusted, assignment-bound append-only log. Do not accept
// histories, measurements, source, recipe or scores from the student's browser.
export function trial(recipe,stored=null) {
  const task=publicTask(recipe);
  const {source}=recipe;
  const binding=JSON.stringify(['sicht1',task,source]);
  let answer=initial(), past=[], log=[];
  const view=()=>structuredClone({task,answer,revision:log.length,canUndo:past.length>0});
  function apply(action) {
    check(log.length<1000,'Bearbeitungsgrenze erreicht.');
    const next=structuredClone(answer);
    const measured=Boolean(answer.measurement);
    if(exact(action,['op']) && action.op==='undo') {
      check(past.length>0,'Nichts zum Rückgängigmachen.');
      answer=past.pop();
    } else if(exact(action,['op']) && action.op==='measure') {
      check(!measured && next.bottom.every(x=>x!==null) && next.bottom[0]!==next.bottom[1] &&
        next.forecast.flat().every(x=>x!==null),'Wähle zwei verschiedene Höhen und sage alle acht Ergebnisse voraus.');
      next.measurement=next.bottom.map(b=>read(task,b)[source]);
      past=[];
      answer=next;
    } else {
      check(exact(action,['op','index','value']));
      const {op,index,value}=action;
      if(op==='set' && !measured && integer(index,0,1) && integer(value,task.min,task.max)){
        if(next.bottom[index]!==value) next.forecast[index].fill(null);
        next.bottom[index]=value;
      } else if(op==='predict' && !measured && integer(index,0,7) && integer(value,0,1)){
        check(next.bottom[index>>2]!==null,'Wähle zuerst die Höhe.');
        next.forecast[index>>2][index%4]=value;
      } else if(op==='lamp' && measured && index===0 && integer(value,0,3)) {
        if(value!==next.lamp) next.edges.fill(null);
        next.lamp=value;
      } else if(op==='edge' && measured && next.lamp!==null && integer(index,0,1) && integer(value,0,99)){
        next.edges[index]=value;
      } else throw new RangeError('Prüfe Eingabe und Messphase.');
      past.push(answer);
      answer=next;
    }
    log.push(structuredClone(action));
  }
  if(stored!==null){
    check(exact(stored,['binding','log']) && stored.binding===binding && Array.isArray(stored.log) &&
      stored.log.length<=1000,'Falsche Versuchsfassung.');
    for(const action of stored.log) apply(action);
  }
  return {
    view,
    record:()=>structuredClone({binding,log}),
    grade:()=>evaluate(task,answer),
    act(revision,action){
      check(revision===log.length,'Der Versuch wurde inzwischen geändert. Bitte neu öffnen.');
      apply(action);
      return view();
    }
  };
}
