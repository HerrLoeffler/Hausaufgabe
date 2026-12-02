'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const {JSDOM}=require('jsdom');
const core=require('../../functions/lib/visual-task').core;
const render=fs.readFileSync(path.join(__dirname,'../../visual/renderers.js'),'utf8');
const dataset=[
 ['bird','Pinguin','Tier 1',150,75],['fish','Lachs','Tier 2',150,180],['amph','Molch','Tier 3',150,285],
 ['fishGroup','Fische','Ziel A',570,75],['birdGroup','Vögel','Ziel B',570,180],['amphGroup','Amphibien','Ziel C',570,285],
];
function example(rows=dataset,opts={}){
 const window=new JSDOM('<div id="host"></div>').window,document=window.document;
 window.GC2=core;new Function('window','document',render)(window,document);
 const host=document.getElementById('host');
 const s={...core.example('connections'),spec:{directed:true,nodes:rows.map(([id,label,shortLabel,x,y])=>({id,label,shortLabel,x,y}))}};
 const controller=window.GCRenderer.mount(host,s,null,opts);
 return {window,host,controller};
}
test('short real labels sit directly under numbered and lettered circles',()=>{
 const {window,host,controller}=example(dataset,{inlineConnectionLabels:true});
 try {
  for(const [id,label,shortLabel] of dataset){
   const parts=[...host.querySelectorAll('svg [data-node="'+id+'"] text')].map(e=>e.textContent);
   assert.deepEqual(parts,[shortLabel.split(' ').pop(),label]);
  }
  assert.equal(host.querySelector('.node-legend'),null);
  host.querySelector('[data-node="bird"] text:last-child').dispatchEvent(new window.MouseEvent('click',{bubbles:true}));
  host.querySelector('[data-node="birdGroup"]').dispatchEvent(new window.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  assert.deepEqual(controller.getAnswer(),[['bird','birdGroup']]);
 } finally {window.close();}
});
test('long text and ordinary classroom renderer retain the full selectable legend',()=>{
 const rows=dataset.map(r=>[...r]); rows[0][1]='Eine lange Beschriftung mit mehreren bedeutenden Wörtern';
 for (const [input,opts] of [[rows,{inlineConnectionLabels:true}],[dataset,{}]]) {
  const {window,host}=example(input,opts);
  try {assert.match(host.querySelector('.node-legend').textContent,new RegExp(input[0][1]));}
  finally {window.close();}
 }
});
