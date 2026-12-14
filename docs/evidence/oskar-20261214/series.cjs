'use strict';
// Exercise the ten example selectors and all pages of both series via the offline export.
const { readFileSync } = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');
const { resolve } = require('node:path');
const assert = require('node:assert/strict');
const html = readFileSync(process.argv[3],'utf8');
const {creative,discovery} = require(resolve(process.argv[2],'atlas/studio/admin/build/studio-core.cjs'));
let pages=0, fields=0;
const errors=[];
const plans=discovery.examples().plans;
assert.equal(plans.length,10);
for (const [i,p] of plans.entries()) {
  for (const n of [10,20]) {
    const virtualConsole=new VirtualConsole().on('jsdomError',e => errors.push(e.message));
    const dom=new JSDOM(html,{url:'https://demo.invalid/',runScripts:'dangerously',virtualConsole});
    try {
      const doc=dom.window.document;
      dom.window.confirm=()=>true;
      doc.querySelectorAll('.ds-list .ds-item')[i].click();
      const button=[...doc.querySelectorAll('#lab button')].find(x => x.textContent===n+' ähnliche');
      assert(button && !button.disabled);
      button.click();
      const series=discovery.batch(p,n);
      assert.equal(doc.querySelectorAll('.ds-pages button').length,n);
      const unique=new Set(),modes=new Set();
      for (const [j,z] of series.batch.entries()) {
        doc.querySelectorAll('.ds-pages button')[j].click();
        const t=creative.sample(z.plan,z.i),s=t.student;
        assert.equal(doc.querySelector('.ds-pages [aria-pressed=true]').textContent,String(j+1));
        assert.equal(doc.querySelectorAll('fieldset').length,s.steps.length);
        const shown=doc.querySelector('#lab').textContent;
        assert(shown.includes('Fall '+(j+1)+' / '+n+' · '+z.plan.lens));
        assert(shown.includes(s.title));
        assert(!Object.hasOwn(s,'key') && !Object.hasOwn(s,'solution'));
        unique.add(JSON.stringify(s));
        modes.add(z.plan.lens);
        const correct=t.key.map((v,k) => s.steps[k].type==='position'?v.split('|')[0]:String(v));
        assert.equal(creative.grade(t,correct).points,s.steps.length);
        assert.equal(creative.grade(t,[]).points,0);
        for (let k=0;k<correct.length;k++) {
          const wrong=correct.slice();
          wrong[k]='???';
          assert.equal(creative.grade(t,wrong).points,correct.length-1);
          fields++;
        }
        pages++;
      }
      assert.equal(unique.size,n);
      assert.equal(modes.size,3);
    } finally { dom.window.close(); }
  }
}
assert.deepEqual(errors,[]);
console.log({pages,fields});
