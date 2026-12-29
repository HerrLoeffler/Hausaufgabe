export function run(x){
  function end0(t){return {prompt:'Auftrag beendet.',material:t,choices:[],score:0};}
  function bad(){return end0('Ungültige Folge.');}
  function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}
  function src(i){return 'Quelle '+String.fromCharCode(65+i);}
  function data(seed){
    var w=['links','mitte','rechts'];
    var p=[[1,1,0],[0,1,1],[1,0,1]];
    var g=seed%3,i,c=[];
    for(i=0;i<3;i++) if(p[i][g]) c.push(i);
    var a=c[Math.floor(seed/3)%2];
    var other=[]; for(i=0;i<3;i++) if(i!==g) other.push(i);
    var t1=other[Math.floor(seed/6)%2];
    var alt=(g+2)%3, t2=g;
    return {w:w,p:p,g:g,a:a,c:c,t1:t1,alt:alt,t2:t2};
  }
  function start(d){
    var m='Muster: A→links+mitte, B→mitte+rechts, C→links+rechts. Start: '+cap(d.w[d.g])+' zeigt Signal. Schließe erst genau ein Fenster.';
    return {prompt:'Prüfe die Behauptung mit einer Sperre.',material:m,choices:['Fenster links schließen','Fenster mitte schließen','Fenster rechts schließen'],score:0};
  }
  function infoClose(d,cl){
    var open=[],i; for(i=0;i<3;i++) if(i!==cl) open.push(i);
    var fresh=(cl===d.g?d.t1:(cl===d.alt?d.t2:open[0]===d.g?open[1]:open[0]));
    var weak=open[0]===fresh?open[1]:open[0];
    var m='Geschlossen: '+d.w[cl]+'. Jetzt siehst du nur Teilbefund: '+d.w[weak]+' zeigt eine schwache Spur, '+d.w[fresh]+' ist noch ungeprüft.';
    return {prompt:'Wähle eine Prüfluke.',material:m,choices:['Prüfluke '+d.w[open[0]]+' öffnen','Prüfluke '+d.w[open[1]]+' öffnen'],score:0,open:open,fresh:fresh};
  }
  function infoInspect(d,cl,op,fresh){
    var val=d.p[d.a][op]?'Signal':'kein Signal';
    var m='Geschlossen: '+d.w[cl]+'. Neue Beobachtung an '+d.w[op]+': '+val+'. Die andere offene Luke bleibt '+(fresh===op?'schwach sichtbar':'ungeprüft')+'. Welche Quelle erklärt den Start-Hinweis?';
    return {prompt:'Wähle die Quelle.',material:m,choices:[src(0),src(1),src(2)],score:0};
  }
  function score(d,cl,op,ch){
    if(ch!==d.a) return 0;
    if((cl===d.g&&op===d.t1)||(cl===d.alt&&op===d.t2)) return 2;
    return 1;
  }
  function cases(seed){
    var d=data(seed),i,o1=[],o2=[],badc=(d.g+1)%3;
    for(i=0;i<3;i++){if(i!==d.g)o1.push(i); if(i!==d.alt)o2.push(i);}
    var s=[d.g,o1[0]===d.t1?0:1,d.a];
    var a=[d.alt,o2[0]===d.t2?0:1,d.a];
    var ob=[]; for(i=0;i<3;i++) if(i!==badc) ob.push(i);
    var po=ob[0]===d.g?0:1;
    var w=(d.a+1)%3;
    return {solution:s,alternative:a,partial:[badc,po,d.a],wrong:[badc,po,w]};
  }
  if(!x||typeof x!=='object'||typeof x.seed!=='number'||x.seed<0||x.seed%1||!Array.isArray(x.actions)) return bad();
  if(x.op==='cases') return cases(x.seed);
  if(x.op!=='play') return bad();
  var d=data(x.seed),a=x.actions,s0=start(d),c1,s1,op,s2;
  if(a.length===0) return s0;
  if(typeof a[0]!=='number'||a[0]%1||a[0]<0||a[0]>=3) return bad();
  c1=a[0]; s1=infoClose(d,c1);
  if(a.length===1) return {prompt:s1.prompt,material:s1.material,choices:s1.choices,score:0};
  if(typeof a[1]!=='number'||a[1]%1||a[1]<0||a[1]>=s1.choices.length) return bad();
  op=s1.open[a[1]]; s2=infoInspect(d,c1,op,s1.fresh);
  if(a.length===2) return {prompt:s2.prompt,material:s2.material,choices:s2.choices,score:0};
  if(typeof a[2]!=='number'||a[2]%1||a[2]<0||a[2]>=3) return bad();
  if(a.length>3) return bad();
  return {prompt:'Auftrag beendet.',material:'Deine Entscheidung wurde geprüft.',choices:[],score:score(d,c1,op,a[2])};
}
