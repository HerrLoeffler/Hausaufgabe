export function run(x){
  function bad(){return {prompt:'Ungültiger Verlauf.',material:'Die Eingaben passen nicht zu dieser Aufgabe.',choices:[],score:0};}
  function perm(a,s){a=a.slice();for(var i=a.length-1;i>0;i--){var j=(s+i*7)%(i+1),t=a[i];a[i]=a[j];a[j]=t;s=((s/3)|0)+i;}return a}
  function cfg(seed){
    seed=seed>>>0;
    var names=[['L1','L2','L3'],['A','B','C'],['rot','gelb','blau'],['1','2','3'],['oben','mitte','unten']][seed%5];
    var m=names[0],a=names[1],b=names[2];
    var form=[
      'Alle drei Lampen leuchten. Eine Lampe liegt im gemeinsamen Weg, zwei liegen in zwei Teilwegen.',
      'Alle drei Lampen leuchten. Zwei Teilwege treffen sich wieder zu einem gemeinsamen Weg mit einer weiteren Lampe.',
      'Alle drei Lampen leuchten. Ein gemeinsamer Weg speist zwei Teilwege mit je einer Lampe.',
      'Alle drei Lampen leuchten. Vor dem Aufteilen liegt eine Lampe, in jedem Teilweg liegt eine weitere.',
      'Alle drei Lampen leuchten. Eine Lampe ist gemeinsam, die beiden anderen liegen in getrennten Teilwegen.'
    ][(seed/5|0)%5];
    var cuts=[
      {k:'S',l:'Stelle X trennen',m:'Nach dem Trennen: '+m+', '+a+' und '+b+' sind aus.'},
      {k:'P1',l:'Stelle Y trennen',m:'Nach dem Trennen: '+a+' ist aus, '+m+' und '+b+' leuchten weiter.'},
      {k:'P2',l:'Stelle Z trennen',m:'Nach dem Trennen: '+b+' ist aus, '+m+' und '+a+' leuchten weiter.'}
    ];
    cuts=perm(cuts,seed+11);
    var map={};
    for(var i=0;i<cuts.length;i++)map[cuts[i].k]=i;
    return {
      start:form+' Trenne genau eine Verbindung und beobachte die Lampen.',
      cuts:cuts,
      map:map,
      deut:['Der getrennte Teil lag in Reihe.','Der getrennte Teil war ein paralleler Teilweg.','Ich kann das aus dieser Beobachtung nicht sicher folgern.']
    };
  }
  function scoreOf(k,d){
    if(k==='S') return d===0?2:d===2?1:0;
    if(k==='P1'||k==='P2') return d===1?2:d===2?1:0;
    return 0;
  }
  function validIndex(v,n){return typeof v==='number'&&v===Math.floor(v)&&v>=0&&v<n;}
  function cases(seed){
    var c=cfg(seed);
    return {
      solution:[c.map.S,0],
      alternative:[c.map.P1,1],
      partial:[c.map.P2,2],
      wrong:[c.map.P1,0]
    };
  }
  if(!x||typeof x!=='object')return bad();
  var seed=(typeof x.seed==='number'&&x.seed>=0&&x.seed===Math.floor(x.seed))?x.seed:0;
  if(x.op==='cases'){
    if(!Array.isArray(x.actions)||x.actions.length!==0)return {solution:[0,0],alternative:[1,1],partial:[2,2],wrong:[2,0]};
    return cases(seed);
  }
  if(x.op!=='play'||!Array.isArray(x.actions))return bad();
  var c=cfg(seed),acts=x.actions;
  if(acts.length===0)return {prompt:'Trenne zuerst genau eine Verbindung.',material:c.start,choices:c.cuts.map(function(v){return v.l;}),score:0};
  if(!validIndex(acts[0],c.cuts.length))return bad();
  var first=c.cuts[acts[0]];
  if(acts.length===1)return {prompt:'Deute jetzt diese Beobachtung.',material:first.m,choices:c.deut.slice(),score:0};
  if(!validIndex(acts[1],c.deut.length))return bad();
  if(acts.length>2)return bad();
  return {prompt:'Fertig.',material:first.m,choices:[],score:scoreOf(first.k,acts[1])};
}
