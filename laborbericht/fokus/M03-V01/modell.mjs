export function run(x){
function n(v){return typeof v==='number'&&v>=0&&v===Math.floor(v)}
if(!x||typeof x!=='object'||!n(x.seed)||!Array.isArray(x.actions)||(x.op!=='play'&&x.op!=='cases'))return {prompt:'Fehler.',material:'Ungültige Eingabe.',choices:[],score:0}
const s=x.seed;
const a=2+s%4;
const b=2+((s>>2)%3);
const t=s%2;
const truth=(s>>1)%2;
const cand=t===0?[{name:'A: +'+a+' dann ·'+b,full:function(z){return (z+a)*b},first:function(z){return z+a},second:function(z){return z*b}},{name:'B: -'+a+' dann ·'+b,full:function(z){return (z-a)*b},first:function(z){return z-a},second:function(z){return z*b}}]:[{name:'A: ·'+b+' dann +'+a,full:function(z){return z*b+a},first:function(z){return z*b},second:function(z){return z+a}},{name:'B: ·'+b+' dann -'+a,full:function(z){return z*b-a},first:function(z){return z*b},second:function(z){return z-a}}];
const tests=(function(){const r=[0,1,2+s%3,4+s%2];const u=[];for(let i=0;i<r.length;i++)if(u.indexOf(r[i])<0)u.push(r[i]);return u})();
const goodDisable=t===0?1:0;
const badDisable=1-goodDisable;
function pred(ci,dis,z){return dis===0?cand[ci].second(z):cand[ci].first(z)}
function discr(dis,z){return pred(0,dis,z)!==pred(1,dis,z)}
function baseMat(){return 'Kandidaten: '+cand[0].name+' oder '+cand[1].name+'.'}
function state(actions){
 if(actions.length===0)return {ok:true,step:0};
 if(actions.length>3)return {ok:false};
 for(let i=0;i<actions.length;i++)if(!n(actions[i]))return {ok:false};
 const d=actions[0];
 if(d<0||d>1)return {ok:false};
 if(actions.length===1)return {ok:true,step:1,d};
 const ti=actions[1];
 if(ti<0||ti>=tests.length)return {ok:false};
 const z=tests[ti],y=pred(truth,d,z);
 if(actions.length===2)return {ok:true,step:2,d,ti,z,y};
 const ci=actions[2];
 if(ci<0||ci>1)return {ok:false};
 return {ok:true,step:3,d,ti,z,y,ci};
 }
 function score(st){if(!st.ok||st.step!==3)return 0; if(st.ci!==truth)return 0; return discr(st.d,st.z)?2:1}
 if(x.op==='cases'){
  const goodTests=[]; for(let i=0;i<tests.length;i++)if(discr(goodDisable,tests[i]))goodTests.push(i);
  const gi=goodTests[0], ai=goodTests[1]!==undefined?goodTests[1]:goodTests[0], bi=goodTests[0];
  return {solution:[goodDisable,gi,truth],alternative:[goodDisable,ai,truth],partial:[badDisable,bi,truth],wrong:[goodDisable,gi,1-truth]};
 }
 const st=state(x.actions);
 if(!st.ok)return {prompt:'Prüfe die versteckte Regel.',material:baseMat(),choices:[],score:0};
 if(st.step===0)return {prompt:'Schalte genau einen Schritt ab, teste dann eine Zahl und entscheide.',material:baseMat(),choices:['ersten Schritt ausschalten','zweiten Schritt ausschalten'],score:0};
 if(st.step===1){
  const m=st.d===0?'Der erste Schritt ist aus. Jetzt wirkt nur noch Schritt 2.':'Der zweite Schritt ist aus. Jetzt wirkt nur noch Schritt 1.';
  return {prompt:'Wähle jetzt eine Testzahl.',material:baseMat()+' '+m,choices:tests.map(function(v){return ''+v}),score:0};
 }
 if(st.step===2){
  const m=(st.d===0?'Erster Schritt aus.':'Zweiter Schritt aus.')+' Test '+st.z+' ergibt '+st.y+'.';
  return {prompt:'Welche volle Regel passt dazu?',material:baseMat()+' '+m,choices:[cand[0].name,cand[1].name],score:0};
 }
 return {prompt:'Fertig.',material:baseMat()+' Test '+st.z+' ergab '+st.y+'.',choices:[],score:score(st)}
}
