export function run(x){
function p(a,i){return a[i%a.length]}
const S=['Archiv','Sekretariat','Verein','Werkstatt','Kiosk','Bibliothek','Busfahrer','Chor','Café','Sporthalle','Büro','Marktstand'];
const M=['schwarzes Brett','Chatkanal','Aushang','Zettel','Gruppe','Rundruf'];
const T=['Der Markt fällt aus','Die Brücke bleibt offen','Der Bus kommt später','Die Halle bleibt zu','Das Fest beginnt früher','Die Probe startet heute','Der Termin wechselt','Der Hof bleibt gesperrt'];
const C=['Jetzt unabhängig belegt','Noch keine unabhängige Bestätigung'];
function build(seed){seed=seed>>>0;const side=seed%2;const s0=p(S,seed),s1=p(S,seed*3+1),sx=p(S,seed*5+2),h=p(M,seed*7+3),l=T[(seed+2)%T.length],r=T[(seed*2+5)%T.length];
const e=[
{f:s0,t:h,l:s0+' → '+h},
{f:s1,t:h,l:s1+' → '+h},
{f:h,t:'L',l:h+' → links'},
{f:h,t:'R',l:h+' → rechts'},
{f:sx,t:side?'R':'L',l:sx+' → '+(side?'rechts':'links')}
];
let order=[0,1,2,3,4];for(let i=0;i<5;i++){let j=(seed+i*2+1)%5,t=order[i];order[i]=order[j];order[j]=t}
const pickMsg=seed%2?[1,0]:[0,1], concl=seed%3?[0,1]:[1,0];
return{seed,side,s0,s1,sx,h,l,r,e,order,pickMsg,concl,good:side?3:2};}
function roots(g,rev){const on=[1,1,1,1,1];on[rev]=0;const es=[[0,'H'],[1,'H'],['H','L'],['H','R'],[2,g.side?'R':'L']];
function reach(s,t,seen){if(s===t)return 1;seen=seen||{};if(seen[s])return 0;seen[s]=1;for(let i=0;i<5;i++)if(on[i]&&es[i][0]===s&&reach(es[i][1],t,Object.assign({},seen)))return 1;return 0}
const src=['A','B','X'], map={A:g.s0,B:g.s1,X:g.sx};
const L=[],R=[];for(let i=0;i<3;i++){if(reach(src[i],'L',{}))L.push(map[src[i]]);if(reach(src[i],'R',{}))R.push(map[src[i]])}
return{L,R};}
function st(seed,actions){const g=build(seed);let step=0,rev=-1,first=-1,done=0,bad=0;
for(let i=0;i<actions.length;i++){
const a=actions[i]; if(done){bad=1;break} if(typeof a!=='number'||a!==Math.floor(a)){bad=1;break}
if(step===0){if(a<0||a>=5){bad=1;break} rev=g.order[a]; step=1}
else if(step===1){if(a<0||a>=2){bad=1;break} first=g.pickMsg[a]; step=2}
else {if(a<0||a>=2){bad=1;break} done=1; step=3}
}
let prompt='',material='',choices=[],score=0;
if(step===0){prompt='Widerrufe genau einen Weitergabeschritt.';material='Links: '+g.l+'. Rechts: '+g.r+'. Mitte: '+g.h+'.';choices=g.order.map(i=>g.e[i].l)}
else if(step===1){const r=roots(g,rev);prompt='Welche Meldung prüfst du jetzt zuerst?';material='Widerrufen: '+g.e[rev].l+'. Übrig links: '+(r.L.join(', ')||'keine')+'. Übrig rechts: '+(r.R.join(', ')||'keine')+'.';choices=g.pickMsg.map(i=>i?('Rechtsmeldung zuerst'):('Linksmeldung zuerst'))}
else if(step===2){const r=roots(g,rev),look=first?'Rechts':'Links',a=first?r.R:r.L,b=first?r.L:r.R;prompt='Folgere aus der veränderten Kette.';material=look+' zuerst: '+(a.join(', ')||'keine')+'. Andere Meldung: '+(b.join(', ')||'keine')+'.';choices=g.concl.map(i=>C[i])}
else {const r=roots(g,rev),ans=g.concl[actions[2]],ind=ans===0;score=rev===g.good?(ind?2:0):(!ind?1:0);prompt='Abgeschlossen.';material='Links aus: '+(r.L.join(', ')||'keine')+'. Rechts aus: '+(r.R.join(', ')||'keine')+'.';choices=[]}
if(bad)score=0;return{prompt,material,choices,score,g};}
if(!x||typeof x!=='object'||!Array.isArray(x.actions))return{prompt:'Ungültig.',material:'Eingaben fehlen.',choices:[],score:0};
const seed=typeof x.seed==='number'&&x.seed>=0&&x.seed===Math.floor(x.seed)?x.seed:0;
if(x.op==='play'){const s=st(seed,x.actions);return{prompt:s.prompt,material:s.material,choices:s.choices,score:s.score}} 
if(x.op==='cases'){const g=build(seed),gi=g.order.indexOf(g.good),bi=g.order.indexOf(g.good===2?3:2),ii=g.concl.indexOf(0),ni=g.concl.indexOf(1);return{solution:[gi,0,ii],alternative:[gi,1,ii],partial:[bi,0,ni],wrong:[bi,0,ii]}} 
return{prompt:'Unbekannter Auftrag.',material:'Nur play oder cases.',choices:[],score:0}
}
