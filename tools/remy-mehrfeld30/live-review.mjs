const criterion = (id,label,quorum=1) => Object.freeze({id,label,quorum});
export const CRITERIA = Object.freeze([
  criterion('fit','Passendes Format',2), criterion('learning','Echte Lernleistung',2),
  criterion('blind','Lösung ohne Musterantwort'), criterion('scoring','Lösung und Punkte'),
  criterion('leakage','Hilfen ohne Lösungsverrat',2), criterion('language','Auftrag und Niveau'),
  criterion('visual','Darstellung und Bedienung',2),
]);
const pending = (id,state='pending')=>({id,state});
const valid = r=>r && typeof r.evidence==='string' && r.evidence.trim().length>0;
const rank={pass:0,pending:1,review:2,blocked:3};
const worst=(a,b)=>rank[a]>=rank[b]?a:b;

export function evaluate({version,recipeVersion,verdicts=[],transfer=null}){
  const axes=CRITERIA.map(({id,quorum})=>{
    if(!version)return pending(id);
    const votes=verdicts.filter(v=>v.criterion===id&&v.version===version&&valid(v)&&typeof v.reviewer==='string'&&v.reviewer.trim());
    if(votes.some(v=>v.state==='fail'&&v.severity==='critical'))return pending(id,'blocked');
    if(votes.some(v=>v.state==='fail'||v.state==='review'))return pending(id,'review');
    return pending(id,new Set(votes.filter(v=>v.state==='pass').map(v=>v.reviewer.trim())).size>=quorum?'pass':'pending');
  });
  const control=recipeVersion&&transfer?.version===recipeVersion&&transfer.criterion==='transfer'&&valid(transfer)?transfer:null;
  axes.push(pending('transfer',control?.state==='pass'?'pass':control?.state==='fail'?'blocked':'pending'));
  return {state:axes.reduce((a,b)=>worst(a,b.state),'pass'),axes};
}

export function progress(rows){
  const result={unique:0,checks:0,pass:0,blocked:0,review:0,pending:0}, content=new Map();
  for(const row of rows){
    result.checks+=Number.isSafeInteger(row.checks)&&row.checks>=0?row.checks:0;
    if(!row.authored||typeof row.fingerprint!=='string'||!row.fingerprint.trim())continue;
    const state=Object.hasOwn(rank,row.decision)?row.decision:'pending';
    content.set(row.fingerprint,content.has(row.fingerprint)?worst(content.get(row.fingerprint),state):state);
  }
  result.unique=content.size;
  for(const state of content.values())result[state]++;
  return result;
}

const stages={
  dev0:['Ausgangsfassung','Basis'],dev1:['Vollständige Kurzlabels','Verworfen'],
  dev2:['Auftrag auf offene Felder abstimmen','Verworfen'],test0:['Bisher ungesehene Wünsche','Verdeckte Prüfung'],
};
export function historical(audit,outcome){
  const phases=Array.isArray(audit.phases)?audit.phases:[];
  const timeline=Object.entries(stages).flatMap(([phase,[label,decision]],index)=>{
    const m=phases.find(x=>x.phase===phase)?.metrics;
    if(!m)return [];
    return [{phase,label,total:m.total,firstPass:m.firstPass,passed:m.ready,
      decision:(index===1||index===2)&&outcome.developmentComparisons?.[index-1]?.improved===true?'Besser in der Vergleichsserie':decision}];
  });
  return {at:audit.at,generated:null,executions:timeline.reduce((n,x)=>n+x.total,0),
    modelCalls:audit.totalCalls,finalCount:outcome.finalCount,
    holdoutPassed:outcome.transfer?.baseline?.ready??null,
    holdoutTotal:outcome.transfer?.baseline?.total??null,timeline};
}

