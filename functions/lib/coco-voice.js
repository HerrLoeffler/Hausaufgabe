"use strict";
const {createHash}=require("node:crypto");
const STAGE="gradecrew-staging-2026";
const MODEL="gpt-realtime-2.1";
const DURATION=180000;
const LIMIT_USER=2;
const LIMIT_GLOBAL=4;
const API="https://api.openai.com/v1/realtime/calls";
const KNOWLEDGE_VERSION="coco-voice-help-v1";
const TOPICS=["access","publish","submission","creation","editing","other"];
const GUIDE=[
 "Test erstellen: In der Lehrkraftübersicht Neuer Test. Mit KI erstellen öffnet Remy; eigene Erstellung ist möglich.",
 "Bearbeiten: Vorhandenen Test im Editor öffnen. Emmi unterstützt beim Überarbeiten. Änderungen zuerst speichern.",
 "Test veröffentlichen: Der Veröffentlichungsschalter bestimmt, ob Schüler den Test öffnen können. Ein beendeter Test ist kein Entwurf. Bei Neustart oder Änderung niemals versprechen, dass vorhandene Abgaben unverändert bleiben.",
 "Testzugang: Testcode oder Schülerlink aus der Testübersicht prüfen. Bei Lehrkraft-Start warten Teilnehmer bis zum gemeinsamen Start; bei Selbststart beginnen sie selbst. Ein veröffentlichter, nicht gestarteter Test kann daher trotzdem warten.",
 "Fehlende Abgabe: In Ergebnisse den richtigen Test prüfen und die Ansicht aktualisieren. Erst eine bestätigte Abgabe ist sicher angekommen; bei Verbindungsproblemen die angezeigte Meldung prüfen. Coco sieht weder einzelne Abgaben noch Noten.",
 "Auswertung: Ergebnisse öffnet die Auswertung; Wilma unterstützt mit Vorschlägen. Die Lehrkraft bestätigt die Bewertung.",
 "Material und Hilfe: Frage nach dem genauen sichtbaren Wortlaut, ohne Namen, Testcodes, Lösungen, Schülerantworten oder andere personenbezogene Angaben."
];
const dayKey=now=>new Date(now).toISOString().slice(0,10);
const accountKey=uid=>createHash("sha256").update("gradecrew-coco-voice:"+uid).digest("hex");
function enabled(project,uid,list){
 return project===STAGE&&typeof uid==="string"&&uid.length>0&&String(list||"").split(",").some(s=>s.trim()===uid);
}
function parseOffer(v){
 if(typeof v!=="string"||v.length>16384||!/^v=0\r?\n/.test(v)||!/^m=audio\s/m.test(v)||/^m=(?!audio\s|application\s)/m.test(v))throw Error("Ungültiges Audio-Angebot.");
 return v;
}
function safeTest(q,uid){
 if(!q||q.ownerId!==uid||q.isDeleted||q.rightsHold)return null;
 return {published:typeof q.published==="boolean"?q.published:null,ended:typeof q.ended==="boolean"?q.ended:null,selfStart:q.startMode==="student"?true:q.startMode==="teacher"?false:null};
}
function makeSession(snapshot){
 const word=value=>value===true?"ja":value===false?"nein":"unbekannt";
 const status=snapshot?`Nur zum Start geprüft: veröffentlicht: ${word(snapshot.published)}, beendet: ${word(snapshot.ended)}, Selbststart: ${word(snapshot.selfStart)}.`:"Kein eigener Teststatus wurde bestätigt.";
 return {type:"realtime",model:MODEL,output_modalities:["audio"],max_output_tokens:300,
  audio:{input:{turn_detection:{type:"server_vad",create_response:true,interrupt_response:true}},output:{voice:"marin"}},
  instructions:["Du bist Coco, die freundliche GradeCrew-Hilfe für Lehrkräfte. Sprich natürlich und knapp auf Deutsch: zuerst das Wichtigste, dann höchstens zwei nächste Schritte. Stelle nach Bedarf eine präzise Rückfrage.",
    "Du kannst keine Tests ändern und keine Daten nachladen. Nenne den Stand vor Gesprächsbeginn, wenn du ihn nutzt. Behaupte keine Beobachtung, wenn nur unbekannt vorliegt. Benenne als Quelle entweder den geöffneten Test oder die GradeCrew-Hilfe. Außerhalb dieser Quellen darfst du allgemeine Orientierung geben, aber keine GradeCrew-Funktion erfinden. Bitte nicht um private Daten.",
    status,"Geprüfte GradeCrew-Hilfe: "+GUIDE.join(" ")].join("\n")};
}
function reserveSlot(old,daily,now,day,sessionId){
 if((old.callId&&["connected","closing"].includes(old.state))||((old.deadline||0)>now&&["opening","uncertain"].includes(old.state)))throw Error("Es gibt bereits ein laufendes Sprachgespräch.");
 const starts=old.day===day?(old.starts||0):0;
 const count=daily.day===day?(daily.count||0):0;
 if(starts>=LIMIT_USER||count>=LIMIT_GLOBAL)throw Error("Das Sprachpilot-Limit für heute ist erreicht.");
 return {session:{sessionId,day,starts:starts+1,deadline:now+DURATION,state:"opening",voted:false},daily:{day,count:count+1}};
}
function vote(session,id,rating,topic){
 if(session.sessionId!==id||session.voted||!["connected","closed"].includes(session.state)||!["helpful","not_helpful"].includes(rating))throw Error("Rückmeldung nicht möglich.");
 return {[rating]:1,...(TOPICS.includes(topic)?{["topic_"+topic]:1}:{})};
}
async function createCall(fetcher,key,uid,sdp,snapshot){
 const data=new globalThis.FormData();
 data.set("sdp",parseOffer(sdp));
 data.set("session",JSON.stringify(makeSession(snapshot)));
 const r=await fetcher(API,{method:"POST",headers:{Authorization:"Bearer "+key,"OpenAI-Safety-Identifier":accountKey(uid),Accept:"application/sdp"},body:data,signal:globalThis.AbortSignal.timeout(15000)});
 if(!r.ok){const e=Error("Realtime-Zugang nicht verfügbar.");e.status=r.status;throw e;}
 const match=String(r.headers.get("location")||"").match(/\/realtime\/calls\/(rtc_[a-zA-Z0-9_-]+)$/);
 if(!match)throw Error("Realtime hat keine beendbare Sitzung bestätigt.");
 const answer=await r.text();
 if(!/^v=0\r?\n/.test(answer)||answer.length>24576){
  await hangupCall(fetcher,key,match[1]).catch(()=>{});
  throw Error("Realtime hat keine gültige Antwort gesendet.");
 }
 return {sdp:answer,callId:match[1]};
}
async function hangupCall(fetcher,key,id){
 if(!/^rtc_[a-zA-Z0-9_-]+$/.test(id))throw Error("Ungültige Call-ID.");
 const r=await fetcher(API+"/"+id+"/hangup",{method:"POST",headers:{Authorization:"Bearer "+key},signal:globalThis.AbortSignal.timeout(8000)});
 if(!r.ok&&r.status!==404)throw Error("Das Gespräch konnte serverseitig nicht beendet werden.");
}
module.exports={STAGE,MODEL,DURATION,KNOWLEDGE_VERSION,dayKey,accountKey,enabled,parseOffer,safeTest,makeSession,reserveSlot,vote,createCall,hangupCall};
