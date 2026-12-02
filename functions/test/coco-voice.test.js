"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {enabled,parseOffer,makeSession,safeTest,reserveSlot,vote,createCall,hangupCall}=require("../lib/coco-voice");
const offer="v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n";
test("voice is disabled on any non-staging project and for users outside the allowlist",()=>{
 assert.equal(enabled("gradecrew-staging-2026","m2","m1, m2"),true);
 for(const args of [["hausaufgabe-staging","m2","m2"],["gradecrew-staging-2026","m2",""],["gradecrew-staging-2026","m3","m1"]])assert.equal(enabled(...args),false);
});
test("pilot forwards only an audio SDP and verified own metadata without student content",()=>{
 assert.equal(parseOffer(offer),offer);
 for(const value of [null,"Hello",offer+"m=video 9 UDP/TLS/RTP/SAVPF 100\r\n",offer.repeat(3000)])assert.throws(()=>parseOffer(value));
 assert.equal(safeTest({ownerId:"other",published:true},"m1"),null);
 assert.deepEqual(safeTest({ownerId:"m1",published:true,ended:false,startMode:"student",title:"Private student name",answers:["secret"]},"m1"),{published:true,ended:false,selfStart:true});
 assert.equal(safeTest({ownerId:"m1",rightsHold:true},"m1"),null);
 const config=makeSession({published:true,ended:false,selfStart:true});
 assert.equal(config.type,"realtime");
 assert.match(config.instructions,/Quellen|Quelle/);assert.match(config.instructions,/Selbststart: ja/);
 assert.equal(JSON.stringify(config).includes("Private student name"),false);
});
test("pilot reservation never retries an in-flight call and bounds daily starts",()=>{
 const now=1000000;const day="2026-12-02";
 const one=reserveSlot({}, {}, now, day,"id1");
 assert.equal(one.session.deadline,now+180000);
 assert.equal(one.daily.count,1);
 assert.throws(()=>reserveSlot(one.session,one.daily,now+1000,day,"id2"));
 assert.throws(()=>reserveSlot({day,starts:2},{day,count:2},now,day,"id2"));
 assert.throws(()=>reserveSlot({}, {day,count:4},now,day,"id2"));
});
test("feedback is categorical, one vote per session and contains no transcript",()=>{
 assert.deepEqual(vote({sessionId:"id1",state:"connected"},"id1","helpful"),{helpful:1});
 assert.throws(()=>vote({sessionId:"id1",state:"connected"},"id2","helpful"));
 assert.throws(()=>vote({sessionId:"id1",state:"closed",voted:true},"id1","helpful"));
 assert.throws(()=>vote({sessionId:"id1",state:"connected"},"id1","private text"));
});
test("server sends provider multipart, translates response and can end a call",async()=>{
 const fetch=async (url,req)=>{
   assert.equal(req.method,"POST");
   assert.equal(req.headers.Authorization,"Bearer TEST_ONLY");
   if(url.endsWith("/hangup"))return {ok:true,status:200};
   assert.equal(req.body.get("sdp"),offer);
   assert.equal(JSON.parse(req.body.get("session")).type,"realtime");
   return {ok:true,status:201,headers:{get:()=>"/v1/realtime/calls/rtc_test_1"},text:async()=>offer};
 };
 const call=await createCall(fetch,"TEST_ONLY","m1",offer,null);
 assert.deepEqual(call,{sdp:offer,callId:"rtc_test_1"});
 await hangupCall(fetch,"TEST_ONLY",call.callId);
});
