(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.GradeCrewEssay=factory();})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const clean=(v,max,label)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw Error(label+' fehlt oder ist zu lang.');return v.trim();};
 function normalize(r){
  if(!r||r.version!==1||!Array.isArray(r.criteria)||!r.criteria.length||r.criteria.length>20)throw Error('Bitte 1 bis 20 Kriterien anlegen.');
  const ids=new Set(),criteria=r.criteria.map((c,i)=>{
   const id=clean(c.id,80,'Kriteriumkennung');if(ids.has(id))throw Error('Kriterienkennungen müssen eindeutig sein.');ids.add(id);
   const points=Number(c.points);if(c.points===null||c.points===undefined||typeof c.points==='string'&&!c.points.trim()||!Number.isFinite(points)||points<0||points>100||points*2%1)throw Error('Kriterienpunkte müssen in 0,5-Schritten zwischen 0 und 100 liegen.');
   const group=String(c.group||'').trim(),description=String(c.description||'').trim();if(group.length>100||description.length>400)throw Error('Kriteriumbeschreibung ist zu lang.');
   return {id,group,title:clean(c.title,120,'Kriterium '+(i+1)),description,points};
  });
  const total=criteria.reduce((n,c)=>n+c.points,0);if(total<=0||total>100)throw Error('Der Bewertungsbogen braucht insgesamt 0,5 bis 100 Punkte.');
  const result={version:1,title:clean(r.title,160,'Bogenüberschrift'),criteria};
  if(r.gradeThresholds!==undefined){const t=r.gradeThresholds;if(!Array.isArray(t)||t.length!==6||t.some((x,i)=>typeof x!=='number'||x<0||x>100||i>0&&x>=t[i-1])||t[5]!==0)throw Error('Notenschlüssel: sechs absteigende Prozentgrenzen, zuletzt 0.');result.gradeThresholds=[...t];}
  if(JSON.stringify(result).length>12000)throw Error('Bewertungsbogen ist zu groß.');return result;
 }
 const total=r=>normalize(r).criteria.reduce((n,c)=>n+c.points,0);
 const rules=r=>{r=normalize(r);return [r.title,...r.criteria.map(c=>(c.group?c.group+' · ':'')+c.title+' ('+(c.points?c.points+' P.':'nur Rückmeldung')+'): '+c.description),'Nur das eingereichte Material bewerten. Fehlendes Zusatzmaterial ausdrücklich nennen; keine erfundenen Nachweise. Vorschlag je Kriterium begründen. Lehrkraft entscheidet.'];};
 function initial(points=20){return {version:1,title:'Mein Bewertungsbogen',criteria:[{id:'inhalt',group:'',title:'Inhalt und Aufbau',description:'Aufgabenbezug, nachvollziehbarer Aufbau und passende Ausarbeitung.',points:Number(points)||20}]};}
 function pictureStory(){return {version:1,title:'Bildgeschichte · 30 Punkte',criteria:[
 ['einleitung','Inhalt und Aufbau','Einleitung','Sinnvoller Einstieg mit Figuren, Ort und Situation.',3],['hauptteil','Inhalt und Aufbau','Hauptteil','Spannende, passende Ereignisse; klare Reihenfolge; passend zum gewählten Bild.',15],['schluss','Inhalt und Aufbau','Schluss','Runder, passender Abschluss.',4],
 ['plan-start','Schreibplan','Einleitung','Passende Stichpunkte.',1],['plan-mitte','Schreibplan','Hauptteil','Drei passende Ereignisse mit sinnvollen Stichpunkten (je 2 Punkte).',6],['plan-ende','Schreibplan','Schluss','Passende Stichpunkte.',1],
 ['sprache','Sprache und Form','Ausdruck und Stil','Abwechslungsreiche Satzanfänge, passende Wörter, lebendige und verständliche Sprache.',0],['rechtschreibung','Sprache und Form','Rechtschreibung','Nur Rückmeldung; fließt nicht in die Punktzahl ein.',0]
 ].map(([id,group,title,description,points])=>({id,group,title,description,points}))};}
 return {normalize,total,rules,initial,pictureStory};
});
