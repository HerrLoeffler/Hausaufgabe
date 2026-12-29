export function run(x){
  function bad(){return {prompt:'Eingabe ungültig.',material:'Die Folge passt nicht zu einer gültigen Bearbeitung.',choices:[],score:0};}
  if(!x||typeof x!=='object') return bad();
  var op=x.op,seed=(x.seed>>>0),actions=x.actions;
  if(!Array.isArray(actions)) return bad();
  var carrier=seed%2; //0 Rot, 1 Grün
  var forms=['rund','lang','klein','sternförmig','randnah'];
  var looks=['gelblich','bräunlich','oliv','graugrün','orange'];
  var places=['oben links','mittig','unten rechts','am Rand','nahe der Mitte'];
  var veils=['ein zweiter Farbschleier liegt darüber','die Umgebung ist mitgefärbt','eine Mischfärbung überlagert die Stelle','eine Nebenfärbung stört den Blick','um den Fleck liegt ein Farbsaum'];
  var f=forms[seed%forms.length],l=looks[(seed>>1)%looks.length],p=places[(seed>>2)%places.length],v=veils[(seed>>3)%veils.length];
  var startMat='Mischbild: Ein '+f+'er Fleck '+p+' wirkt '+l+'; '+v+'.';
  function obs(filter){
    if(filter===2) return 2;
    if(carrier===0) return filter===0?0:1; // 0 zeigt Rot, 1 widerlegt Grün
    return filter===1?1:0; // 1 zeigt Grün, 0 widerlegt Rot
  }
  function matAfter(filter){
    var o=obs(filter);
    if(o===2) return 'Mit Blaufilter werden Fleck und Umgebung fast gleich dunkel. Die Stelle bleibt so nicht trennbar.';
    if(carrier===0){
      return filter===0
        ? 'Mit Rotfilter bleibt die Fleckstelle klar sichtbar, die störende Schicht fällt weitgehend weg.'
        : 'Mit Grünfilter wird die Fleckstelle unauffällig, sichtbar bleibt vor allem die überlagernde Schicht.';
    }
    return filter===1
      ? 'Mit Grünfilter bleibt die Fleckstelle klar sichtbar, die störende Schicht fällt weitgehend weg.'
      : 'Mit Rotfilter wird die Fleckstelle unauffällig, sichtbar bleibt vor allem die überlagernde Schicht.';
  }
  function score(filter,claim){
    var o=obs(filter);
    if(claim===2) return 1;
    if(o===0&&claim===0) return 2;
    if(o===1&&claim===1) return 2;
    return 0;
  }
  if(op==='cases'){
    if(actions.length!==0) return bad();
    var sol=carrier===0?[0,0]:[1,1];
    var alt=carrier===0?[1,0]:[0,1];
    var partial=[2,2];
    var wrong=carrier===0?[2,1]:[2,0];
    return {solution:sol,alternative:alt,partial:partial,wrong:wrong};
  }
  if(op!=='play') return bad();
  for(var i=0;i<actions.length;i++) if(typeof actions[i]!=='number'||actions[i]!==Math.floor(actions[i])) return bad();
  var prompt='Lege genau einen Farbfilter auf das Mischbild und entscheide danach, welche Markierung den Fleck wirklich trägt.';
  if(actions.length===0) return {prompt:prompt,material:startMat,choices:['Rotfilter auflegen','Grünfilter auflegen','Blaufilter auflegen'],score:0};
  var a0=actions[0];
  if(a0<0||a0>2) return bad();
  if(actions.length===1) return {prompt:prompt,material:matAfter(a0),choices:['Rot trägt den Fleck','Grün trägt den Fleck','mit diesem Filter nicht entscheidbar'],score:0};
  var a1=actions[1];
  if(a1<0||a1>2) return bad();
  if(actions.length>2) return bad();
  return {prompt:prompt,material:matAfter(a0),choices:[],score:score(a0,a1)};
}
