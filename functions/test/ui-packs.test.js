"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createUiPacks } = require("../lib/ui-packs");

function setup() {
  const identity = {disabled:false};
  const user = {role:"admin",status:"active"};
  const docs = new Map([["users/a",user]]);
  const db = {
    doc:path=>({path,get:async()=>({data:()=>docs.get(path)})}),
    runTransaction:handler=>handler({get:doc=>doc.get(),set:(ref,data)=>docs.set(ref.path,data)}),
  };
  const meta = {locale:"it-IT",version:"a".repeat(64)};
  const registry = {schema:1,packs:[meta,{...meta,version:"b".repeat(64)}]};
  const service = createUiPacks({db,auth:{getUser:async()=>identity},projectId:"test",registry});
  const request = {auth:{uid:"a",token:{auth_time:100}},data:{...meta,expectedRevision:0,enabled:true,projectId:"test"}};
  return {service,request,user,identity,docs};
}

test("no change with missing login, revoked or inactive admin, unknown release or wrong project",async()=>{
  const {request,service,user,identity}=setup();
  await assert.rejects(service.set({data:request.data}),{code:"unauthenticated"});
  for(const delta of [{projectId:"other"},{locale:"de-DE"},{version:"c".repeat(64)},{expectedRevision:7},{enabled:"true"}]){
    await assert.rejects(service.set({...request,data:{...request.data,...delta}}));
  }
  for(const delta of [{role:"teacher"},{status:"suspended"},{accountDeletionId:"pending"},{isTestAccountArchived:true}]){
    await assert.rejects(service.set({...request,auth:{...request.auth,uid:"unknown"}}));
    const old={...user};
    Object.assign(user,delta);
    await assert.rejects(service.set(request),{code:"permission-denied"});
    delete user[Object.keys(delta)[0]];
    Object.assign(user,old);
  }
  identity.tokensValidAfterTime=new Date(200000).toISOString();
  await assert.rejects(service.set(request),{code:"permission-denied"});
  assert.deepEqual(await service.get(),{projectId:"test",revision:0,activeVersions:{}});
});

test("idempotent enable, replace, rollback, hide and reject a stale write",async()=>{
  const {request,service,docs}=setup();
  const first=await service.set(request);
  assert.deepEqual(first,await service.set(request));
  assert.deepEqual(first,await service.get());
  assert.equal(first.activeVersions["it-IT"],request.data.version);
  assert.equal(first.revision,1);
  request.data.enabled=false;
  await assert.rejects(service.set(request),{code:"aborted"});
  assert.deepEqual(await service.get(),first);
  await service.set({...request,data:{...request.data,enabled:true,version:"b".repeat(64),expectedRevision:1}});
  await service.set({...request,data:{...request.data,enabled:true,expectedRevision:2}});
  assert.equal((await service.get()).activeVersions["it-IT"],request.data.version);
  request.data.expectedRevision=3;
  await service.set(request);
  assert.deepEqual(await service.get(),{projectId:"test",revision:4,activeVersions:{}});
  assert.equal(docs.size,6);
});
