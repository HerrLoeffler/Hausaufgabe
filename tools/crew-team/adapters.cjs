'use strict';
const {configured,perform,admitLab}=require('./runtime.cjs');
const {digest}=require('../../ai-gateway/lib/routing-policy.js');
const {stage}=require('./roles.cjs');
function remy(input,offset,recipe,hasMaterials,project=process.env.GCLOUD_PROJECT){
  return {role:'remy',op:'draft',project,count:input.count,offset,recipe:!!(recipe||input.freeDreisatzRelation),
    goals:input.learningGoals?.length||0,variant:input.generationMode==='variant',
    difficult:input.difficulty==='anspruchsvoll',
    hasMedia:!!hasMaterials||input.audioMode!=='none'||input.imageMode!=='none'||!!input.audioAnswerQuestionCount||!!input.solutionAudioQuestionCount};
}
function emmi(clean,project=process.env.GCLOUD_PROJECT){
  return {role:'emmi',op:'revise',project,whole:true,count:clean.test.questions.length,
    editable:clean.test.questions.filter(q=>!q.locked).length,hasMedia:clean.test.questions.some(q=>q.fixedImage)};
}
function draft({ctx,uid,getClient,getDb,env=process.env},previous){
  return async function generate(create,req){
    const plan=ctx?configured({ctx,uid,req},env):null;
    if(!plan)return previous(create,req);
    const out=await perform(plan,{db:getDb(),client:getClient()});
    // A team failure must never enter the legacy SDK's automatic retries or repairs.
    if(!Array.isArray(out.data.questions)||out.data.questions.length!==ctx.count)throw Error('CREW_QUESTION_COUNT');
    return out;
  };
}
function labPlan(op,uid,req,env=process.env){
  const plan=configured({ctx:{role:'oskar',op,project:env.GCLOUD_PROJECT},uid,req},env);
  const armed=env.GCLOUD_PROJECT===stage&&env.GC_CREW_TEAM==='synthetic-only'&&
    env.GC_CREW_ACTOR_HASH===digest(uid)&&env.GC_CREW_ROLES?.split(',').includes('oskar');
  if(!plan&&armed&&['generateTen','investigate'].includes(op))throw Error('CREW_SCOPE');
  return plan;
}
async function labResult(plan,{db,client,secret,OpenAI}){
  let known=null;
  try{
    const out=await perform(plan,{db,client:client||new OpenAI({apiKey:secret.value(),maxRetries:0}),
      onSettled:r=>{known=r}});
    return {id:out.id,model:out.model,status:'completed',output_text:JSON.stringify(out.data),usage:out.usage,
      service_tier:'default',costMicros:out.costMicros,team:out.team};
  }catch{
    // Do not lose a real charge just because the provider returned unusable JSON.
    if(!known?.tokens||known.actualMicros===null||known.actualMicros>plan.amount)return null;
    return {model:plan.spec.body.model,status:'failed',usage:known.tokens,service_tier:'default',
      costMicros:known.actualMicros,team:known.team};
  }
}
module.exports={remy,emmi,draft,labPlan,admitLab,labResult};
