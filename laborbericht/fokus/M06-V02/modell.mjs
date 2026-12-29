export function run(x){
  function done(prompt,material,choices,score){return {prompt:prompt,material:material,choices:choices,score:score};}
  function bad(){return done('Eingabe ungültig.','Die Folge passt nicht zu einer gültigen Bearbeitung.',[],0);}
  if(!x||typeof x!=='object') return bad();
  var op=x.op, seed=(x.seed>>>0), actions=x.actions;
  if(!Array.isArray(actions)) return bad();
  for(var i=0;i<actions.length;i++) if(typeof actions[i]!=='number'||actions[i]!==Math.floor(actions[i])) return bad();

  var carrier=seed%2; //0 Rot, 1 Grün
  var forms=['runder','langer','kleiner','sternförmiger','ovaler'];
  var looks=['gelblich','bräunlich','oliv','graugrün','orange','blass'];
  var places=['oben links','mittig','unten rechts','am Rand','nahe der Mitte'];
  var veils=['eine Mischfärbung liegt darüber','die Umgebung ist mitgefärbt','ein zweiter Farbschleier stört','ein Farbsaum überlagert die Stelle','eine Nebenfärbung verdeckt den Blick'];
  var bg=['hell','körnig','ruhig','unruhig','fein'];
  var f=forms[seed%forms.length];
  var l=looks[((seed/2)|0)%looks.length];
  var p=places[((seed/5)|0)%places.length];
  var v=veils[((seed/11)|0)%veils.length];
  var b=bg[((seed/17)|0)%bg.length];
  var prompt='Lege genau einen Farbfilter auf das Mischbild und folgere dann, welche Markierung den Fleck wirklich trägt.';
  var start='Mischbild: Ein '+f+' Fleck '+p+' wirkt '+l+'; der Hintergrund ist '+b+', und '+v+'.';

  function obs(filter){
    if(filter===2) return 2;          // nicht trennbar
    return filter===carrier?0:1;      // 0 direkter Nachweis, 1 Konkurrenz sichtbar/Träger ausgeblendet
  }
  function matAfter(filter){
    var o=obs(filter);
    if(o===2) return 'Mit Blaufilter werden Fleck und Umgebung fast gleich dunkel. Die Stelle bleibt so nicht trennbar.';
    if(carrier===0){
      return filter===0
        ? 'Mit Rotfilter bleibt die Fleckstelle klar sichtbar; die störende Schicht tritt stark zurück.'
        : 'Mit Grünfilter bleibt vor allem die überlagernde Schicht sichtbar; die Fleckstelle selbst verschwindet im Hintergrund.';
    }
    return filter===1
      ? 'Mit Grünfilter bleibt die Fleckstelle klar sichtbar; die störende Schicht tritt stark zurück.'
      : 'Mit Rotfilter bleibt vor allem die überlagernde Schicht sichtbar; die Fleckstelle selbst verschwindet im Hintergrund.';
  }
  function score(filter,claim){
    var o=obs(filter);
    if(o===2) return claim===2?1:0;
    if(o===0) return claim===carrier?2:0;
    return claim===carrier?2:(claim===2?1:0);
  }
  function cases(){
    var solution=carrier===0?[0,0]:[1,1];
    var alternative=carrier===0?[1,0]:[0,1];
    var partial=carrier===0?[2,2]:[2,2];
    var wrong=carrier===0?[2,1]:[2,0];
    return {solution:solution,alternative:alternative,partial:partial,wrong:wrong};
  }

  if(op==='cases'){
    if(actions.length!==0) return bad();
    return cases();
  }
  if(op!=='play') return bad();

  if(actions.length===0) return done(prompt,start,['Rotfilter auflegen','Grünfilter auflegen','Blaufilter auflegen'],0);
  var a0=actions[0];
  if(a0<0||a0>2) return bad();
  if(actions.length===1) return done(prompt,matAfter(a0),['Rot trägt den Fleck','Grün trägt den Fleck','mit diesem Filter nicht entscheidbar'],0);
  var a1=actions[1];
  if(a1<0||a1>2) return bad();
  if(actions.length>2) return bad();
  return done(prompt,matAfter(a0),[],score(a0,a1));
}
