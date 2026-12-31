'use strict';
// Exercise original callable and job bodies with synthetic I/O, never a provider.
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const {createRequire}=require('node:module');
const req=createRequire(require.resolve('../functions/index.js'));
const source=fs.readFileSync(require.resolve('../functions/index.js'),'utf8');
const parts=[
  ['function cleanSourceTest(', 'function cleanInput('],
  ['function cleanInput(', '\n}',2],
  ['async function generateTestForUser(', '\nexports.generateTest ='],
  ['exports.regenerateQuestion =', '\nexports.analyzeMaterial ='],
].map(([start,end,extra=0])=>{
  const i=source.indexOf(start),j=source.indexOf(end,i+start.length);
  assert.ok(i>=0&&j>=0);return source.slice(i,j+extra);
});
const recipePlan=req('./lib/recipe-plan');
const recipeQuality=req('./lib/recipe-quality');
const signalRecipe=req('./lib/signal-recipe');
const store=req('./lib/ai-job').storedAiQuestion;
const {buildAssessmentContract,gradeQuestion}=require('../assessment-functions/lib/assessment-core');
const input={subject:'NT',grade:'6',topic:'Das gemeinsame Signal',count:1,points:1,
  allowedTypes:['visual','text'],allowedVisualFormats:['table'],imageQuestionCount:0,audioQuestionCount:0};

function fixture(){
  const calls=[];
  const db={collection:()=>({limit:()=>({get:async()=>({docs:[]})})}),doc:path=>({path}),
    runTransaction:async write=>write({get:async()=>({exists:false}),set:()=>{}})};
  const ctx=vm.createContext({
    require:req,...req('./lib/constants'),...req('./lib/validation'),...req('./lib/schemas'),
    ...req('./lib/prompts'),...req('./lib/quality'),...req('./lib/test-batches'),...req('./lib/repair-test'),
    recipePlan,recipeQuality,signalRecipe,createHash:require('node:crypto').createHash,
    HttpsError:class extends Error{},randomUUID:()=> 'synthetic',getFirestore:()=>db,
    exports:{},onCall:(_,handler)=>handler,callableOpts:{},requireAiUser:async()=>({uid:'synthetic'}),
    loadQualityMemory:async()=>({negativeQuestions:[],stats:{},recipeEvidence:{}}),
    preparePedagogicalPool:()=>({prompt:'',meta:{}}),sanitizeMaterials:()=>[],materialInputs:async()=>[],
    consumeQuota:async(_,action)=>calls.push(action),recordUsage:async()=>{},deleteUploadedMaterials:async()=>{},
    learningPrompt:()=>'',teacherQualityGuide:()=>'',variantPrompt:()=>'',reportAiError:e=>e,
    console:{info(){},warn(){}},reviewDraft:async()=>({data:{issues:[]},usage:{}}),
    structuredResponse:async request=>{
      calls.push(request.schemaName);
      if(request.schemaName==='testify_recipe_blind_solution_v1'){
        const [{task}]=JSON.parse(request.userPrompt);assert.ok(!task.solution);
        const middle=task.spec.circuit==='parallel'?'an':'aus';
        const answerJson=JSON.stringify({r0:'aus',r1:middle,r2:middle,r3:'an'});
        return {data:{answers:[{index:0,solvable:true,detail:'',answerJson}]},usage:{}};
      }
      const raw={type:'text',text:'Fiktiver Platzhalter',points:1};
      const data=request.schemaName==='testify_test_v2'?{title:'Schalter',subject:'NT',grade:'6',questions:[raw]}:raw;
      return {data,usage:{}};
    }
  });
  vm.runInContext(parts.join('\n'),ctx);
  return {ctx,calls};
}
test('Real Remy job, stored question, single-question Emmi operation and published assessment share a native table',async()=>{
  const {ctx,calls}=fixture();
  const generated=await ctx.generateTestForUser('synthetic',input);
  const q=await store(generated.test.questions[0],0,{model:'fixture',promptVersion:'test'});
  assert.equal(q.type,'visual');assert.equal(JSON.parse(q.visualTask).spec.circuit,'parallel');
  const response=await ctx.exports.regenerateQuestion({data:{question:q,instruction:'Reihenschaltung',testContext:{subject:'NT',grade:'6'}}});
  assert.equal(JSON.parse(response.question.visualTask).spec.circuit,'series');
  const {gradingKey,paper}=buildAssessmentContract([response.question],'fixture'.repeat(6));
  assert.equal(JSON.parse(paper[0].visualTask).solution,undefined);
  assert.equal(gradeQuestion(gradingKey[0],{r0:'aus',r1:'aus',r2:'aus',r3:'an'}).autoPoints,1);
  assert.ok(calls.includes('test')&&calls.includes('question'));
  assert.equal(calls.filter(s=>s==='testify_recipe_blind_solution_v1').length,2);
});