export function mountLiveReview(root,{readStatus,readQuick,openDeck,getOwner,interval=20000}){
  const el=id=>root.querySelector('[data-live="'+id+'"]');
  let history,poll=0,historyError=false,epoch=0;
  const format=n=>Number.isSafeInteger(n)?n.toLocaleString('de-DE'):'Nicht erfasst';
  function draw(){
    const a=history;
    el('historical-unique').textContent=format(a?.generated);
    el('executions').textContent=format(a?.executions);
    el('calls').textContent=format(a?.modelCalls);
    el('finalists').textContent=format(a?.finalCount);
    const rows=(a?.timeline??[]).map(phase=>{
      const li=root.ownerDocument.createElement('li');
      const title=root.ownerDocument.createElement('strong');
      title.textContent=phase.label;
      const note=root.ownerDocument.createElement('p');
      note.textContent=phase.firstPass+'/'+phase.total+' direkt bestanden · '+phase.passed+'/'+phase.total+' nach Prüfung · '+phase.decision;
      li.append(title,note);return li;
    });
    el('timeline').replaceChildren(...rows);
    el('archive-alert').textContent=historyError?'Archiv nicht ladbar.':'';
  }
  async function refresh(){
    const owner=getOwner();
    if(!owner)return;
    const generation=++epoch;
    if(!history){
      try{
        const r=await fetch(new URL('./live-review-archive.json',import.meta.url),{cache:'no-store'});
        if(!r.ok)throw Error('archive unavailable');
        const result=await r.json();
        if(owner!==getOwner()||generation!==epoch)return;
        history=result;historyError=false;
      }catch{if(owner===getOwner()&&generation===epoch)historyError=true;}
      if(owner===getOwner()&&generation===epoch)draw();
    }
    try{
      const data=await readStatus();
      if(owner!==getOwner()||generation!==epoch)return;
      const message={completed:'Letzter Laborlauf abgeschlossen. Keine neue Serie gestartet.',
        running:'Ein Laborlauf läuft. Der bisherige Server meldet noch keine Einzelstände.',paused:'Laborlauf pausiert.'};
      el('status').textContent=message[data?.status]??'Kein aktueller Lauf bestätigt.';
    }catch{if(owner===getOwner()&&generation===epoch)el('status').textContent='Aktueller Serverstatus nicht abrufbar. Die Zeitachse zeigt nur das Archiv.';}
    const quick=el('quick-status'),list=el('quick-rows');
    if(!quick||!list||!readQuick)return;
    try{
      const data=await readQuick();
      if(owner!==getOwner()||generation!==epoch)return;
      const rows=(data.batches||[]).flatMap(b=>b.rows||[]);
      const outcomes={'machine-pass':'Schnelltest bestanden','route-only':'Zuordnung ausgeschlossen','blocked':'Gesperrt','missing':'Keine Antwort'};
      const packs=(data.batches||[]).filter(b=>['screened','invalid-response','provider-failed'].includes(b.status)).length;
      quick.textContent=data.status==='not-started'?'Noch nicht gestartet.':
        packs+' von 4 Paketen abgeschlossen · '+rows.filter(r=>r.state==='machine-pass').length+' Zuordnungen grün im Schnelltest';
      list.replaceChildren(...rows.map(r=>{
        const li=root.ownerDocument.createElement('li');
        li.textContent=(r.task?.text||r.id)+' · '+(outcomes[r.state]||'Offen');
        return li;
      }));
    }catch{
      if(owner===getOwner()&&generation===epoch)quick.textContent='Aktueller 20er-Schnelltest nicht abrufbar.';
    }
  }
  el('refresh').onclick=()=>void refresh();
  el('open-archive').onclick=()=>{if(getOwner())void openDeck('training:auto-recipes-20261118-v1-final');};
  function stop(){
    epoch++;clearInterval(poll);
    el('status').textContent='Noch nicht abgerufen.';
  }
  return {stop,start(){stop();void refresh();poll=setInterval(()=>{if(!root.ownerDocument.hidden)void refresh();},interval);}};
}
