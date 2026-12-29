export function run(x){
  function end0(){return {prompt:'Eingabe ungueltig.',material:'Der Ablauf ist beendet.',choices:[],score:0};}
  function nat(n){return typeof n==='number'&&n>=0&&n===Math.floor(n);}
  function cfg(seed){
    var base=70+10*(seed%7);
    var gap=20+10*(Math.floor(seed/7)%6);
    var small=base,large=base+gap,swap=(Math.floor(seed/43)%2);
    var va=swap?large:small,vb=swap?small:large;
    var si=va<vb?0:1,li=1-si;
    var d=Math.abs(va-vb);
    var probe=['Leitprobe','Geschmacksprobe','Vergleichsprobe'][seed%3];
    return {va:va,vb:vb,si:si,li:li,d:d,probe:probe,actual:0};
  }
  function rel(va,vb,mA,mB){
    var a=mA/vA(va),b=mB/vA(vb),e=1e-9;
    if(Math.abs(a-b)<e) return 0;
    return a>b?1:-1;
  }
  function vA(v){return v;}
  function predict(c,first,h){
    var va=c.va,vb=c.vb;
    if(first===0) va+=c.d; else vb+=c.d;
    var mA=h===0?c.va:1,mB=h===0?c.vb:1;
    return rel(va,vb,mA,mB);
  }
  function obsText(sign){
    return sign>0?'A wirkt staerker als B.':sign<0?'A wirkt schwaecher als B.':'Beide wirken gleich stark.';
  }
  function score(c,a){
    if(a.length!==2) return 0;
    var first=a[0],last=a[1];
    if((first!==0&&first!==1)||last<0||last>4) return 0;
    var p1=predict(c,first,0),p2=predict(c,first,1),tr=p1!==p2;
    if(tr&&(last===0||last===2)) return 2;
    if(!tr&&last===3) return 1;
    return 0;
  }
  function cases(seed){
    var c=cfg(seed),s=c.si,l=c.li;
    return {solution:[s,0],alternative:[s,2],partial:[l,3],wrong:[l,0]};
  }
  if(!x||typeof x!=='object'||!nat(x.seed)||!Array.isArray(x.actions)) return end0();
  if(x.op==='cases') return cases(x.seed);
  if(x.op!=='play') return end0();
  var c=cfg(x.seed),a=x.actions,i;
  for(i=0;i<a.length;i++) if(!nat(a[i])) return end0();
  if(a.length===0){
    return {
      prompt:'Waehle ein Glas fuer die Wasserzugabe.',
      material:'Glas A: '+c.va+' ml. Glas B: '+c.vb+' ml. Zwei Deutungen sind offen: I gleiche Anfangskonzentration, II nur gleich viel Salz. Du gibst genau '+c.d+' ml Wasser in ein Glas und vergleichst dann erneut per '+c.probe+'.',
      choices:['Glas A verduennen','Glas B verduennen'],
      score:0
    };
  }
  if(a[0]!==0&&a[0]!==1) return end0();
  var first=a[0],va=c.va+(first===0?c.d:0),vb=c.vb+(first===1?c.d:0);
  var pI=predict(c,first,0),pII=predict(c,first,1),obs=predict(c,first,c.actual);
  var glas=first===0?'A':'B';
  if(a.length===1){
    return {
      prompt:'Ziehe die beste Folgerung aus dieser Gegenprobe.',
      material:'Du hast Glas '+glas+' verduennt. Jetzt: A '+va+' ml, B '+vb+' ml. Wenn I gilt: '+obsText(pI)+' Wenn II gilt: '+obsText(pII)+' Die '+c.probe+' zeigt: '+obsText(obs),
      choices:[
        'Das spricht fuer gleiche Anfangskonzentration.',
        'Das spricht fuer nur gleich viel Salz.',
        'Die Probe spricht gegen nur gleich viel Salz.',
        'Mit dieser Probe kann man die Deutungen nicht trennen.',
        'Beide Deutungen bleiben gleich gut moeglich.'
      ],
      score:0
    };
  }
  if(a[1]<0||a[1]>4||a.length>2) return end0();
  return {
    prompt:'Die Abgabe ist abgeschlossen.',
    material:'A '+va+' ml, B '+vb+' ml. Wenn I: '+obsText(pI)+' Wenn II: '+obsText(pII)+' Beobachtung: '+obsText(obs),
    choices:[],
    score:score(c,a)
  };
}
