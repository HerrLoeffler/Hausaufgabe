export function run(x){
  function end(msg){return {prompt:'Die Abgabe ist abgeschlossen.',material:msg,choices:[],score:0};}
  function nat(n){return typeof n==='number'&&n>=0&&n===Math.floor(n);}
  function cfg(seed){
    var base=70+10*(seed%5);
    var gap=30+10*(Math.floor(seed/5)%4);
    var d=15+10*(Math.floor(seed/20)%2);
    var swap=seed%2;
    var small=base,large=base+gap;
    var va=swap?large:small;
    var vb=swap?small:large;
    var si=swap?1:0,li=1-si;
    return {va:va,vb:vb,d:d,si:si,li:li,gap:gap};
  }
  function state1(c,first){
    var va=c.va,vb=c.vb,glass=first===0?'A':'B',other=first===0?'B':'A';
    if(first===0) va+=c.d; else vb+=c.d;
    return {
      va:va,vb:vb,
      text:'Nach der Wasserzugabe wirkt Glas '+glass+' nun weniger salzig als Glas '+other+'.',
      trennend:first===c.si
    };
  }
  function grade(c,a){
    if(a.length!==2) return 0;
    var first=a[0],last=a[1];
    if((first!==0&&first!==1)||(last<0||last>3)) return 0;
    var s=state1(c,first);
    if(s.trennend) return (last===0||last===2)?2:0;
    return last===3?1:0;
  }
  function cases(seed){
    var c=cfg(seed);
    return {
      solution:[c.si,0],
      alternative:[c.si,2],
      partial:[c.li,3],
      wrong:[c.li,0]
    };
  }
  if(!x||typeof x!=='object'||!nat(x.seed)||!Array.isArray(x.actions)) return end('Ungueltige Eingabe.');
  if(x.op==='cases') return cases(x.seed);
  if(x.op!=='play') return end('Ungueltige Eingabe.');
  var c=cfg(x.seed),a=x.actions,i;
  for(i=0;i<a.length;i++) if(!nat(a[i])) return end('Ungueltige Eingabe.');
  if(a.length===0){
    return {
      prompt:'Verduenne genau eines der beiden Glaeser mit Wasser und entscheide erst danach, was die Probe zeigt.',
      material:'Glas A: '+c.va+' ml. Glas B: '+c.vb+' ml. Beide wirken anfangs gleich salzig. Deutung I: anfangs gleiche Konzentration. Deutung II: anfangs gleich viel Salz. Du gibst genau '+c.d+' ml Wasser zu einem Glas.',
      choices:['Glas A verduennen','Glas B verduennen'],
      score:0
    };
  }
  if(a[0]!==0&&a[0]!==1) return end('Ungueltige Eingabe.');
  var s=state1(c,a[0]);
  if(a.length===1){
    return {
      prompt:'Welche Folgerung passt zu dieser Gegenprobe am besten?',
      material:'Glas A: '+s.va+' ml. Glas B: '+s.vb+' ml. '+s.text,
      choices:[
        'Vorher hatten beide die gleiche Konzentration.',
        'Vorher war nur gleich viel Salz enthalten.',
        'Die Beobachtung spricht gegen gleich viel Salz.',
        'Diese Probe taugt nicht, um die beiden Deutungen zu trennen.'
      ],
      score:0
    };
  }
  if(a.length!==2||a[1]<0||a[1]>3) return end('Ungueltige Eingabe.');
  return {
    prompt:'Die Abgabe ist abgeschlossen.',
    material:'Glas A: '+s.va+' ml. Glas B: '+s.vb+' ml. '+s.text,
    choices:[],
    score:grade(c,a)
  };
}
