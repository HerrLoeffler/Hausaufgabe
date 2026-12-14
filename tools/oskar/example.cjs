'use strict';
// Fixed test fixture shared by the standalone demonstration and Remy regression.
module.exports=function example(q={subject:'Mathematik',grade:'7'}){
  const text=(text,points)=>({type:'text',text,manualReview:true,acceptedAnswers:[],points});
  return {title:'Preise im Fahrradgeschäft',subject:q.subject,grade:q.grade,description:'Begründe deine Antworten.',questions:[
   {type:'visual',text:'Ein Helm kostet 80 €. Berechne die Höhe des Rabatts von 25 % in Euro.',points:3,
    visualTask:JSON.stringify({schemaVersion:'dreisatz-draft-v1',problem:'percent_value',params:{base:80,percent:25},labels:['Prozent (%)','Betrag (€)'],helpLevel:'independent'})},
   text('Ein Kind rechnet für 20 % Rabatt auf 75 € mit 75 € − 20 € = 55 €. Erkläre den Fehler und korrigiere die Rechnung.',3.5),
   text('Laden A verlangt 120 € und gibt 15 % Rabatt. In Laden B kostet das gleiche Rad 105 €. Wo zahlst du weniger? Begründe.',3.5),
   {type:'single',text:'Welche Rechnung liefert den neuen Preis nach einer Erhöhung um 8 %?',points:3,options:[{text:'Preis mal 1,08',correct:true},{text:'Preis mal 0,08',correct:false},{text:'Preis mal 0,92',correct:false}]},
   text('Nach 10 % Rabatt kostet die Luftpumpe 27 €. Ermittle den ursprünglichen Preis und zeige deinen Weg.',3.5),
   text('Eine Tasche wird erst um 20 % teurer und dann um 20 % billiger. Kostet sie wieder gleich viel? Zeige es an einem Beispiel.',3.5)
  ].map(item=>({...item,mediaIntent:{kind:'none'},audioIntent:{kind:'none'}}))}
 };
