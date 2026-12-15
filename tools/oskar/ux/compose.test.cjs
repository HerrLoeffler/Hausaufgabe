'use strict';
const test=require('node:test');
const {adapt}=require('./compose.cjs');
const input=`export function installLabEntry({document,getScope}){
 const key=scope=>scope;
 async function open(){const actor=key(getScope());navigate('/remy-labor/');}
 const oskar=installOskar({document,getScope});
}
const oskarProject = 'gradecrew-staging-2026';
const oskarBinding = '${'1'.repeat(64)}';
const oskarScope = '${'2'.repeat(64)}';
function installOskar({document:doc,getScope}){
 function create(){
    async function load(ev) { return [{op:'roundCheck'},{op:'roundVote'},{op:'roundMorning'},{op:'roundStart'}]; }
    // The existing server-rendered editor
    function openStudio() {}
 }
}`;
function check(v){if(!v)throw Error('Montageabweichung')}
test('Scoped fragments compose and parse with unchanged bindings and isolated studio tail',()=>{
 const js=adapt(input);
 Function(js.replace('export function','function'));
 for(const marker of ['function focusOskar','function playTransfer','function renderLearning','const oskarBinding','function openStudio','openArchive:()=>open(null,true)'])
   check(js.split(marker).length===2);
 check(js.includes("const oskarBinding = '"+'1'.repeat(64)+"';"));
 check(js.endsWith(input.slice(input.indexOf('    // The existing'))));
});
test('Reject incompatible targets, old rounds and repeated application',()=>{
 for(const bad of [input.replace('gradecrew-staging-2026','other'),input.replace('roundMorning','stale'),input.replace('roundVote','none'),
     input.replace("navigate('/remy-labor/');",'go();'),input.replace('const oskarScope','const test'),input+input,adapt(input)]){
   let failed=false;try{adapt(bad)}catch{failed=true}
   check(failed);
 }
});
