/* Simulation of matrix controls and draw calls. Does not compile GPU shaders. */
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
let lib;try{lib=require('jsdom')}catch{lib=require('../../../math-classroom-learning-ux-20261016/tools/games/node_modules/jsdom')}
const input=fs.readFileSync(path.resolve(__dirname,'../stage/Atelier.html'),'utf8');
let count=0,current=[],errors=[],vc=new lib.VirtualConsole(),draw=null;
vc.on('jsdomError',e=>errors.push(String(e))).on('error',e=>errors.push(String(e)));
const api=new Proxy({getProgramParameter:()=>1,getShaderParameter:()=>1,uniformMatrix4fv:(m,b,T)=>{A.ok(T.every(Number.isFinite));current.push(...T)},drawElements:(m,c,i,k)=>{A.ok(c>0&&c%3===0&&k%4===0);count++}}, {get:(x,k)=>x[k]||(()=>{})});
const dom=new lib.JSDOM(input,{runScripts:'dangerously',virtualConsole:vc,beforeParse(w){
 w.ResizeObserver=class{observe(){}};
 w.requestAnimationFrame=f=>{draw=f;return 1};w.cancelAnimationFrame=()=>{draw=null};
 w.HTMLCanvasElement.prototype.getContext=()=>api;
 Object.defineProperty(w.HTMLCanvasElement.prototype,'clientWidth',{get:()=>970});
 Object.defineProperty(w.HTMLCanvasElement.prototype,'clientHeight',{get:()=>570});
}});
const win=dom.window,d=win.document,$=k=>d.getElementById(k);
A.deepEqual(errors,[]);A.equal($('name').textContent,'Coco');A.equal(d.querySelectorAll('nav button').length,4);
for(const b of d.querySelectorAll('nav button')){
 current=[];b.click();const mat=current;A.ok(mat.length>=30*16);
 A.equal($('name').textContent,b.textContent);
 const ctl=$('pose');current=[];ctl.value=100;ctl.oninput();A.notDeepEqual(current,mat);
 $('turn').value=20;$('turn').oninput();$('ang').value=-150;$('ang').oninput();
 $('cue').click();const now=win.performance.now();for(let i=0;i<28&&draw;i++)draw(now+100*i);
 A.equal($('cue').getAttribute('aria-pressed'),'false');$('reset').click();A.equal($('pose').value,'0');
}
A.deepEqual(errors,[]);A.equal($('error').hidden,true);console.log('PASS',count,'individuelle Zeichenbefehle simuliert, 4 Figuren, Posen und Rückstellung.');
