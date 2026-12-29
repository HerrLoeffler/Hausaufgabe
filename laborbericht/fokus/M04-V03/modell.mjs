export function run(x){
function I(n){return typeof n==='number'&&n>=0&&n===Math.floor(n)}
const S=['Archiv','Büro','Werkstatt','Kiosk','Bibliothek','Café','Sporthalle','Busdepot','Verein','Hauswart'];
const M=['Markt fällt aus','Bus kommt später','Halle bleibt zu','Probe startet heute','Fest beginnt früher','Brücke bleibt offen'];
function B(seed){seed=seed>>>0;const u=seed%S.length,v=(seed*3+1)%S.length,w=(seed*5+2)%S.length;const a=S[u],b=S[v===u?(v+1)%S.length:v],c=S[w===u||w===v?(w+2)%S.length:w];const msg=M[seed%M.length];const L='Linke Meldung zu „'+msg+'“',R='Rechte Meldung zu „'+msg+'“';const edges=[{f:a,t:'H',lab:a+' → Schwarzes Brett',side:0},{f:'H',t:'L',lab:'Schwarzes Brett → '+L,side:1},{f:'H',t:'R',lab:'Schwarzes Brett → '+R,side:2},{f:b,t:'L',lab:b+' → '+L,side:3},{f:b,t:'R',lab:b+' → '+R,side:4}];
let order=[0,1,2,3,4];for(let i=0;i<5;i++){const j=(seed+i*2)%5,t=order[i];order[i]=order[j];order[j]=t}
const good=order.indexOf(3)===-1?0:order.indexOf(3);const alt=order.indexOf(4)===-1?0:order.indexOf(4);return{a,b,c,msg,L,R,edges,order,good,alt}}
function roots(g,rev){const on=g.edges.map((_,i)=>i!==rev);const src=[g.a,g.b,g.c];
function reach(s,t,seen){if(s===t)return 1;seen=seen||{};if(seen[s])return 0;seen[s]=1;for(let i=0;i<g.edges.length;i++){const e=g.edges[i];if(on[i]&&e.f===s&&reach(e.t,t,Object.assign({},seen)))return 1}return 0}
const L=[],R=[];for(let i=0;i<src.length;i++){if(reach(src[i],'L',{}))L.push(src[i]);if(reach(src[i],'R',{}))R.push(src[i])}return{L,R}}
function kind(g,rev){const e=g.edges[rev],r=roots(g,rev),same=r.L.length&&r.R.length&&r.L.join('|')===r.R.join('|'),diff=r.L.length&&r.R.length&&!same;return{e,r,same,diff,full:e.side===3&&diff,part:(e.side===0||e.side===1||e.side===2||e.side===4)&&!diff}}
function fmt(a){return a.length?a.join(' / '):'keine'}
function st(seed,actions){const g=B(seed);let rev=-1,bad=0,done=0;if(!Array.isArray(actions))bad=1;else for(let i=0;i<actions.length;i++){
const act=actions[i];if(done){bad=1;break}if(!I(act)){bad=1;break}if(i===0){if(act<0||act>=g.order.length){bad=1;break}rev=g.order[act]}else if(i===1){if(act<0||act>=2){bad=1;break}done=1}else{bad=1;break}}
let prompt='',material='',choices=[],score=0;
if(rev<0){prompt='Widerrufe genau einen Weitergabeschritt. Entscheide danach, ob die zwei Meldungen noch unabhängig belegt sind oder nur dieselbe Quelle doppelt zählen.';material='Zwei Meldungen melden: '+g.msg+'. Das Schwarze Brett gibt beide weiter. Zusätzlich gibt es direkte Hinweise von '+g.b+'.';choices=g.order.map(i=>g.edges[i].lab)}
else if(!done){const k=kind(g,rev);prompt='Folgere aus der veränderten Kette.';material='Widerrufen: '+g.edges[rev].lab+'. Übrig links: '+fmt(k.r.L)+'. Übrig rechts: '+fmt(k.r.R)+'.';choices=['Unabhängig belegt','Nur dieselbe Herkunft oder zu schwach']}
else{const k=kind(g,rev),pick=actions[1];prompt='Abgeschlossen.';material='Übrig links: '+fmt(k.r.L)+'. Übrig rechts: '+fmt(k.r.R)+'.';score=pick===0?(k.full?2:0):(k.full?0:1)}
if(bad)score=0;return{prompt,material,choices,score,g}}
if(!x||typeof x!=='object')return{prompt:'Ungültig.',material:'Eingaben fehlen.',choices:[],score:0};
const seed=I(x.seed)?x.seed:0,op=x.op;
if(op==='play'){const s=st(seed,x.actions);return{prompt:s.prompt,material:s.material,choices:s.choices,score:s.score}}
if(op==='cases'){const g=B(seed),sol=[g.good,0],alt=[g.alt,1],partial=[g.order.indexOf(0),1],wrong=[g.order.indexOf(0),0];return{solution:sol,alternative:alt,partial:partial,wrong:wrong}}
return{prompt:'Unbekannter Auftrag.',material:'Nur play oder cases.',choices:[],score:0}
}
