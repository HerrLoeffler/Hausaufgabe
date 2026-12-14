"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {getOpenAI} = require("../lib/openai-client");
const {captureCrewMetricToPosthog} = require("../lib/posthog-telemetry");
const {writeCrewMetric} = require("../lib/crew-telemetry");
const stage = {GCLOUD_PROJECT:"gradecrew-staging-2026", GRADECREW_DATA_MODE:"synthetic-lab"};

test("school default blocks even a preconfigured analytics destination", async () => {
  let sent = 0;
  const r = await captureCrewMetricToPosthog({uid:"fixture",day:"2026-12-14",eventId:"test",metric:{event:"local_response"}}, {
    env:{GCLOUD_PROJECT:stage.GCLOUD_PROJECT, POSTHOG_PROJECT_TOKEN:"fixture"},
    fetchImpl:async()=>{sent++;return {ok:true,status:200};}
  });
  assert.equal(sent,0);
  assert.equal(r.sent,false);
});
test("no analytics record or quota call in school mode", async () => {
  delete process.env.GRADECREW_DATA_MODE;
  assert.deepEqual(await writeCrewMetric("fixture",{event:"local_response"}),{recorded:false});
});
test("missing, conflicting or unapproved runtime metadata cannot enable the lab", () => {
  const {syntheticLab} = require("../lib/school-privacy");
  for (const env of [{},{...stage,GRADECREW_DATA_MODE:"demo"},{...stage,FIREBASE_CONFIG:"{}!"}, {...stage,FIREBASE_CONFIG:"null"},
    {...stage,GOOGLE_CLOUD_PROJECT:"another"},{...stage,GCP_PROJECT:"another"},
    {...stage,FIREBASE_CONFIG:'{"projectId":"another"}'},{...stage,GCLOUD_PROJECT:"hausaufgabe-staging"},
    {...stage,GCLOUD_PROJECT:"hausaufgabe-40294"},{GRADECREW_DATA_MODE:"synthetic-lab"}]) {
    assert.equal(syntheticLab(env),false);
  }
  assert.equal(syntheticLab(stage),true);
});
test("the SDK is gated on every access before credentials or cached clients", () => {
  delete process.env.GRADECREW_DATA_MODE;
  assert.throws(getOpenAI,{code:"failed-precondition"});
});

test("callables reject AI operations before input processing, with no client override", async t => {
  delete process.env.GRADECREW_DATA_MODE;
  const access = require("../lib/access");
  t.mock.method(access,"requireAiUser",async()=>({uid:"fixture",profile:{role:"teacher"}}));
  const app = require("../main");
  const request = {auth:{uid:"fixture"},data:{accountId:"fixture",schoolMode:false,GRADECREW_DATA_MODE:"synthetic-lab"}};
  assert.equal((await app.getAiStatus.run(request)).enabled,false);
  for (const name of ["prepareQuickRemy","submitQuickRemy","startAiTestJob","startAiTestVariantJob","generateTest",
    "regenerateQuestion","analyzeMaterial","generateQuestionMedia","generateQuestionAudio","generateQuestionSolutionAudio",
    "reviseWholeTest","crewAssistant"]) {
    await assert.rejects(app[name].run(request),e=>e.code==="failed-precondition"&&/Schulmodus/.test(e.message),name);
  }
  for(const operation of ["index_images","remember","preferences"]){
    await assert.rejects(app.cocoSupport.run({...request,data:{...request.data,operation}}),/Schulmodus/);
  }
});
