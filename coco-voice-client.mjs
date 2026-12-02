export const COCO_STAGING_PROJECT="gradecrew-staging-2026";
export function makeCocoVoiceClient(options) {
 let active=null;
 const hangup=async id=>{if(id)await options.call("close",{sessionId:id}).catch(()=>{});};
 function release(session){
  if(session.timer!==undefined)options.clearTimer(session.timer);
  if(session.connectTimer!==undefined)options.clearTimer(session.connectTimer);
  if(session.pc){session.pc.onconnectionstatechange=null;session.pc.ontrack=null;session.pc.close();}
  session.media?.getTracks().forEach(track=>track.stop());
  if(session.audio){session.audio.srcObject=null;session.audio.remove();}
 }
 async function stop(notify=true) {
  const session=active;
  if(!session)return;
  active=null;
  release(session);
  if(notify)options.state("ended",session.id||null);
  await hangup(session.id);
 }
 async function start(context={}){
  if(active)return;
  const session={};
  active=session;
  options.state("starting");
  try{
   const media=await options.microphone();
   if(active!==session){media.getTracks().forEach(t=>t.stop());return;}
   session.media=media;
   const pc=options.peer();
   session.pc=pc;
   session.audio=options.audio();
   pc.ontrack=event=>{
    if(active!==session||!event.streams?.[0])return;
    session.audio.srcObject=event.streams[0];
    const play=session.audio.play?.();
    play?.catch(()=>{if(active===session)options.reveal(session.audio);});
   };
   const connected=()=>{
    if(active!==session||!session.negotiated||pc.connectionState!=="connected"||session.connected)return;
    session.connected=true;
    if(session.connectTimer!==undefined)options.clearTimer(session.connectTimer);
    options.state("connected");
   };
   pc.onconnectionstatechange=()=>{
    if(active!==session)return;
    if(["failed","closed"].includes(pc.connectionState)){
     void stop(false);
     options.state("failed",Error("Die Sprachverbindung wurde unterbrochen."));
    }else connected();
   };
   media.getTracks().forEach(track=>pc.addTrack(track,media));
   const offer=await pc.createOffer();
   await pc.setLocalDescription(offer);
   if(active!==session)return;
   const response=await options.call("open",{sdp:pc.localDescription?.sdp||offer.sdp,quizId:context.quizId||""});
   if(active!==session){await hangup(response.sessionId);return;}
   session.id=response.sessionId;
   const duration=response.deadline-options.now();
   if(!session.id||!Number.isFinite(duration)||duration<=0)throw Error("Das Sprachgespräch ist abgelaufen.");
   session.timer=options.setTimer(()=>stop(),Math.min(duration,180000));
   await pc.setRemoteDescription({type:"answer",sdp:response.sdp});
   if(active!==session)return;
   session.negotiated=true;
   session.connectTimer=options.setTimer(()=>{
    if(active===session&&!session.connected){
      void stop(false);
      options.state("failed",Error("Die Sprachverbindung konnte nicht hergestellt werden."));
    }
   },15000);
   connected();
  }catch(error){
   if(active!==session)return;
   await stop(false);
   options.state("failed",error);
  }
 }
 return {start,stop,isActive:()=>Boolean(active)};
}
