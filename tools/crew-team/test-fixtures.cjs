'use strict';
// Supply dependencies now used by the newer entrypoints to the old isolated test VMs.
// Only test copies are created. No changes to handler code or the existing assertions.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function prepare(build){
 const dir=path.join(build,'remy/test');
 for(const name of ['automatic-recipe-flow','feedback-learning-flow']){
   const source=fs.readFileSync(path.join(dir,name+'.test.js'),'utf8');
   if(!source.includes('vm.createContext({'))throw Error('Unrecognized test harness');
   const injected="vm.createContext({teachingIntent:require('../lib/teaching-intent'),freeDreisatzRequested:require('../lib/free-dreisatz-candidate.cjs').requested,";
   fs.writeFileSync(path.join(dir,'linked-'+name+'.test.js'),source.replaceAll('vm.createContext({',injected));
 }
 const input=fs.readFileSync(path.join(root,'assessment-pilot/integration.test.mjs'),'utf8');
 const anchor="const {quizForGeneratedTest,storedAiQuestion,imageCount,audioCount}=require('./lib/ai-job');";
 if(input.split(anchor).length!==2)throw Error('Unrecognized job harness');
 const extra="const {candidate:freeDreisatzCandidate}=require('./lib/free-dreisatz-candidate.cjs');const {questionSnapshot,requestSnapshot}=require('./lib/diagnostics');";
 fs.writeFileSync(path.join(build,'linked-integration.test.mjs'),input.replace(anchor,extra+anchor));
}
if(require.main===module)prepare(path.resolve(process.argv[2]));
module.exports={prepare};
