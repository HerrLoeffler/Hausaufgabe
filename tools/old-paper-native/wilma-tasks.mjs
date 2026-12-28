// Only authenticated, verified original contexts returned by loadReviewContexts.
// Do not use the mutable editor questions to group or assess earlier attempts.
export function groupWilmaTasks({submissions,questionSnapshot,reviewItem,parseGaps}) {
  const versions=new Map(), people=new Set();
  for(const s of submissions){
    const tasks=s.reviewQuestions;
    if(!s.id||people.has(s.id)||s.teacherReviewSnapshotVersion!==1||s.reviewContextUnavailable||
       !Array.isArray(tasks)||!tasks.length||new Set(tasks.map(q=>q.id)).size!==tasks.length)
      throw Error('Ursprüngliche Fassung nicht eindeutig. Lade die Ergebnisse neu.');
    people.add(s.id);
    for(const [index,q] of tasks.entries()){
      if(!q.id||typeof q.text!=='string')throw Error('Aufgabentext fehlt.');
      const version=questionSnapshot(q);
      if(!versions.has(q.id))versions.set(q.id,new Map());
      const set=versions.get(q.id);
      if(!set.has(version))set.set(version,{question:q,position:Number(q.position)||index+1,
        version:set.size+1,snapshot:version,rows:[]});
      const item=()=>reviewItem(q,s,parseGaps);
      set.get(version).rows.push({submission:s,item,question:q,
        eligible:()=>{const r=item();return r.applicable!==false&&!r.technical&&!r.sourceIssue&&
          q.answerFormat!=='essay'&&q.type!=='group'&&q.type!=='material'&&
          questionSnapshot(q)===version&&Number(q.points)>0&&Number(q.points)<=100;}});
    }
  }
  return [...versions.values()].flatMap(set=>[...set.values()].map(g=>({...g,versions:set.size})))
    .sort((a,b)=>a.position-b.position);
}

export function taskReviewPacket(quizId,group,ids,hint){
  const q=group.question,text=String(hint??'').trim();
  if(!quizId||!text||text.length>1600)throw Error('Gib einen Korrekturhinweis mit höchstens 1.600 Zeichen ein.');
  if(!Array.isArray(ids)||ids.length===0||ids.length>10||new Set(ids).size!==ids.length)
    throw Error('Wähle eine bis zehn Antworten derselben Aufgabenfassung aus.');
  const selected=ids.map(id=>group.rows.find(r=>r.submission.id===id));
  if(selected.some(r=>!r?.eligible()))throw Error('Diese Antwort gehört zu einer anderen Fassung oder benötigt eine Einzelprüfung.');
  return {quizId,questionId:q.id,expectedQuestion:group.snapshot,maxPoints:Number(q.points),
    answerIds:ids.slice(),expectedAnswers:Object.fromEntries(selected.map(r=>
      [r.submission.id,structuredClone(r.submission.answers?.[q.id]??'')])),
    criteria:'',allowPaid:true,teacherHint:{text,remember:false,shareConsent:false,
      memoryRevision:0,expectedMemoryRevision:0}};
}

export function checkTaskDecision(value,max){
  const input=String(value??'').trim();
  const number=Number(input.replace(',','.'));
  if(!/^\d+(?:[.,]\d+)?$/.test(input)||!Number.isFinite(number)||!Number.isFinite(max)||
     max<=0||number<0||number>max||!Number.isInteger(2*number))
    throw Error('Bitte gib 0 bis '+String(max).replace('.',',')+' Punkte in halben Schritten ein.');
  return number;
}

export function createTaskSession({groups,quizId,valid,review,decide,onSave}){
  let pending=false;
  const requests=new Set(),last=new Map(),uncertain=new Set();
  function requireCurrent(g,row){
    if(!valid()||!groups.includes(g)||row&&(!g.rows.includes(row)||!row.eligible()))
      throw Error('Konto, Klasse oder Fassung hat sich geändert. Bitte öffne die Ergebnisse erneut.');
  }
  function acquire(){
    if(pending)throw Error('Bitte warte, bis die laufende Prüfung abgeschlossen ist.');
    pending=true;
  }
  async function ask(g,ids,hint){
    requireCurrent(g);
    const packet=taskReviewPacket(quizId,g,ids,hint);
    const key=JSON.stringify([groups.indexOf(g),ids.slice().sort(),packet.teacherHint.text]);
    if(requests.has(key))throw Error('Dieser Auftrag wurde bereits angefragt. Prüfe den vorhandenen Stand.');
    acquire();requests.add(key);
    try{
      const receipt=await review(packet);
      requireCurrent(g);
      // The official review client has already validated identifiers, versions,
      // point limits and the teacher-hint receipt. Check local changes as well.
      const current=taskReviewPacket(quizId,g,ids,hint);
      if(JSON.stringify(packet)!==JSON.stringify(current)||receipt.answers.length!==ids.length)
        throw Error('Die Antworten haben sich geändert. Bitte lade die Ergebnisse neu.');
      const pairs=ids.map(id=>[g.rows.find(r=>r.submission.id===id),receipt.answers.find(a=>a.id===id)]);
      if(pairs.some(([,answer])=>!answer))throw Error('Zuordnung unvollständig.');
      for(const [row,answer] of pairs){
        row.proposal={...answer,source:receipt.cached?'cache':'wilma',hint:packet.teacherHint.text,
          assessment:receipt.teacherHintReview,volatile:receipt.persistence==='volatile'};
      }
      return pairs.filter(([,a])=>Number.isFinite(a.points)).length;
    }finally{pending=false;}
  }
  async function save(g,row,value,undo=false){
    requireCurrent(g,row);
    const sub=row.submission,id=sub.id,qid=g.question.id,prior=last.get(id);
    if(uncertain.has(id))throw Error('Speicherstand unklar. Bitte aktualisiere die Ergebnisse vor der nächsten Änderung.');
    if(undo&&(!prior||prior.group!==g))throw Error('Diese Entscheidung lässt sich hier nicht mehr zurücknehmen.');
    const data=undo?{undoOperationId:prior.operation}:{decision:{status:'confirmed',points:checkTaskDecision(value,Number(g.question.points))}};
    acquire();
    try{
      // Points are the teacher's own decision. No memory, sharing or changes
      // to the original task. Only a verified server patch may alter totals.
      const receipt=await decide({quizId,submissionId:id,questionId:qid,questions:sub.reviewQuestions,expected:sub,...data});
      requireCurrent(g,row);
      if(!receipt?.operationId||receipt.submissionId!==id||receipt.questionId!==qid||
         !Number.isSafeInteger(receipt.revision)||receipt.revision<1||receipt.patch?.wilmaDecisionRevision!==receipt.revision)
        throw Error('Die Entscheidung konnte nicht bestätigt werden. Lade die Ergebnisse neu.');
      if(undo)last.delete(id);
      else last.set(id,{group:g,operation:receipt.operationId});
      Object.assign(sub,receipt.patch);
      onSave(id,receipt.patch);
    }catch(error){uncertain.add(id);throw error;}
    finally{pending=false;}
  }
  return {ask,save,undo:(g,r)=>save(g,r,null,true),canUndo:(g,r)=>last.get(r.submission.id)?.group===g};
}
