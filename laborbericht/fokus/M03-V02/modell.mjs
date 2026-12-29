export function run(x){
function isInt(v){return typeof v==='number'&&v>=0&&v===Math.floor(v)}
function bad(){return {prompt:'Prüfe die Zahlmaschine.',material:'Ungültige Eingabe.',choices:[],score:0}}
if(!x||typeof x!=='object'||(x.op!=='play'&&x.op!=='cases')||!isInt(x.seed)||!Array.isArray(x.actions))return bad();
for(var i=0;i<x.actions.length;i++)if(!isInt(x.actions[i]))return bad();
var s=x.seed;
var b=2+(s%5), a=b-1;
var truth=(s>>3)&1;
var good=s%2?0:1;
var badSw=1-good;
var extra=2+((s>>1)%4);
if(extra===1)extra=5;
if(extra===0||extra===2)extra=4;
var tests=[1,0,2,extra], seen={}, arr=[];
for(i=0;i<tests.length;i++)if(!seen[tests[i]]){seen[tests[i]]=1;arr.push(tests[i])}
while(arr.length<4){extra++;if(extra!==1&&!seen[extra]){seen[extra]=1;arr.push(extra)}}
tests=arr;
function full(ci,z){return ci===0?(z+a)*b:z*b+a}
 function pred(ci,sw,z){
  if(sw===0)return ci===0?z*b:z+a;
  return ci===0?z+a:z*b;
 }
 function discr(sw,z){return pred(0,sw,z)!==pred(1,sw,z)}
 function cname(ci){return ci===0?'A: +'+a+' dann ·'+b:'B: ·'+b+' dann +'+a}
 function base(){return 'Kandidaten: '+cname(0)+' oder '+cname(1)+'.'}
 function parse(actions){
  if(actions.length>3)return {ok:false};
  if(actions.length===0)return {ok:true,step:0};
  var sw=actions[0];
  if(sw!==0&&sw!==1)return {ok:false};
  if(actions.length===1)return {ok:true,step:1,sw:sw};
  var ti=actions[1];
  if(ti<0||ti>=tests.length)return {ok:false};
  var z=tests[ti], y=pred(truth,sw,z);
  if(actions.length===2)return {ok:true,step:2,sw:sw,ti:ti,z:z,y:y};
  var ci=actions[2];
  if(ci!==0&&ci!==1)return {ok:false};
  return {ok:true,step:3,sw:sw,ti:ti,z:z,y:y,ci:ci};
 }
 function pts(st){
  if(!st.ok||st.step!==3||st.ci!==truth)return 0;
  return st.sw===good&&discr(st.sw,st.z)?2:1;
 }
 function pick(sw,want){
  for(var j=0;j<tests.length;j++)if(discr(sw,tests[j])===want)return j;
  return 0;
 }
 if(x.op==='cases'){
  var d1=pick(good,true), d2=d1;
  for(i=0;i<tests.length;i++)if(i!==d1&&discr(good,tests[i])){d2=i;break}
  var nd=pick(good,false);
  return {solution:[good,d1,truth],alternative:[good,d2,truth],partial:[good,nd,truth],wrong:[good,d1,1-truth]};
 }
 var st=parse(x.actions);
 if(!st.ok)return bad();
 if(st.step===0)return {prompt:'Schalte genau ein Modul ab, teste dann eine Zahl und entscheide.',material:base(),choices:['erstes Modul aus','zweites Modul aus'],score:0};
 if(st.step===1){
  var m=st.sw===0?'Erstes Modul aus: sichtbar bleibt nur ·'+b+' bei A und +'+a+' bei B.':'Zweites Modul aus: sichtbar bleibt nur +'+a+' bei A und ·'+b+' bei B.';
  return {prompt:'Wähle jetzt eine Testzahl.',material:base()+' '+m,choices:tests.map(function(v){return ''+v}),score:0};
 }
 if(st.step===2){
  var m2=(st.sw===0?'Erstes Modul aus. ':'Zweites Modul aus. ')+'Testzahl '+st.z+' ergibt '+st.y+'.';
  return {prompt:'Welche volle Regel passt zu diesem Befund?',material:base()+' '+m2,choices:[cname(0),cname(1)],score:0};
 }
 return {prompt:'Fertig.',material:base()+' Testzahl '+st.z+' ergab '+st.y+'.',choices:[],score:pts(st)}
}
