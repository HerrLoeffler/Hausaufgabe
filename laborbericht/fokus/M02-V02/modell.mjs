export function run(x){
  function end0(){return {prompt:'Auftrag beendet.',material:'Ungültige Folge.',choices:[],score:0};}
  function pick(seed){
    var fam=((seed>>>2)%5===0)?1:0;
    var wins=fam?['nord','ost','sued']:['links','mitte','rechts'];
    var names=['A','B','C'];
    var p=fam?[[1,1,0],[0,1,1],[1,0,1]]:[[1,1,0],[0,1,1],[1,0,1]];
    var amb=(seed>>>0)%3, cand=[], i;
    for(i=0;i<3;i++) if(p[i][amb]) cand.push(i);
    var actual=cand[Math.floor((seed>>>0)/3)%2];
    var sig=[p[actual][0],p[actual][1],p[actual][2]];
    return {wins:wins,names:names,p:p,amb:amb,cand:cand,actual:actual,sig:sig};
  }
  function src(i,d){return 'Quelle '+d.names[i];}
  function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}
  function vis(d,closed,mark){
    var a=[],i,t;
    for(i=0;i<3;i++){
      if(i===closed)t=d.wins[i]+' gesperrt';
      else t=d.wins[i]+' '+(d.sig[i]?'Signal':'kein Signal');
      if(i===mark)t='['+t+']';
      a.push(t);
    }
    return a.join(', ');
  }
  function start(d){
    return {
      prompt:'Pruefe die Behauptung mit einer Sperre.',
      material:'Muster: A→'+d.wins[0]+'+'+d.wins[1]+', B→'+d.wins[1]+'+'+d.wins[2]+', C→'+d.wins[0]+'+'+d.wins[2]+'. Start: '+cap(d.wins[d.amb])+' zeigt Signal. Schliesse erst genau ein Fenster.',
      choices:['Fenster '+d.wins[0]+' schliessen','Fenster '+d.wins[1]+' schliessen','Fenster '+d.wins[2]+' schliessen'],
      score:0
    };
  }
  function afterClose(d,closed){
    var open=[],i;
    for(i=0;i<3;i++) if(i!==closed) open.push(i);
    return {
      prompt:'Waehle eine Pruefluke.',
      material:'Nach der Sperre: '+vis(d,closed,-1)+'. Oeffne nun genau eine Pruefluke.',
      choices:['Pruefluke '+d.wins[open[0]]+' oeffnen','Pruefluke '+d.wins[open[1]]+' oeffnen'],
      score:0,
      open:open
    };
  }
  function afterInspect(d,closed,opened){
    return {
      prompt:'Waehle die Quelle.',
      material:'Beobachtung unter derselben Sperre: '+vis(d,closed,opened)+'. Welche Quelle erzeugt den Start-Hinweis?',
      choices:[src(0,d),src(1,d),src(2,d)],
      score:0
    };
  }
  function scoreEnd(d,closed,chosen){
    if(chosen!==d.actual) return 0;
    return closed===d.amb?2:1;
  }
  function cases(seed){
    var d=pick(seed), i, others=[], c, open, pos, wrong;
    for(i=0;i<3;i++) if(i!==d.amb) others.push(i);
    c=others[0];
    open=[]; for(i=0;i<3;i++) if(i!==c) open.push(i);
    pos=open[0]===d.amb?0:1;
    wrong=(d.actual===0)?1:0;
    if(wrong===d.actual) wrong=2;
    return {
      solution:[d.amb,0,d.actual],
      alternative:[d.amb,1,d.actual],
      partial:[c,pos,d.actual],
      wrong:[d.amb,0,wrong]
    };
  }
  if(!x||typeof x!=='object'||typeof x.seed!=='number'||x.seed<0||x.seed%1||!Array.isArray(x.actions)) return end0();
  if(x.op==='cases') return cases(x.seed);
  if(x.op!=='play') return end0();
  var d=pick(x.seed), a=x.actions, s0=start(d), s1, s2, closed, opened;
  if(a.length===0) return s0;
  if(typeof a[0]!=='number'||a[0]%1||a[0]<0||a[0]>=s0.choices.length) return end0();
  closed=a[0]; s1=afterClose(d,closed);
  if(a.length===1) return {prompt:s1.prompt,material:s1.material,choices:s1.choices,score:0};
  if(typeof a[1]!=='number'||a[1]%1||a[1]<0||a[1]>=s1.choices.length) return end0();
  opened=s1.open[a[1]]; s2=afterInspect(d,closed,opened);
  if(a.length===2) return {prompt:s2.prompt,material:s2.material,choices:s2.choices,score:0};
  if(typeof a[2]!=='number'||a[2]%1||a[2]<0||a[2]>=s2.choices.length) return end0();
  if(a.length>3) return end0();
  return {prompt:'Auftrag beendet.',material:'Deine Entscheidung wurde geprueft.',choices:[],score:scoreEnd(d,closed,a[2])};
}
