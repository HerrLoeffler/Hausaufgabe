export function run(x){
  function bad(){return {prompt:'Ungültiger Verlauf.',material:'Die Eingaben passen nicht zu dieser Aufgabe.',choices:[],score:0};}
  function perm(a,s){a=a.slice();for(var i=a.length-1;i>0;i--){var j=(s+i*13)%(i+1),t=a[i];a[i]=a[j];a[j]=t;s=((s/7)|0)+i+3;}return a}
  function cfg(seed){
    seed=seed>>>0;
    var pools=[['L1','L2','L3'],['A','B','C'],['rot','gelb','blau'],['1','2','3'],['oben','mitte','unten'],['Nord','Mitte','Süd']];
    var base=pools[seed%pools.length], ord=perm(base,seed+5), main=ord[0], b1=ord[1], b2=ord[2];
    var form=[
      main+' liegt im gemeinsamen Weg. Danach teilen sich zwei Wege mit '+b1+' und '+b2+'.',
      'Zwei Wege mit '+b1+' und '+b2+' führen zusammen; im gemeinsamen Weg liegt '+main+'.',
      'Ein Weg mit '+main+' versorgt danach zwei Teilwege mit '+b1+' und '+b2+'.',
      'Vor oder nach der Gabelung liegt '+main+' im gemeinsamen Abschnitt; '+b1+' und '+b2+' liegen je in einem eigenen Weg.'
    ][(seed/3|0)%4];
    var obs=[
      'Alle drei Lampen sind aus.',
      'Nur '+b1+' ist aus. '+main+' und '+b2+' leuchten weiter.',
      'Nur '+b2+' ist aus. '+main+' und '+b1+' leuchten weiter.'
    ];
    var obsP=perm([{id:0,t:obs[0]},{id:1,t:obs[1]},{id:2,t:obs[2]}],seed+11);
    var intP=perm([
      {id:0,t:'Die getrennte Stelle lag im gemeinsamen Weg aller Lampen.'},
      {id:1,t:'Die getrennte Stelle trennte nur einen eigenen Weg ab.'},
      {id:2,t:'Ich sehe ein Lampenbild, aber der Nachweis bleibt für mich offen.'}
    ],seed+19);
    var marks=['α','β','γ','δ','ε'], m=perm(marks,seed+29);
    var cuts=[
      {k:'C',o:0,l:'Stelle '+m[0]+': vor der Gabelung trennen',v:main+', '+b1+' und '+b2+' sind dunkel.'},
      {k:'B1',o:1,l:'Stelle '+m[1]+': im Weg bei '+b1+' trennen',v:b1+' ist dunkel, '+main+' und '+b2+' leuchten.'},
      {k:'B2',o:2,l:'Stelle '+m[2]+': im Weg bei '+b2+' trennen',v:b2+' ist dunkel, '+main+' und '+b1+' leuchten.'},
      {k:'C',o:0,l:'Stelle '+m[3]+': nach dem Zusammenführen trennen',v:main+', '+b1+' und '+b2+' sind dunkel.'}
    ];
    cuts=perm(cuts,seed+37);
    function idxBy(list,key,val){for(var i=0;i<list.length;i++)if(list[i][key]===val)return i;return -1}
    return {
      start:'Zu Beginn leuchten alle drei Lampen. '+form+' Trenne genau eine Stelle und beobachte.',
      cuts:cuts,obs:obsP,ints:intP,
      oi:[idxBy(obsP,'id',0),idxBy(obsP,'id',1),idxBy(obsP,'id',2)],
      ii:[idxBy(intP,'id',0),idxBy(intP,'id',1),idxBy(intP,'id',2)]
    };
  }
  function score(c,cut,obs,inti){
    var goodObs=obs===c.oi[cut.o];
    if(!goodObs)return 0;
    if(cut.k==='C'&&inti===c.ii[0])return 2;
    if((cut.k==='B1'||cut.k==='B2')&&inti===c.ii[1])return 2;
    if(inti===c.ii[2])return 1;
    return 0;
  }
  function num(v){return typeof v==='number'&&v===Math.floor(v)&&v>=0}
  function cases(seed){
    var c=cfg(seed), iC=-1,iB1=-1,iB2=-1;
    for(var i=0;i<c.cuts.length;i++){
      if(c.cuts[i].k==='C'&&iC<0)iC=i;
      else if(c.cuts[i].k==='B1')iB1=i;
      else if(c.cuts[i].k==='B2')iB2=i;
    }
    return {
      solution:[iB1,c.oi[1],c.ii[1]],
      alternative:[iB2,c.oi[2],c.ii[1]],
      partial:[iC,c.oi[0],c.ii[2]],
      wrong:[iC,c.oi[0],c.ii[1]]
    };
  }
  if(!x||typeof x!=='object')return bad();
  var seed=num(x.seed)?x.seed:0;
  if(x.op==='cases')return cases(seed);
  if(x.op!=='play'||!Array.isArray(x.actions))return bad();
  var c=cfg(seed), a=x.actions;
  if(a.length===0)return {prompt:'Trenne zuerst genau eine Verbindung.',material:c.start,choices:c.cuts.map(function(v){return v.l;}),score:0};
  if(!num(a[0])||a[0]>=c.cuts.length)return bad();
  var cut=c.cuts[a[0]];
  if(a.length===1)return {prompt:'Wähle das beobachtete Lampenbild.',material:'Nach dem Trennen siehst du: '+cut.v,choices:c.obs.map(function(v){return v.t;}),score:0};
  if(!num(a[1])||a[1]>=c.obs.length)return bad();
  if(a.length===2)return {prompt:'Deute jetzt deine Beobachtung.',material:'Beobachtet wurde: '+c.obs[a[1]].t,choices:c.ints.map(function(v){return v.t;}),score:0};
  if(!num(a[2])||a[2]>=c.ints.length)return bad();
  if(a.length>3)return bad();
  return {prompt:'Fertig.',material:'Beobachtet wurde: '+c.obs[a[1]].t,choices:[],score:score(c,cut,a[1],a[2])};
}
