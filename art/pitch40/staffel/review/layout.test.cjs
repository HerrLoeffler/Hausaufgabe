/* CSS contract test. Computes media rules, minimum control widths and layout modes; no browser screenshots. */
const assert=require('node:assert/strict'),fs=require('node:fs');
let jsdom;try{jsdom=require('jsdom')}catch{jsdom=require('../../../math-classroom-learning-ux-20261016/tools/games/node_modules/jsdom')}
const raw=fs.readFileSync(process.argv[2]||'template.html','utf-8').replace(/data:video\/mp4;base64,[^<]*/,'data:video/mp4;base64,QUJD'),{JSDOM}=jsdom;
const dom=new JSDOM(raw),doc=dom.window.document;
const css=Array.from(doc.styleSheets[0].cssRules);
const states=[[320,568],[360,740],[375,800],[390,844],[430,932],[441,896],[600,960],[720,1080],[721,1024],[768,1024],[820,1180],[834,1194],[900,1080],[999,1240],[1000,723],[1024,728],[1100,760],[1150,843],[1151,843],[1280,720],[1366,768],[1440,900],[1920,1080],[2560,1440]];
let min=Infinity;
for(const [width,height] of states){
 function include(query){
  if(query.includes('prefers-reduced-motion'))return false;
  return query.split(' and ').every(expr=>{
    const [,op,axis,n]=expr.match(/^\((min|max)-(width|height):(\d+)px\)$/),v=axis==='width'?width:height;
    return op==='min'?v>=Number(n):v<=Number(n)
  })
 }
 doc.querySelector('style').textContent=css.flatMap(r=>r.media?include(r.media.mediaText)?Array.from(r.cssRules).map(x=>x.cssText):[]:[r.cssText]).join('\n');
 const cssOf=x=>dom.window.getComputedStyle(doc.querySelector(x)),v=(x,s)=>parseFloat(cssOf(x)[s])||0;
 if(width>720)assert.match(cssOf('.scenes').gridTemplateColumns,/repeat\(8,/);
 assert.match(cssOf('#exchange').gridTemplateColumns, width<=720?/repeat\(2,/:/repeat\(4,/);
 assert.equal(cssOf('.scenes').display,width<=720?'flex':'grid');
 assert.equal(cssOf('.rail').display,width<=720||width>999?'flex':'grid');
 assert.equal(cssOf('.layout').gridTemplateColumns==='1fr',width<=999);
 assert.equal(cssOf('#forward').display==='none',width<=720);
 assert.equal(cssOf('#loop span').display==='none',width<=720||width>=1000&&width<=1150);
 const total=width<=720?width-(width<=440?16:24):width<1000?Math.min(820,width-32):
     Math.min(width-Math.min(140,Math.max(40,width*.06)),1760,Math.max(1100,(height-440)*1.7778+Math.min(390,Math.max(332,width*.25))+Math.min(38,Math.max(20,width*.021))))-Math.min(390,Math.max(332,width*.25))-Math.min(38,Math.max(20,width*.021));
 const gap=v('.controls .group','gap'),time=width<=720?width<=370?56:69:120;
 const left=v('#play','width')+v('#play','marginRight')+time+v('.time','marginLeft')+(width>720?2*v('#forward','width')+3*gap:gap);
 const loop=v('#loop','width')||v('#loop','paddingLeft')+v('#loop','paddingRight')+19+(cssOf('#loop span').display==='none'?0:126+v('#loop','gap'));
 const right=loop+v('#speed','width')+['#mute','#subtitle','#magnify','#full'].reduce((n,i)=>n+v(i,'width'),0)+5*gap;
 const reserve=total-left-right-v('.controls','gap');
 assert.ok(reserve>0,'Control overflow '+width+': '+reserve);
 min=Math.min(min,reserve);
 if(width>720)assert.ok((total-4-7*Math.min(16,Math.max(6,width*.0075)))/8 > 62);
}
console.log('PASS',states.length,'CSS viewport checks, smallest estimated control reserve',Math.round(min),'px');
dom.window.close();
