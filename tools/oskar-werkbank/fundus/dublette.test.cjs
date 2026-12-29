'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {check}=require('./dublette.cjs');
const brief=require('./brief.json');
const proposal={
 id:'probe1',title:'Kühlraum',
 action:'Verändere einen von 2 Reglern gezielt und protokolliere die Messung.',
 change:'Der Messwert bestimmt, welche Erklärung ausscheidet.',
 evidence:'Ein Modell am erzeugten Messwert ausschließen und die Wirkung bei 4 Schritten vorhersagen.',
 mistake:'Eine gemeinsame Vorhersage trennt die Modelle nicht.',
 transfer:'Eine neue Versuchseinstellung prüfen.'
};
test('Brief ist kompakt, auf den Prüfauftrag begrenzt und ohne geschützte Antwortfelder',()=>{
 assert.deepEqual(Object.keys(brief).sort(),['bekannt','pruefauftrag','werkzeuge']);
 assert.ok(JSON.stringify(brief).length<=3000);
 assert.ok(brief.bekannt.some(x=>x.includes('Verdeckte Würfel')));
 assert.match(brief.pruefauftrag,/Emmis/);
});
test('Neue Zahlen, Fach, Titel, Unicode-Schreibweise und Gestaltung sind keine neue Schülerhandlung',()=>{
 const changed={...proposal,id:'neu',title:'Wasserkraft',action:proposal.action.replace('2','50').toUpperCase().replace('Ä','AE'),evidence:proposal.evidence.replace('4','80'),transfer:'Biologie'};
 assert.equal(check(changed,[proposal]).status,'reject');
 assert.equal(check({...proposal,change:'Eine andere Folge wird zum Gegenstand.'},[proposal]).status,'review');
 assert.equal(check(changed,[{...proposal,change:undefined}]).status,'reject');
});
test('Vorhandene Grundformen werden trotz anderer Gestaltung zurückgestellt',()=>{
 for(const [action,evidence] of [['Einen Punkt im Raster setzen','richtige Position'],['Endzeiten sortieren','Reihenfolge'],['Wörter markieren','Auswahl'],['Begriffe zuordnen','Zuordnung'],['Wert einstellen','Messwert']]){
   assert.equal(check({...proposal,action,evidence}).status,'reject');
 }
});
test('Mehrwert wird zur Prüfung vorgelegt. Es gibt keine automatische Freigabe.',()=>{
 assert.equal(check(proposal).status,'candidate');
 assert.equal(check({...proposal,action:'Pendellänge einstellen',change:'Andere Farbe'}).status,'review');
 assert.equal(check({...proposal,change:''}).status,'review');
 assert.equal(check({...proposal,evidence:'     '}).status,'reject');
 assert.equal(check(null).status,'reject');
 assert.equal(check(proposal,null).status,'review');
 assert.equal(check({...proposal,action:'x'.repeat(5000)}).status,'reject');
 assert.ok(!JSON.stringify(check(proposal)).includes('Kühlraum'));
});
test('Auch die ältere Forschungsschnittstelle mit Handlung, Nachweis und Schülerauftrag wird erkannt',()=>{
 const row={action:'Belege abdecken',proof:'Kleinste Belegmenge',challenge:'Prüfe 4 Zeugenaussagen.'};
 assert.equal(check({...row,challenge:'Prüfe 5 Zeugenaussagen.'},[row]).status,'reject');
});
