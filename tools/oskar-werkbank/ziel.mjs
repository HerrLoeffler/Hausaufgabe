// Private Gegenprobe und Beleggrenzen. Die beiden Löser sehen nur Auftrag und Material.
import {monitor} from './aufsicht.mjs';
import {solve as language} from './blind-probe.mjs';
import {solve as space} from './blind-raum.mjs';
const methods={
  plural:language,temperatur:language,gegenbeispiel:language,wertkarten:language,schaltplan:language,
  weg:space,schnitt:space,bezug:space,uhr:space,reise:space
};
function solve({id,data,prompt}) {
  if(!Object.hasOwn(methods,id))throw Error('Kein Gegenprüfer vorhanden');
  const material=structuredClone(data);
  delete material.exampleId;
  delete material.sceneId;
  return methods[id]({id,data:material,prompt});
}
export function review(models,previous=[]) {
  return monitor(models,previous,solve);
}
