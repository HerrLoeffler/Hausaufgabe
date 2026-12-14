'use strict';
const hosted=['gradecrewnew.web.app','gradecrewnew.firebaseapp.com'].includes(location.hostname);
const originNew=hosted?location.origin:'https://gradecrewnew.web.app';
const Stage = 'https://gradecrew-staging-2026.web.app';
const school = 'https://gradecrew.de';
const kind = {number:'Zahl',single:'Einfachauswahl',multi:'Mehrfachauswahl',text:'Freitext',bool:'Richtig oder falsch',grid:'Prozentraster',order:'Reihenfolge',mark:'Wörter markieren',plot:'Koordinatensystem',drop:'Auswahlliste',gap:'Lückentext',match:'Zuordnen',groups:'Gruppieren',hotspot:'Bildbereich',images:'Bilder ordnen',scan:'Handschrift'};
const subjects = {Mathematik:['Calculator','iris'],Deutsch:['BookOpen','peach'],Englisch:['Languages','sky'],Biologie:['Leaf','mint'],GPG:['Globe','sky'],Ethik:['HeartHandshake','pink'],Physik:['FlaskConical','mint'],Geschichte:['Landmark','peach'],Kunst:['Palette','pink'],Sonstiges:['Files','iris']};
const steps={draft:'Entwurf',ready:'Bereit',live:'Live',review:'Korrektur',done:'Beendet',archive:'Archiviert'};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const clone=o=>JSON.parse(JSON.stringify(o));
const q=(type,text,pts=2,options='',extra={})=>({id:uid(),type,text,pts,options,...extra});
const money=val=>val.toLocaleString('de-DE',{maximumFractionDigits:2});
const total=t=>t.q.reduce((s,x)=>s+Number(x.pts),0);
function templates(){
return {
 math:[
 q('number','Ein Fahrrad kostet 480 €. Das Geschäft gibt 15 % Rabatt. Wie viel Euro sparst du?',2,'',{unit:'€'}),
 q('grid','Färbe 35 % der Fläche ein.',2),
 q('single','Ein Pullover kostet 80 €. Der Preis sinkt um 25 %. Wie hoch ist der neue Preis?',2,'20 €\n55 €\n60 €\n65 €'),
 q('text','Ein Preis steigt zuerst um 20 % und sinkt dann um 20 %. Erkläre an einem Beispiel, ob der Ausgangspreis wieder erreicht wird.',4),
 q('number','In der Klasse kommen 12 von 25 Kindern mit dem Fahrrad. Wie groß ist der Anteil in Prozent?',2,'',{unit:'%'})],
 story:[q('text','Schreibe die Geschichte zu Ende. Erzähle aus der Ich-Perspektive. Baue einen Wendepunkt ein und beschreibe, was die Hauptfigur fühlt.',12,'',{material:'Es war kurz nach acht, als ich den Schulhof betrat. Heute stand mitten auf dem Sportplatz ein blaues Zelt. Von drinnen hörte ich ein leises Klopfen. Dann rief jemand meinen Namen.'})],
 language:[q('mark','Markiere alle Verben im Satz.',3,'Am Sonntag läuft Ben in den Park, trifft Ada und fährt nach Hause.'),q('multi','Welche Wörter sind Adjektive?',2,'langsam\nHaus\nblau\nrennen'),q('drop','Wähle die Wortart von „während“ im Satz „Während er las, regnete es.“',1,'Nomen\nVerb\nKonjunktion\nAdjektiv')],
 plants:[q('single','Welcher Teil der Pflanze nimmt Wasser aus dem Boden auf?',1,'Blüte\nBlatt\nWurzel\nFrucht'),q('order','Ordne die Stationen des Wassers vom Boden bis zur Luft.',3,'Blatt\nLuft\nWurzel\nSprossachse'),q('text','Eine Pflanze steht eine Woche lang im Dunkeln. Beschreibe eine mögliche Folge und begründe sie.',3)],
 europe:[q('match','Ordne jedem Land seine Hauptstadt zu.',3,'Portugal | Wien\nÖsterreich | Athen\nGriechenland | Lissabon'),q('text','Beschreibe zwei Merkmale der Europäischen Union.',4)],
 english:[q('gap','Ergänze die Verben in der einfachen Vergangenheit.',2,'Yesterday, we ___ (go) to the park. I ___ (see) a fox.'),q('text','What did you do last weekend? Write five sentences.',5)],
 coords:[q('plot','Markiere A (−2 | 3) im Koordinatensystem.',2),q('number','Wie weit sind A (−2 | 3) und B (4 | 3) voneinander entfernt?',2,'',{unit:'LE'})]
}};
const themes=[['math','Prozentrechnung','Mathematik'],['story','Spannend erzählen','Deutsch'],['language','Wortarten bestimmen','Deutsch'],['plants','Aufbau einer Pflanze','Biologie'],['europe','Europa und die EU','GPG'],['english','Simple Past','Englisch'],['coords','Koordinatensystem','Mathematik']];
const stories=[
'Ich zog den Reißverschluss auf. Das Klopfen verstummte. Auf dem Boden saß ein Junge, der aussah wie ich. „Du bist zu früh“, sagte er. Mein Herz schlug so laut, dass ich meinen eigenen Namen kaum verstand. Als die Schulglocke läutete, war das Zelt weg. In meiner Hand lag ein Klassenfoto von morgen.',
'Ich blieb vor dem Zelt stehen. Mir wurde ganz kalt. Plötzlich zitterte der Stoff. „Bist du das, Leo?“, flüsterte ich. Ein Kopf mit riesigen Ohren schob sich durch den Eingang. Es war ein Esel! Meine Klasse brach in Gelächter aus. Wir hatten tatsächlich das neue Schultier bekommen.',
'Das Zelt sah alt aus. Ich ging hinein und sah einen Tisch. Darauf lag ein kleiner Schlüssel. Ich nahm ihn und dann bin ich in die Klasse gegangen. Auf dem Rückweg war das Zelt verschwunden.',
'Ein Schatten huschte an der Zeltwand entlang. Ich holte tief Luft und schob den Eingang zur Seite. Ein Radio spielte eine Aufnahme von mir. Es war meine Stimme, nur viel älter. Ich hörte genau hin. „Geh heute zu Fuß nach Hause“, sagte sie. Das Radio knackte und ging aus.',
'Ich rannte zur Tür der Schule, aber der Griff ließ sich nicht bewegen. Ich hörte das Klopfen wieder und drehte mich um. Meine beste Freundin winkte mir aus dem Zelt zu. Heute fand der Unterricht unter freiem Himmel statt. Meine Angst verschwand.',
'Vor dem Zelt entdeckte ich winzige Fußabdrücke. Ich folgte ihnen bis zum Eingang und spähte hinein. Zwischen zwei Schulbüchern saß ein kleiner Drache. „Endlich“, sagte er. „Kannst du mir das Lesen beibringen?“ Ich musste lachen. Das würde eine lange Pause werden.'
];
function seed(){
 const classes=[['7a',24],['7b',24],['8a',22],['6b',26]].map(([name,size])=>({name,size,id:uid()}));
 const tests=themes.map(([k,title,subject],i)=>({id:uid(),title,subject,group:classes[[0,1,0,3,2,2,1][i]].id,updated:Date.now()-[6,36,55,195,1460,2900,8600][i]*60000,q:templates()[k],time:i===1?45:30,stage:['live','review','draft','ready','done','draft','archive'][i],star:i===2,docs:[]}));
 Object.assign(tests[0],{end:Date.now()+1125000,received:16,started:24,size:24,code:'GC7A24'});
 Object.assign(tests[1],{size:24,received:24,rubric:true,docs:Array.from({length:24},(_,i)=>({id:uid(),num:i+1,scores:i<18?[[3+(i%3),2+(i%2),1+i%3]]:[],answers:[stories[i%6]],reviewed:i<18,note:''}))});
 Object.assign(tests[4],{size:22,received:22,docs:Array.from({length:22},(_,i)=>({id:uid(),num:i+1,scores:[[i%2?3:2],[1+i%4]],answers:[['Lissabon','Wien','Athen'],'In vielen Ländern kann man mit dem Euro bezahlen. Menschen können in anderen EU-Staaten arbeiten.'],reviewed:true,note:''}))});
 tests[6].was='ready';
 return {classes,tests,previews:{},display:hosted?'Alex':'Martin',rev:1};
}
const key='gc.new.local.v1';
let offline=false;
function readState(){try{const data=JSON.parse(localStorage.getItem(key));if(data?.rev===1&&Array.isArray(data.tests)&&Array.isArray(data.classes))return data}catch{offline=true}return seed()}
const db=readState();
const group=t=>db.classes.find(c=>c.id===t.group);
const byId=id=>db.tests.find(t=>t.id===id);
const done=t=>t.docs.filter(d=>d.reviewed).length;
const left=t=>t.docs.length-done(t);
const gradeSum=d=>d.scores.flat().reduce((s,n)=>s+Number(n||0),0);
const sorted=()=>[...db.tests].sort((a,b)=>b.updated-a.updated);
const rubric=(t,i)=>t.rubric&&i===0?[['Aufbau & Spannung',5],['Erzählperspektive',4],['Sprache & Ausdruck',3]]:[['Aufgabe '+(i+1),t.q[i].pts]];
function filterTests(text='',status='all',room=''){
 const words=text.toLocaleLowerCase('de-DE').trim().split(/\s+/);
 return sorted().filter(t=>(status==='search'||(status==='archive')===(t.stage==='archive'))&&(status==='all'||status==='search'||status===t.stage||status==='star'&&t.star)&&(!room||room===t.group)&&words.every(w=>[t.title,t.subject,group(t)?.name,steps[t.stage],t.code].join(' ').toLocaleLowerCase('de-DE').includes(w)));
}
function makeTest(title,subject,id,k,time){
 return {id:uid(),title:title.trim(),subject,group:id,time:Number(time),updated:Date.now(),q:k?templates()[k]:[q('text','',2)],stage:'draft',star:false,docs:[]};
}
function options(x){return (x.options||'').split('\n').map(s=>s.trim()).filter(Boolean)}
function valid(t){
 if(!t.title.trim()||!group(t)||!t.q.length||!Number.isInteger(t.time)||t.time<1||t.time>240)return false;
 return t.q.every(x=>{
 if(!x.text.trim()||!x.pts||x.pts<.5||x.pts>100||x.pts*2%1)return false;
 const a=options(x);
 if(['single','multi','order','drop','images','groups','match'].includes(x.type)&&(a.length<2||new Set(a).size!==a.length))return false;
 if(x.type==='match'&&!a.every(s=>s.split('|').length===2&&s.split('|').every(w=>w.trim())))return false;
 if(x.type==='mark'&&!a.length||x.type==='gap'&&!x.options.includes('___')||x.type==='hotspot'&&!x.image)return false;
 return true});
}
function stamp(t){t.updated=Date.now();return t}
function prettyDate(date,extra={}){return new Date(date).toLocaleDateString('de-DE',{day:'numeric',month:'long',...extra})}
const dateAgo=d=>{const m=Math.floor((Date.now()-d)/60000);return m<1?'Gerade eben':m<60?'Vor '+m+' Min.':m<1440?'Vor '+Math.floor(m/60)+' Std.':m<2880?'Gestern':prettyDate(d,{month:'short'})};
const timeText=s=>String(Math.floor(Math.max(0,s)/60)).padStart(2,'0')+':'+String(Math.max(0,s%60)).padStart(2,'0');
const remain=t=>t.pause??Math.max(0,Math.ceil((t.end-Date.now())/1000));
function answered(x,a){if(a==null)return false;if(['match','gap','groups'].includes(x.type))return a.length===(x.type==='gap'?x.options.split('___').length-1:options(x).length)&&Array.from(a).every(s=>s!=null&&String(s).trim());if(x.type==='scan')return !!a?.length;return Array.isArray(a)?a.length>0:!!String(a).trim()}
function resultText(x,a){
 if(a==null)return 'Keine Antwort';
 if(x.type==='plot')return '('+a.join(' | ')+')';
 if(x.type==='hotspot')return 'Markierung bei '+a[0]+' % / '+a[1]+' %';
 if(x.type==='mark')return a.map(i=>x.options.split(/\s+/)[i]).join(', ');
 if(x.type==='grid')return a.length+' von 100 Feldern';
 if(x.type==='scan')return a.length+' Seite(n)';
 if(x.type==='match'||x.type==='groups')return options(x).map((w,j)=>w.split('|')[0].trim()+' → '+(a[j]||'–')).join('\n');
 return Array.isArray(a)?a.join(' · '):String(a)+(x.unit?' '+x.unit:'')
}
