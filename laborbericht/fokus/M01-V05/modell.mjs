export function run(x){
  function done(p,m,s){return {prompt:p,material:m,choices:[],score:s};}
  function bad(){return done('Ungültiger Verlauf.','Die Eingaben passen nicht zu dieser Aufgabe.',0);}
  function perm(a,s){a=a.slice();for(var i=a.length-1;i>0;i--){var j=(s+i*13)%(i+1),t=a[i];a[i]=a[j];a[j]=t;s=((s/7)|0)+i+3;}return a}
  function cfg(seed){
    seed=seed>>>0;
    var lampSets=[['rot','gelb','blau'],['A','B','C'],['1','2','3'],['oben','mitte','unten'],['Nord','Mitte','Süd'],['links','Mitte','rechts']];
    var ls=lampSets[seed%lampSets.length], main=ls[0], b1=ls[1], b2=ls[2];
    var texts=[
      main+' liegt im gemeinsamen Stück; danach teilen sich zwei Wege mit '+b1+' und '+b2+'.',
      'Zwei Teilwege mit '+b1+' und '+b2+' treffen sich wieder; im gemeinsamen Stück liegt '+main+'.',
      'Ein einfacher Kreis verzweigt sich in zwei Wege: einer mit '+b1+', einer mit '+b2+'; '+main+' liegt im Stück, das beide gemeinsam nutzen.',
      main+' wird von beiden Teilwegen gemeinsam genutzt. In den zwei eigenen Wegen liegen '+b1+' und '+b2+'.'
    ][(seed/6|0)%4];
    var cutCore=[
      {k:'S', id:'K1', l:'Stelle K1 trennen', near:main, local:'An der getrennten Stelle fällt '+main+' sofort aus.'},
      {k:'P1',id:'K2', l:'Stelle K2 trennen', near:b1, local:'An der getrennten Stelle fällt '+b1+' sofort aus.'},
      {k:'P2',id:'K3', l:'Stelle K3 trennen', near:b2, local:'An der getrennten Stelle fällt '+b2+' sofort aus.'}
    ];
    var cuts=perm(cutCore,seed+11);
    var probes=perm([{lamp:main},{lamp:b1},{lamp:b2}],seed+23);
    return {
      start:'Zu Beginn leuchten alle drei Lampen. '+texts+' Trenne genau eine Stelle und prüfe danach genau eine Lampe.',
      cuts:cuts,
      probes:probes,
      deut:[
        'Der getrennte Teil lag im gemeinsamen Weg.',
        'Nur ein eigener Weg wurde abgetrennt.',
        'Dafür reicht meine Prüfung noch nicht.'
      ],
      map:{main:main,b1:b1,b2:b2}
    };
  }
  function status(kind,map,l){
    if(kind==='S')return 'aus';
    if(kind==='P1')return l===map.b1?'aus':'an';
    return l===map.b2?'aus':'an';
  }
  function score(kind,probeLamp,deut,map){
    if(deut===1){
      if(kind==='P1'&&(probeLamp===map.main||probeLamp===map.b2))return 2;
      if(kind==='P2'&&(probeLamp===map.main||probeLamp===map.b1))return 2;
      if(kind==='P1'||kind==='P2')return 1;
      return 0;
    }
    if(deut===0)return kind==='S'?1:0;
    return 0;
  }
  function find(c,pred){for(var i=0;i<c.length;i++)if(pred(c[i],i))return i;return -1}
  function cases(seed){
    var c=cfg(seed), ciP1=find(c.cuts,function(v){return v.k==='P1'}), ciS=find(c.cuts,function(v){return v.k==='S'});
    var piMain=find(c.probes,function(v){return v.lamp===c.map.main});
    var piOther=find(c.probes,function(v){return v.lamp===c.map.b2});
    if(piOther<0||status('P1',c.map,c.probes[piOther].lamp)!=='an')piOther=find(c.probes,function(v){return v.lamp!==c.map.b1});
    return {
      solution:[ciP1,piMain,1],
      alternative:[ciP1,piOther,1],
      partial:[ciS,piMain,0],
      wrong:[ciS,piMain,1]
    };
  }
  if(!x||typeof x!=='object')return bad();
  var seed=(typeof x.seed==='number'&&x.seed>=0&&x.seed===Math.floor(x.seed))?x.seed:0;
  if(x.op==='cases')return cases(seed);
  if(x.op!=='play'||!Array.isArray(x.actions))return bad();
  var c=cfg(seed), a=x.actions;
  function idx(v,n){return typeof v==='number'&&v===Math.floor(v)&&v>=0&&v<n}
  if(a.length===0)return {prompt:'Trenne zuerst genau eine Stelle.',material:c.start,choices:c.cuts.map(function(v){return v.l;}),score:0};
  if(!idx(a[0],c.cuts.length))return bad();
  var cut=c.cuts[a[0]];
  if(a.length===1)return {prompt:'Prüfe jetzt genau eine Lampe.',material:cut.local+' Mehr siehst du noch nicht sicher.',choices:c.probes.map(function(v){return v.lamp+' prüfen';}),score:0};
  if(!idx(a[1],c.probes.length))return bad();
  var probe=c.probes[a[1]].lamp, st=status(cut.k,c.map,probe);
  if(a.length===2)return {prompt:'Deute nun deine Trennung mit dieser Prüfung.',material:'Prüfung: '+probe+' ist '+st+'.',choices:c.deut.slice(),score:0};
  if(!idx(a[2],c.deut.length)||a.length>3)return bad();
  return done('Fertig.','Prüfung: '+probe+' ist '+st+'.',score(cut.k,probe,a[2],c.map));
}
