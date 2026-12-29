export function run(x){
function I(v){return typeof v==='number'&&v>=0&&v===Math.floor(v)}
function bad(){return {prompt:'Prüfe die versteckte Regel.',material:'Ungültige Eingabe.',choices:[],score:0}}
if(!x||typeof x!=='object'||(x.op!=='play'&&x.op!=='cases')||!I(x.seed)||!Array.isArray(x.actions))return bad()
var s=x.seed,a=3+s%3,q=4+s%2,r=2+((s>>3)%2),truth=(s>>1)%2
var A={name:'A: +'+a+' dann ·'+r,f1:function(z){return z+a},f2:function(z){return z*r},full:function(z){return (z+a)*r}}
var B={name:'B: ·'+q+' dann +'+(r-1),f1:function(z){return z*q},f2:function(z){return z+(r-1)},full:function(z){return z*q+(r-1)}}
var cand=[A,B],tests=(function(){var t=[1,0,2+s%3,3+((s>>1)%2)],u=[],i;for(i=0;i<t.length;i++)if(u.indexOf(t[i])<0)u.push(t[i]);return u})()
function rest(dis,i,z){return dis===0?cand[i].f2(z):cand[i].f1(z)}
function uniq(dis,z,y){var m=0,i;for(i=0;i<2;i++)if(rest(dis,i,z)===y)m++;return m===1}
function base(){return 'Kandidaten: '+A.name+' oder '+B.name+'.'}
function step(ac){var i,d,t,z,y,c
 for(i=0;i<ac.length;i++)if(!I(ac[i]))return {ok:false}
 if(ac.length>3)return {ok:false}
 if(ac.length===0)return {ok:true,k:0}
 d=ac[0]; if(d<0||d>1)return {ok:false}
 if(ac.length===1)return {ok:true,k:1,d:d}
 t=ac[1]; if(t<0||t>=tests.length)return {ok:false}
 z=tests[t]; y=rest(d,truth,z)
 if(ac.length===2)return {ok:true,k:2,d:d,t:t,z:z,y:y}
 c=ac[2]; if(c<0||c>1)return {ok:false}
 return {ok:true,k:3,d:d,t:t,z:z,y:y,c:c}
 }
 function pts(st){if(!st.ok||st.k!==3)return 0; if(st.c!==truth)return 0; return uniq(st.d,st.z,st.y)?2:1}
 if(x.op==='cases'){
  var solution=[1,1,truth],alternative=[0,1,truth],partial=[0,0,truth],wrong=[1,1,1-truth]
  return {solution:solution,alternative:alternative,partial:partial,wrong:wrong}
 }
 var st=step(x.actions)
 if(!st.ok)return bad()
 if(st.k===0)return {prompt:'Schalte genau ein Modul ab, teste dann eine Zahl und entscheide.',material:base(),choices:['erstes Modul ausschalten','zweites Modul ausschalten'],score:0}
 if(st.k===1){
  var m1=st.d===0?'Das erste Modul ist aus. Sichtbar bleibt nur: A wirkt wie ·'+r+', B wirkt wie +'+(r-1)+'.':'Das zweite Modul ist aus. Sichtbar bleibt nur: A wirkt wie +'+a+', B wirkt wie ·'+q+'.'
  return {prompt:'Wähle jetzt eine Testzahl.',material:base()+' '+m1,choices:tests.map(function(v){return ''+v}),score:0}
 }
 if(st.k===2){
  var m2=(st.d===0?'Erstes Modul aus. ':'Zweites Modul aus. ')+'Testzahl '+st.z+' ergibt '+st.y+'.'
  return {prompt:'Welche volle Regel passt zu diesem Befund?',material:base()+' '+m2,choices:[A.name,B.name],score:0}
 }
 return {prompt:'Fertig.',material:base()+' Testzahl '+st.z+' ergab '+st.y+'.',choices:[],score:pts(st)}
}
