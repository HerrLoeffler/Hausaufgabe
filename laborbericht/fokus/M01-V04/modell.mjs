export function run(x){
  function end0(){return {prompt:'Ungültiger Verlauf.',material:'Die Eingaben passen nicht zu dieser Aufgabe.',choices:[],score:0};}
  function okInt(n){return typeof n==='number'&&n===Math.floor(n)&&n>=0}
  function perm(a,s){a=a.slice();for(var i=a.length-1;i>0;i--){var j=(s+i*13)%(i+1),t=a[i];a[i]=a[j];a[j]=t;s=(s*17+i)%9973}return a}
  function cfg(seed){
    seed=seed>>>0;
    var sets=[['rot','gelb','blau'],['A','B','C'],['1','2','3'],['oben','mitte','unten'],['Nord','Ost','West']];
    var n=sets[seed%sets.length],m=n[0],b1=n[1],b2=n[2];
    var forms=[
      m+' liegt auf dem gemeinsamen Weg; danach teilt sich der Strom zu '+b1+' und '+b2+'.',
      'Vor der Teilung liegt '+m+'; in den zwei Seitenwegen liegen '+b1+' und '+b2+'.',
      m+' ist auf dem Stück, das beide Seitenwege gemeinsam nutzen; '+b1+' und '+b2+' liegen je auf einem eigenen Seitenweg.',
      'Ein Weg mit '+m+' speist zwei getrennte Wege mit '+b1+' und '+b2+'.',
      'Die Leitung führt erst über '+m+' und verzweigt dann zu '+b1+' und '+b2+'.'
    ][(seed/5|0)%5];
    var cuts=perm([
      {k:'S',l:'Stelle links'},
      {k:'P1',l:'Stelle oben'},
      {k:'P2',l:'Stelle unten'}
    ],seed+11);
    var lamps=perm([m,b1,b2],seed+23);
    var deut=perm(['Nur ein eigener Weg wurde abgetrennt.','Ein gemeinsames Stück wurde unterbrochen.','Das reicht noch nicht als Nachweis.'],seed+37);
    return {m:m,b1:b1,b2:b2,text:forms,cuts:cuts,lamps:lamps,deut:deut};
  }
  function state(c,k){
    if(k==='S')return ((c.m+' aus, '+c.b1+' aus, '+c.b2+' aus'));
    if(k==='P1')return ((c.m+' an, '+c.b1+' aus, '+c.b2+' an'));
    return ((c.m+' an, '+c.b1+' an, '+c.b2+' aus'));
  }
  function onOff(c,k,l){
    if(k==='S')return 'aus';
    if(k==='P1')return l===c.b1?'aus':'an';
    return l===c.b2?'aus':'an';
  }
  function score(c,k,l,d){
    var wantPar=c.deut.indexOf('Nur ein eigener Weg wurde abgetrennt.');
    var wantSer=c.deut.indexOf('Ein gemeinsames Stück wurde unterbrochen.');
    if((k==='P1'||k==='P2')&&d===wantPar)return l===c.m?2:1;
    if(k==='S'&&d===wantSer)return 1;
    return 0;
  }
  function cases(seed){
    var c=cfg(seed),iS=0,iP1=0,iP2=0;
    for(var i=0;i<c.cuts.length;i++){if(c.cuts[i].k==='S')iS=i;else if(c.cuts[i].k==='P1')iP1=i;else iP2=i}
    var im=c.lamps.indexOf(c.m),ipar=c.deut.indexOf('Nur ein eigener Weg wurde abgetrennt.'),iser=c.deut.indexOf('Ein gemeinsames Stück wurde unterbrochen.'),ib1=c.lamps.indexOf(c.b1);
    return {solution:[iP1,im,ipar],alternative:[iP2,im,ipar],partial:[iS,im,iser],wrong:[iS,im,ipar]};
  }
  if(!x||typeof x!=='object')return end0();
  var seed=okInt(x.seed)?x.seed:0;
  if(x.op==='cases')return cases(seed);
  if(x.op!=='play'||!Array.isArray(x.actions))return end0();
  var c=cfg(seed),a=x.actions;
  if(a.length===0)return {prompt:'Trenne zuerst genau eine markierte Stelle.',material:'Alle drei Lampen leuchten. '+c.text+' Wähle eine Stelle und beobachte danach den Zustand.',choices:c.cuts.map(function(v){return v.l;}),score:0};
  if(!okInt(a[0])||a[0]>=c.cuts.length)return end0();
  var k=c.cuts[a[0]].k,s=state(c,k);
  if(a.length===1)return {prompt:'Welche Lampe prüfst du jetzt als Beleg?',material:'Aktueller Zustand: '+s+'.',choices:c.lamps.slice(),score:0};
  if(!okInt(a[1])||a[1]>=c.lamps.length)return end0();
  var l=c.lamps[a[1]],z=onOff(c,k,l);
  if(a.length===2)return {prompt:'Welche Deutung passt zu deinem Nachweis?',material:'Aktueller Zustand: '+s+'. Geprüft wurde '+l+': '+z+'.',choices:c.deut.slice(),score:0};
  if(!okInt(a[2])||a[2]>=c.deut.length||a.length>3)return end0();
  return {prompt:'Fertig.',material:'Aktueller Zustand: '+s+'. Geprüft wurde '+l+': '+z+'.',choices:[],score:score(c,k,l,a[2])};
}
