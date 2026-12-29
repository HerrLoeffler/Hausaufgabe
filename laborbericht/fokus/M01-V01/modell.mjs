export function run(x){
  function bad(){return {prompt:'Ungültiger Verlauf.',material:'Die Eingaben passen nicht zu dieser Aufgabe.',choices:[],score:0};}
  function perm(a,s){a=a.slice();for(var i=a.length-1;i>0;i--){var j=(s+i*7)%(i+1),t=a[i];a[i]=a[j];a[j]=t;s=((s/3)|0)+i;}return a}
  function cfg(seed){
    seed=seed>>>0;
    var sets=[['L1','L2','L3'],['A','B','C'],['rot','gelb','blau'],['1','2','3'],['oben','mitte','unten']][seed%5];
    var main=sets[0],b1=sets[1],b2=sets[2];
    var forms=[
      main+' liegt im Hauptweg, danach teilen sich '+b1+' und '+b2+' in zwei Zweige.',
      b1+' und '+b2+' liegen in zwei Zweigen, danach liegt '+main+' im gemeinsamen Rückweg.',
      'Vor der Verzweigung liegt '+main+'; im oberen Zweig '+b1+', im unteren '+b2+'.',
      'Ein gemeinsamer Weg mit '+main+' speist zwei Teilwege mit '+b1+' und '+b2+'.',
      main+' ist gemeinsam, '+b1+' und '+b2+' liegen nebeneinander in zwei Zweigen.'
    ][(seed/5|0)%5];
    var cuts=[
      {k:'S',l:'Verbindung vor der Verzweigung trennen',m:'Nach dem Trennen: '+main+', '+b1+' und '+b2+' sind aus.'},
      {k:'P1',l:'oberen Zweig bei '+b1+' trennen',m:'Nach dem Trennen: '+b1+' ist aus, '+main+' und '+b2+' leuchten weiter.'},
      {k:'P2',l:'unteren Zweig bei '+b2+' trennen',m:'Nach dem Trennen: '+b2+' ist aus, '+main+' und '+b1+' leuchten weiter.'},
      {k:'S',l:'Rückweg nach dem Zusammenführen trennen',m:'Nach dem Trennen: '+main+', '+b1+' und '+b2+' sind aus.'}
    ];
    cuts=perm(cuts,seed+11);
    return {text:forms,start:'Zu Beginn leuchten alle drei Lampen. '+forms+' Trenne genau eine Verbindung und beobachte.',cuts:cuts,deut:['Der getrennte Teil lag in Reihe.','Der getrennte Zweig war parallel.','Ich habe nur das Endbild gelesen.']};
  }
  function evalScore(kind,d){return kind==='P1'||kind==='P2'?d===1?2:0:kind==='S'&&d===0?1:0}
  function cases(seed){
    var c=cfg(seed),iS=-1,iP1=-1,iP2=-1;
    for(var i=0;i<c.cuts.length;i++){if(c.cuts[i].k==='S'&&iS<0)iS=i;else if(c.cuts[i].k==='P1')iP1=i;else if(c.cuts[i].k==='P2')iP2=i;}
    return {solution:[iP1,1],alternative:[iP2,1],partial:[iS,0],wrong:[iS,1]};
  }
  if(!x||typeof x!=='object')return bad();
  var seed=(typeof x.seed==='number'&&x.seed>=0&&x.seed===Math.floor(x.seed))?x.seed:0;
  if(x.op==='cases')return cases(seed);
  if(x.op!=='play')return bad();
  if(!Array.isArray(x.actions))return bad();
  var c=cfg(seed),a=x.actions;
  if(a.length===0)return {prompt:'Trenne zuerst genau eine Verbindung.',material:c.start,choices:c.cuts.map(function(v){return v.l;}),score:0};
  if(typeof a[0]!=='number'||a[0]!==Math.floor(a[0])||a[0]<0||a[0]>=c.cuts.length)return bad();
  var first=c.cuts[a[0]];
  if(a.length===1)return {prompt:'Deute jetzt deine Beobachtung.',material:first.m,choices:c.deut.slice(),score:0};
  if(typeof a[1]!=='number'||a[1]!==Math.floor(a[1])||a[1]<0||a[1]>=c.deut.length)return bad();
  if(a.length>2)return bad();
  return {prompt:'Fertig.',material:first.m,choices:[],score:evalScore(first.k,a[1])};
}
