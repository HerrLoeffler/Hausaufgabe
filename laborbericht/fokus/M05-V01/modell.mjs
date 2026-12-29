export function run(x){
  function bad(){return {prompt:'Eingabe ungueltig.',material:'Der Ablauf ist beendet.',choices:[],score:0};}
  function nat(n){return typeof n==='number'&&n>=0&&n===Math.floor(n);}
  function cfg(seed){
    var base=40+10*(seed%8),gap=20+10*(Math.floor(seed/8)%6),small=base,large=base+gap,d=gap;
    var swap=seed%2,va=swap?large:small,vb=swap?small:large;
    var si=swap?1:0,li=1-si;
    return {va:va,vb:vb,d:d,si:si,li:li};
  }
  function score(c,a){
    if(a.length!==2) return 0;
    var first=a[0],last=a[1];
    if((first!==0&&first!==1)||last<0||last>3) return 0;
    if(first===c.si&&(last===0||last===2)) return 2;
    if(first===c.li&&last===0) return 1;
    return 0;
  }
  function cases(seed){
    var c=cfg(seed);
    return {
      solution:[c.si,0],
      alternative:[c.si,2],
      partial:[c.li,0],
      wrong:[c.li,1]
    };
  }
  if(!x||typeof x!=='object'||!nat(x.seed)||!Array.isArray(x.actions)) return bad();
  if(x.op==='cases') return cases(x.seed);
  if(x.op!=='play') return bad();
  var c=cfg(x.seed),a=x.actions,i;
  for(i=0;i<a.length;i++) if(!nat(a[i])) return bad();
  if(a.length===0){
    return {
      prompt:'Waehle ein Glas, das mit Wasser verduennt werden soll.',
      material:'Glas A: '+c.va+' ml. Glas B: '+c.vb+' ml. Beide wirken anfangs gleich salzig. Du darfst genau einem Glas '+c.d+' ml Wasser zugeben.',
      choices:['Glas A verduennen','Glas B verduennen'],
      score:0
    };
  }
  if(a[0]!==0&&a[0]!==1) return bad();
  var va=c.va,vb=c.vb,txt='';
  if(a[0]===0){va+=c.d;txt='Nach der Verduennung wirkt Glas A nun weniger salzig als Glas B.';}
  else {vb+=c.d;txt='Nach der Verduennung wirkt Glas B nun weniger salzig als Glas A.';}
  if(a.length===1){
    return {
      prompt:'Ziehe die beste Folgerung aus dieser Gegenprobe.',
      material:'Glas A: '+va+' ml. Glas B: '+vb+' ml. '+txt,
      choices:[
        'Vorher hatten beide die gleiche Konzentration.',
        'Vorher war nur gleich viel Salz enthalten.',
        'Die Verduennung spricht gegen nur gleich viel Salz.',
        'Mit dieser Probe kann man das nicht unterscheiden.'
      ],
      score:0
    };
  }
  if(a[1]<0||a[1]>3) return bad();
  if(a.length>2) return bad();
  return {
    prompt:'Die Abgabe ist abgeschlossen.',
    material:'Glas A: '+va+' ml. Glas B: '+vb+' ml. '+txt,
    choices:[],
    score:score(c,a)
  };
}
