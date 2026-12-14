export function secondOpinion(item,c,esc){
 const receipt=item.proposal?.secondReview;
 if(item.confirmed||!receipt||receipt.teacherRequired!==true||receipt.finalScore!==null)return '';
 const entries=Array.isArray(receipt.items)?receipt.items.filter(row=>row?.id===c.id):[];
 const single=entries.length===1?entries[0]:null;
 const local=single?.local;
 const counted=Number.isInteger(local?.words)&&Number.isInteger(local?.required)
  ?'<p>Wortzahl · '+local.words+' von mindestens '+local.required+'</p>':'';
 const missing='<p class="essayMaterialIssue">Zweitprüfung offen · bitte selbst prüfen.</p>'+counted;
 if(!single||receipt.state!=='compared'||single.attention==='open')return missing;
 const a=item.proposal.essayAssessment?.criteria?.find(row=>row.id===c.id);
 const text=typeof item.answer==='string'?item.answer:'';
 if(!a||single.first!==a.points||![single.first,single.second].every(p=>Number.isFinite(p)&&p>=0&&p<=c.points&&Number.isInteger(2*p))||
   !Array.isArray(single.secondEvidence)||!single.secondEvidence.length||
   !single.secondEvidence.every(e=>typeof e?.quote==='string'&&e.quote.trim()&&Number.isInteger(e.start)&&Number.isInteger(e.end)&&
      e.start>=0&&e.end<=text.length&&e.end>e.start&&text.slice(e.start,e.end)===e.quote))return missing;
 const gap=Math.abs(single.first-single.second);
 const title=gap?'Abweichung · '+single.first+' und '+single.second+' P.':'Beide Vorschläge · '+single.first+' P.';
 const note=receipt.thresholdChange?'Möglicher Notenwechsel. ':gap>=1?'Bitte besonders prüfen. ':'';
 return '<details'+(gap?' open':'')+'><summary><strong>'+esc(title)+'</strong></summary><p>'+note+'Zweite Einschätzung · '+
   esc(single.secondComment)+'</p>'+single.secondEvidence.map(e=>'<blockquote><q>'+esc(e.quote)+'</q></blockquote>').join('')+counted+'</details>';
}
