export function run(x){
  function bad(){return {prompt:'Auftrag beendet.',material:'Ungültige Folge.',choices:[],score:0};}
  function pick(seed){
    var names=['A','B','C'], wins=['links','mitte','rechts'];
    var p=[[1,1,0],[0,1,1],[1,0,1]];
    var amb=(seed>>>0)%3, cand=[], i, j;
    for(i=0;i<3;i++) if(p[i][amb]) cand.push(i);
    var actual=cand[Math.floor((seed>>>0)/3)%2];
    var sig=[]; for(j=0;j<3;j++) sig[j]=p[actual][j];
    return {names:names,wins:wins,p:p,amb:amb,cand:cand,actual:actual,sig:sig};
  }
  function sourceLabel(i,d){return 'Quelle '+d.names[i];}
  function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}
  function start(d){
    var m='Muster: A→links+mitte, B→mitte+rechts, C→links+rechts. Start: '+cap(d.wins[d.amb])+' zeigt Signal. Schließe erst genau ein Fenster.';
    return {prompt:'Prüfe die Behauptung mit einer Sperre.',material:m,choices:['Fenster links schließen','Fenster mitte schließen','Fenster rechts schließen'],score:0};
  }
  function afterClose(d,closed){
    var open=[],i; for(i=0;i<3;i++) if(i!==closed) open.push(i);
    var m='Geschlossen: '+d.wins[closed]+'. Öffne nun genau eine Prüfluke.';
    return {prompt:'Wähle eine Prüfluke.',material:m,choices:['Prüfluke '+d.wins[open[0]]+' öffnen','Prüfluke '+d.wins[open[1]]+' öffnen'],score:0,open:open};
  }
  function afterInspect(d,closed,opened){
    var val=d.sig[opened]?'Signal':'kein Signal';
    var m='Geschlossen: '+d.wins[closed]+'. Prüfblick '+d.wins[opened]+': '+val+'. Welche Quelle erzeugt den Start-Hinweis?';
    return {prompt:'Wähle die Quelle.',material:m,choices:[sourceLabel(0,d),sourceLabel(1,d),sourceLabel(2,d)],score:0};
  }
  function scoreEnd(d,closed,opened,chosen){
    if(chosen!==d.actual) return 0;
    return closed===d.amb?2:1;
  }
  function cases(seed){
    var d=pick(seed), i, others=[];
    for(i=0;i<3;i++) if(i!==d.amb) others.push(i);
    var solution=[d.amb,0,d.actual];
    var alternative=[d.amb,1,d.actual];
    var c=others[0], open=[]; for(i=0;i<3;i++) if(i!==c) open.push(i);
    var posAmb=open[0]===d.amb?0:1;
    var partial=[c,posAmb,d.actual];
    var wrongSource=(d.actual===d.cand[0]?d.cand[1]:d.cand[0]);
    var wrong=[c,posAmb,wrongSource];
    return {solution:solution,alternative:alternative,partial:partial,wrong:wrong};
  }
  if(!x||typeof x!=='object'||!Array.isArray(x.actions)||typeof x.seed!=='number'||x.seed<0||x.seed%1) return bad();
  if(x.op==='cases') return cases(x.seed);
  if(x.op!=='play') return bad();
  var d=pick(x.seed), st=start(d), a=x.actions, k, closed, s1, opened, s2;
  if(a.length===0) return st;
  if(typeof a[0]!=='number'||a[0]%1||a[0]<0||a[0]>=st.choices.length) return bad();
  closed=a[0]; s1=afterClose(d,closed);
  if(a.length===1) return {prompt:s1.prompt,material:s1.material,choices:s1.choices,score:0};
  if(typeof a[1]!=='number'||a[1]%1||a[1]<0||a[1]>=s1.choices.length) return bad();
  opened=s1.open[a[1]]; s2=afterInspect(d,closed,opened);
  if(a.length===2) return {prompt:s2.prompt,material:s2.material,choices:s2.choices,score:0};
  if(typeof a[2]!=='number'||a[2]%1||a[2]<0||a[2]>=s2.choices.length) return bad();
  if(a.length>3) return bad();
  return {prompt:'Auftrag beendet.',material:'Deine Entscheidung wurde geprüft.',choices:[],score:scoreEnd(d,closed,opened,a[2])};
}
