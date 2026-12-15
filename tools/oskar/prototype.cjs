'use strict';
// A new interaction is a declarative, isolated sequence. Model text never becomes executable.
function contract(G){
 const enumerated=values=>({type:'string',enum:[...values]});
 const part={type:'object',properties:{kind:enumerated(G.discovery.tracks),lens:enumerated(G.discovery.stages)},required:['kind','lens'],additionalProperties:false};
 return {type:'object',properties:{first:part,second:part,mode:enumerated(['Vorhersage festhalten','Vergleichen und überarbeiten'])},required:['first','second','mode'],additionalProperties:false}
}
function compile(G,tool){
 if(!tool||!contract(G).properties.mode.enum.includes(tool.mode))throw Error('Kein Bauplan');
 const steps=[tool.first,tool.second].map(part=>{
  if(!G.discovery.tracks.includes(part?.kind)||!G.discovery.stages.includes(part.lens))throw Error('Unbekannter Baustein');
  const p={...G.creative.seed(part.kind),lens:part.lens};
  G.discovery.inspect(p);return p
 });
 if(steps[0].kind===steps[1].kind||steps[0].lens===steps[1].lens)throw Error('Kein Transfer');
 // The preview has no answer keys, stored attempt or route into a real assessment.
 return {mode:tool.mode,parts:steps.map((p,i)=>G.creative.sample(p,31+i*30).student)}
}
module.exports={contract,compile};
