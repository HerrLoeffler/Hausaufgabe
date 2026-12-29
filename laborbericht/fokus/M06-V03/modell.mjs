export function run(x){
  function bad(){return {prompt:'Eingabe ungültig.',material:'Die Folge passt nicht zu einer gültigen Bearbeitung.',choices:[],score:0};}
  if(!x||typeof x!=='object') return bad();
  var op=x.op,seed=(x.seed>>>0),actions=x.actions;
  if(!Array.isArray(actions)) return bad();
  for(var i=0;i<actions.length;i++) if(typeof actions[i]!=='number'||actions[i]!==Math.floor(actions[i])) return bad();
  var carrier=seed%2;
  var forms=['runder','langer','kleiner','sternförmiger','ovaler'];
  var looks=['gelblich','bräunlich','oliv','graugrün','orange'];
  var places=['oben links','mittig','unten rechts','am Rand','nahe der Mitte'];
  var veils=['ein zweiter Farbschleier liegt darüber','die Umgebung ist mitgefärbt','eine Mischfärbung überlagert die Stelle','eine Nebenfärbung stört den Blick','um den Fleck liegt ein Farbsaum'];
  var f=forms[seed%forms.length],l=looks[(seed>>1)%looks.length],p=places[(seed>>2)%places.length],v=veils[(seed>>3)%veils.length];
  var startMat='Mischbild: Ein '+f+' Fleck '+p+' wirkt '+l+'; '+v+'.';
  var prompt='Lege genau einen Farbfilter auf und entscheide danach, welche Markierung den Fleck wirklich trägt.';
  var firstChoices=['Rotfilter auflegen','Grünfilter auflegen','Blaufilter auflegen'];
  var secondChoices=['Rot trägt den Fleck','Grün trägt den Fleck','mit diesem Filter nicht entscheidbar','die andere Farbe ist nur Störung'];
  function obs(filter){
    if(filter===2) return 2;
    return filter===carrier?0:1;
  }
  function matAfter(filter){
    var o=obs(filter);
    if(o===2) return 'Mit Blaufilter werden Fleck und Umgebung fast gleich dunkel. Die Stelle bleibt nicht trennbar.';
    if(o===0){
      return carrier===0
        ? 'Mit Rotfilter bleibt die Fleckstelle klar sichtbar, der grüne Schleier wird schwach.'
        : 'Mit Grünfilter bleibt die Fleckstelle klar sichtbar, der rote Schleier wird schwach.';
    }
    return carrier===0
      ? 'Mit Grünfilter wird die Fleckstelle unauffällig; sichtbar bleibt vor allem die überlagernde Schicht.'
      : 'Mit Rotfilter wird die Fleckstelle unauffällig; sichtbar bleibt vor allem die überlagernde Schicht.';
  }
  function score(filter,claim){
    var o=obs(filter);
    if(o===0){
      if(claim===carrier) return 2;
      if(claim===3) return 2;
      return 0;
    }
    if(claim===2) return 1;
    return 0;
  }
  function cases(){
    var t=carrier;
    var nt=carrier?0:1;
    return {
      solution:[t,t],
      alternative:[t,3],
      partial:[nt,2],
      wrong:[nt,t]
    };
  }
  if(op==='cases'){
    if(actions.length!==0) return bad();
    return cases();
  }
  if(op!=='play') return bad();
  if(actions.length===0) return {prompt:prompt,material:startMat,choices:firstChoices,score:0};
  var a0=actions[0];
  if(a0<0||a0>=firstChoices.length) return bad();
  if(actions.length===1) return {prompt:prompt,material:matAfter(a0),choices:secondChoices,score:0};
  var a1=actions[1];
  if(a1<0||a1>=secondChoices.length) return bad();
  if(actions.length>2) return bad();
  return {prompt:prompt,material:matAfter(a0),choices:[],score:score(a0,a1)};
}
