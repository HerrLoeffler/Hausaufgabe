'use strict';
// Independent reference answers for the ten fixed examples, not for arbitrary model output.
// Only the student contract enters the solvers. No use of the runtime solution or grade.
const assert = require('node:assert/strict');
const path = require('node:path');
const core = require(path.resolve(process.argv[2], 'atlas/studio/admin/build/studio-core.cjs'));
const only = rows => {
  assert.equal(rows.length, 1, 'Expected exactly one valid answer');
  return rows[0];
};
function perms(items) {
  if (!items.length) return [[]];
  return items.flatMap((first, i) => perms(items.filter((_, j) => i !== j)).map(rest => [first, ...rest]));
}
const uniqueBest = (items, score) => {
  const max = Math.max(...items.map(score));
  return only(items.filter(x => score(x) === max));
};
function solve(kind, f, questions) {
  switch (kind) {
    case 'witness': {
      const wrong = a => f.voices.flatMap(([l, r], i) => a.indexOf(l) > a.indexOf(r) ? [i] : []);
      const result = only(perms([0,1,2,3]).filter(a =>
        f.record.every(([l,r]) => a.indexOf(l) < a.indexOf(r)) && wrong(a).length === 1));
      return [f.speakers[only(wrong(result))], result.map(i => f.names[i])];
    }
    case 'mix': {
      const budget = Number(f.rule.match(/höchstens (\d+)/)[1]);
      const all = f.rows.flatMap((x,i) => f.rows.slice(i+1).map(y => {
        const [cost, shade, benefit, expense] = x.values.map((v,k) => v + y.values[k]);
        return {id:x.id+' + '+y.id,cost,a:2*shade+benefit-expense,b:shade+2*benefit-expense};
      }));
      const allowed = all.filter(t => t.cost <= budget);
      const win = uniqueBest(allowed, t => t.a);
      const bonus = Math.min(...all.filter(t => t.a > win.a).map(t => t.cost)) - budget;
      assert(Number.isFinite(bonus) && bonus > 0);
      return [win.id, uniqueBest(allowed,t => t.b).id, bonus];
    }
    case 'rhythm': {
      const beats = f.pattern.flatMap((v,i) => v ? [1+(i+f.shift)%8] : []).sort((a,b) => a-b);
      return [beats.join(' · '), beats.filter(pos => f.accompaniment[pos-1]).join(' · ') || 'Keiner'];
    }
    case 'habitat':
      return questions.map(q => {
        const features = f.names.map(n => {
          assert(q.includes('ohne '+n) !== q.includes('mit '+n));
          return Number(q.includes('mit '+n));
        });
        const pos = only(f.map.flatMap((row,i) => row.every((x,j)=>x===features[j]) ? [i] : []));
        return 'ABCD'[pos%4] + (1+Math.floor(pos/4));
      });
    case 'cipher': {
      const run = initial => f.program.reduce(([a,b,c,d], cmd) => {
        switch(cmd) {
          case 'Mitte tauschen': return [a,c,b,d];
          case 'Spiegeln': return [d,c,b,a];
          case 'Nach links': return [b,c,d,a];
          case 'Nach rechts': return [d,a,b,c];
          default: throw Error(cmd);
        }
      }, initial);
      const start = only(perms(f.names).filter(a => run(a).every((v,i) => v===f.target[i])));
      return [run(f.start),start];
    }
    case 'fair':
      return [row => Math.min(...row), row => row.reduce((sum,n) => sum+n,0)]
        .map(score => f.names[f.table.indexOf(uniqueBest(f.table,score))]);
    case 'route':
      return [-1,f.closed].map(closed => {
        const routes = [];
        function visit(visited, cost) {
          const at = visited.at(-1);
          if (at === 3) { routes.push({visited,cost}); return; }
          f.links.forEach((pair,i) => {
            if (i===closed || !pair.includes(at)) return;
            const next = pair.find(x => x!==at);
            if (!visited.includes(next)) visit([...visited,next],cost+f.times[i]);
          });
        }
        visit([0],0);
        return uniqueBest(routes,r => -r.cost).visited.map(i => f.names[i]).join(' → ');
      });
    case 'atoms': {
      let x=f.x, y=f.y, groups=0;
      assert(f.a>0 && f.b>0);
      while (x>=f.a && y>=f.b) { x-=f.a; y-=f.b; groups++; }
      return [groups,y,f.a+':'+f.b];
    }
    case 'lever': {
      const moment = f.left*f.l;
      const diff = moment - f.right*f.test;
      return [moment/f.right, diff===0?'Gleichgewicht':diff>0?'Links':'Rechts'];
    }
    case 'system': {
      const [a,b,c] = f.inputs.map(x=>x.v);
      assert.deepEqual(f.operations,['Summe','Rest nach Abzug (mindestens null)']);
      return [a+b,Math.max(0,a+b-c)];
    }
    default: throw Error('New plan needs a new independent solver');
  }
}
function display(k, j, v) {
  if (Array.isArray(v)) return v.join(' → ');
  if (k==='atoms' && j===2) return v.split(':').join(' × A und ')+' × B';
  if (k==='atoms') return v+(j?' Atome':' Molekül(e)');
  if (k==='lever' && !j) return v+' m';
  if (k==='system') return v+' Tiere';
  if (k==='mix' && j===2) return v+' Einheiten';
  return String(v);
}
function answers(s) {
  const k = s.kind;
  const labels = s.steps.map(step => step.label.split(' — ')[0]);
  const first = solve(k,s.facts,labels.map(l => l.split(' / Fall 2 · ')[0]));
  const second = s.second && solve(k,s.second.facts,labels.map(l => l.split(' / Fall 2 · ').at(-1)));
  return first.map((v,j) => {
    const step = s.steps[j];
    const proposed = step.label.match(/ — Vorschlag „(.+)“$/);
    if (proposed) {
      const correct = display(k,j,v);
      return proposed[1]===correct?'Stimmt':'Korrektur auf „'+correct+'“';
    }
    if (!second || !j) return Array.isArray(v)?JSON.stringify(v):String(v);
    if (Array.isArray(v)) return String(v.filter((x,i)=>x===second[j][i]).length);
    if (typeof v==='number') return String(second[j]-v);
    return '① '+display(k,j,v)+'   ·   ② '+display(k,j,second[j]);
  });
}
const plans = core.discovery.examples().plans;
assert.equal(new Set(plans.map(p=>p.kind)).size,10);
let fields=0, cases=0;
const errors=[];
for (const p of plans) for (const lens of ['Direkt','Fehlersuche','Gegenprobe']) {
  for (let i=0;i<100;i++) {
    try {
      const task=core.creative.sample({...p,lens},i);
      const solved=answers(structuredClone(task.student));
      assert.deepEqual(solved, task.key.map(String));
      fields+=solved.length;
      cases++;
    } catch (e) {
      errors.push({kind:p.kind,lens,i,why:e.message.slice(0,200)});
    }
  }
}
console.log({cases,fields,failed:errors.length});
for(const k of new Set(errors.map(e => e.kind)))console.log(errors.find(e=>e.kind===k));
if (errors.length) process.exitCode=1;
