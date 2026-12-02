import {test} from "node:test";
import assert from "node:assert/strict";
import {makeCocoVoiceClient} from "./coco-voice-client.mjs";

function harness(){
 const history=[]; const track={stop:()=>history.push("track stopped")};
 const timers=new Map();let sequence=0;
 const pc={connectionState:"connected",addTrack:()=>{},createOffer:async()=>({type:"offer",sdp:"offer"}),setLocalDescription:async()=>{},setRemoteDescription:async d=>history.push(d.sdp),close:()=>history.push("peer closed")};
 const options={
  microphone:async()=>({getTracks:()=>[track]}), peer:()=>pc, audio:()=>({remove:()=>history.push("audio removed")}),
  reveal:()=>{}, state:s=>history.push(s), now:()=>0, setTimer:f=>{const key=++sequence;timers.set(key,f);return key;}, clearTimer:key=>timers.delete(key),
  call:async(op,data)=>{history.push([op,data]);return op==="open"?{sessionId:"session",sdp:"answer",deadline:180000}:{ok:true};},
 };
 return {options,history,pc,tick:()=>timers.values().next().value?.()};
}
test("a live call requests only the selected test ID, stores no voice content and stops its media",async()=>{
 const h=harness();const c=makeCocoVoiceClient(h.options);
 await c.start({quizId:"DEMO1",title:"not sent"});
 assert.deepEqual(h.history.find(x=>Array.isArray(x)&&x[0]==="open"),["open",{sdp:"offer",quizId:"DEMO1"}]);
 assert.ok(h.history.includes("answer"));
 await c.stop();
 assert.ok(h.history.includes("track stopped"));assert.ok(h.history.includes("peer closed"));
 assert.deepEqual(h.history.find(x=>Array.isArray(x)&&x[0]==="close"),["close",{sessionId:"session"}]);
});
test("stopping while opening drops the late response and requests server hangup",async()=>{
 const h=harness();let release,entered;
 const pending=new Promise(r=>{release=r;}), started=new Promise(r=>{entered=r;});
 const base=h.options.call;h.options.call=async(op,data)=>{if(op==="open"){entered();return pending;}return base(op,data);};
 const c=makeCocoVoiceClient(h.options);const opening=c.start({});await started;
 await c.stop();release({sessionId:"late",sdp:"late",deadline:180000});await opening;
 assert.equal(h.history.includes("late"),false);
 assert.deepEqual(h.history.find(x=>Array.isArray(x)&&x[0]==="close"),["close",{sessionId:"late"}]);
});
test("deadline stops local media and closes the remote call",async()=>{
 const h=harness();const c=makeCocoVoiceClient(h.options);await c.start({});await h.tick();
 assert.ok(h.history.includes("track stopped"));assert.ok(h.history.some(x=>x[0]==="close"));
});

test("negotiation alone does not say Coco is listening",async()=>{
 const h=harness();h.pc.connectionState="connecting";
 const c=makeCocoVoiceClient(h.options);await c.start({});
 assert.ok(!h.history.includes("connected"));
 h.pc.connectionState="connected";h.pc.onconnectionstatechange();
 assert.ok(h.history.includes("connected"));await c.stop();
});
