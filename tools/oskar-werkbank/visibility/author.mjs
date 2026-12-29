// Private draft only, never the active assignment. Deterministic local controls,
// no natural-language service. The host must keep the private recipe on the server.
import {trial,recipeFor} from './core.mjs';

export function draft(initial) {
  let recipe=structuredClone(initial);
  const stack=[];
  const preview=()=>trial(recipe).view().task;
  preview();
  function replace(next){
    const checked=trial(next).view().task;
    stack.push(recipe);
    recipe=structuredClone(next);
    return checked;
  }
  return {
    preview,
    snapshot:()=>structuredClone(recipe),
    edit(patch){
      if(!patch || Object.getPrototypeOf(patch)!==Object.prototype ||
        !Object.keys(patch).length || Object.keys(patch).some(k=>!['width','lamps','sensor'].includes(k)))
        throw new RangeError('Ändere die Lampenhöhen, die Sensorhöhe oder die Blendenbreite.');
      return replace({...recipe,...patch});
    },
    command(text){
      switch(text){
        case 'Rückgängig':
          if(!stack.length) throw new RangeError('Noch keine Änderung.');
          recipe=stack.pop();
          return preview();
        case 'Andere Zahlen': {
          const candidates=Array.from({length:20},(_,i)=>recipeFor(i,recipe.source));
          const current=candidates.findIndex(r=>r.width===recipe.width &&
            r.sensor===recipe.sensor && r.lamps.every((y,i)=>y===recipe.lamps[i]));
          return replace(candidates[(current+1)%candidates.length]);
        }
        case 'Mach es einfacher': {
          // Fewer selectable heights; not a claim about actual learning difficulty.
          const current=preview();
          if(current.max-current.min<=4)
            throw new RangeError('Die Blende hat schon wenige Positionen. Möchtest du eine unbenotete Übung?');
          return replace(recipeFor(0,recipe.source));
        }
        case 'Bild entfernen':
        case 'Tausche das Bild aus':
        case 'Mach daraus etwas mit Katzen':
          throw new RangeError('Die Zeichnung zeigt die Messgeometrie. Sollen nur die Bezeichnungen geändert werden?');
        default: throw new RangeError('Welche Höhe oder Breite soll ich ändern?');
      }
    }
  };
}
