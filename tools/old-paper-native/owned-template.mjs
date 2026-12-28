// Reviewed layouts identify a file pair AND a teacher's existing question text.
// No test IDs, public solutions, original images, uploaded PDFs or accounts here.
// The teacher can always choose a fresh Remy reconstruction instead.
const reviewedLayouts = new Map([
  ['3938fa0ffcd8521ce3f0770b7657c7511fccb3b718d74632a42bd65db06fce3c', {
    fingerprint:'dcc23f26921af8d0a26a12b4e645aa94d4e6436fff6fa676f30daffd88d22b6b',
    points:[6,2,2,3,3,3,3,3,4], counts:[18,6,4,7,4,4,4,4,3],
    parts:15, images:7, pages:4, solutionPages:2, total:29,
    layouts:['pairs','pairs','pairs','whole','left',null,null,null,null,'note','word','word','word','word','compare']
  }]
]);
const answerLayouts = {
  pairs:['Zeile 1 links','Zeile 1 rechts','Zeile 2 links','Zeile 2 rechts','Zeile 3 links','Zeile 3 rechts'],
  whole:['Linker Teil','Rechter Teil','Gleichung in Worten'],
  left:['Ganzer Balken','Rechter Teil','Gleichung in Worten'],
  word:['Gegeben','Gesucht','Rechenweg','Antwortsatz'],
  compare:['Rechnung für Fahrrad A','Rechnung für Fahrrad B','Antwortsatz mit Begründung']
};
async function fingerprintOf(data) {
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)));
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function verifiedPair(source,answer,layout,solutionPages) {
  if(!answer || !layout?.fieldCounts)return null;
  const pair=await fingerprintOf([source,answer]);
  const spec=reviewedLayouts.get(pair);
  if(!spec || layout.pages!==spec.pages || solutionPages!==spec.solutionPages ||
    layout.groups!==spec.counts.length || layout.fields!==spec.counts.reduce((a,b)=>a+b,0) ||
    JSON.stringify(layout.fieldCounts)!==JSON.stringify(spec.counts) ||
    (layout.points!=null&&layout.points!==spec.total))return null;
  return pair;
}
export function eligiblePaperSource(pair,quiz,uid){
  const spec=reviewedLayouts.get(pair);
  return Boolean(spec && uid && quiz?.ownerId===uid && quiz.id && !quiz.published && !quiz.ended &&
    !quiz.isDeleted && !quiz.rightsHold && !quiz.shareEnabled && !quiz.digitization &&
    !quiz.audioQuestionCount && !quiz.solutionAudioQuestionCount && !quiz.audioAnswerQuestionCount &&
    !quiz.freeDreisatzV1 && quiz.questionCount===spec.parts && quiz.totalPoints===spec.total);
}
export async function prepareOwnedPaper({pair,quiz,uid,questions,scale,clean,validate,makeId,fieldCount,noteText}){
  const fail=()=>{throw Error('Diese Vorlage passt nicht vollständig zu beiden PDFs. Bitte prüfe die Auswahl.');};
  if(!eligiblePaperSource(pair,quiz,uid))fail();
  const spec=reviewedLayouts.get(pair);
  if(questions.length!==spec.parts || questions.some((q,i)=>q.position!==i+1 || q.digitizationVersion ||
    q.answerFormat==='essay'||q.audioDataUrl||q.audioScript||q.imageUrl||q.scanMode||q.richBlocks?.length) ||
    questions.filter(q=>q.imageDataUrl).length!==spec.images)fail();
  const signature=questions.map(q=>[q.type,q.points,String(q.text).replace(/\s+/gu,' ').trim()]);
  if(await fingerprintOf([pair,signature])!==spec.fingerprint)fail();
  const counts=spec.counts.map(()=>0), points=counts.slice();
  const rows=questions.map((raw,i)=>{
    const q=clean(raw);
    const group=Number(/^(\d+)/u.exec(q.text)?.[1])-1;
    if(!Number.isInteger(group)||group<0||group>=counts.length)fail();
    const kind=spec.layouts[i];
    if(kind==='note'){
      const task=JSON.parse(q.visualTask);
      if(task.format!=='table'||task.solution?.cells?.length!==6)fail();
      q.text+='\n'+noteText;
      q.visualTask=JSON.stringify({...task,prompt:q.text});
    }else if(kind){
      if(!q.manualReview || q.type!=='text' || !q.acceptedAnswers?.length)fail();
      q.text+='\nAntwortfelder: '+answerLayouts[kind].join(' · ');
    }else if(q.type!=='number'|| !Number.isFinite(q.numericAnswer))fail();
    const n=fieldCount([q]);
    if(!n || raw.imageDataUrl && raw.imageDataUrl!==q.imageDataUrl)fail();
    counts[group]+=n;
    points[group]+=q.points;
    return {...q,id:makeId()};
  });
  if(JSON.stringify(counts)!==JSON.stringify(spec.counts)||JSON.stringify(points)!==JSON.stringify(spec.points)||
    !scale?.id||scale.thresholds?.length!==6||validate(rows,quiz.contentLocale||'de-DE'))fail();
  return {questions:rows,quiz:{
    title:String(quiz.title||'Test').slice(0,125)+' · Neu eingelesen',subject:quiz.subject||'',grade:quiz.grade||'',
    description:quiz.description||'',contentLocale:quiz.contentLocale||'de-DE',gradingLocale:quiz.gradingLocale||'de-DE',
    gradeScaleId:scale.id,gradeScaleSnapshot:structuredClone(scale),questionCount:rows.length,totalPoints:spec.total,
    resultMode:quiz.resultMode||'points_grade',solutionReleaseMode:'exam_after_end',showSolutions:false,
    published:false,ended:false,shareEnabled:false,shuffleQuestions:false,shuffleAnswers:false
  }};
}

// Reviewed source AND answer digests, including the missing printed mark on
// exercise 8. No points are inferred from a similar page layout alone.
export function reviewedLayerPoints(pair,crops){
  const spec=reviewedLayouts.get(pair);
  if(!spec)return null;
  if(crops.length===spec.counts.length && crops.every((c,i)=>c.id===String(i+1)&&c.fields.length===spec.counts[i]))
    return spec.points.slice();
  if(crops.length!==11)return null;
  const ids=['1a','1b','1c','2','3','4','5','6','7','8','9'];
  const sizes=[6,6,6,...spec.counts.slice(1)];
  if(crops.some((c,i)=>c.id!==ids[i]||c.fields.length!==sizes[i]))return null;
  return [2,2,2,...spec.points.slice(1)];
}
