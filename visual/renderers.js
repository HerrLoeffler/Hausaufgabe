/* Safe DOM/SVG rendering. Geometry comes from constrained task data, never AI markup. */
(function(){
'use strict';
const C=window.GC2;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=C.num;
let mountSequence=0;
// Input precision is independent of displayed major grid lines. Both are bounded.
function coordinateTicks(min,max,step){const n=Math.round((max-min)/step);if(!Number.isFinite(n)||n<1||n>10000||!(step>0))return [];const raw=(max-min)/20,power=10**Math.floor(Math.log10(raw)),scaled=raw/power,nice=(scaled<=1?1:scaled<=2?2:scaled<=5?5:10)*power,stride=Math.max(1,Math.ceil(nice/step-1e-9)),values=[];for(let i=0;i<=n;i+=stride)values.push(min+i*step);if(Math.abs(values[values.length-1]-max)>1e-8)values.push(max);if(min<0&&max>0&&!values.some(v=>Math.abs(v)<1e-8))values.push(0);return values.sort((a,b)=>a-b);}
function mount(host,q,initial,options={}){
 let answer=initial==null?null:C.clone(initial),selected=null,activePoint=0,activeEnd='start',drag=null;
 const markerId='gc-visual-arrow-'+(++mountSequence);
 const instrument={x:-75,y:-20,rotation:-15};
 const readOnly=()=>!!options.readOnly;
 const visualName=q=>C.scenes[q.spec.scene]?.name||C.names[q.format];
 const disabled=()=>readOnly()?'disabled':'';
 const selectedClass=ok=>ok?' selected':'';
 const arr=()=>Array.isArray(answer)?answer:[];
 const obj=()=>answer&&typeof answer==='object'&&!Array.isArray(answer)?answer:{};
 function emit(a,redraw=true){if(readOnly())return;answer=C.clone(a);if(redraw)draw();options.onAnswer?.(C.clone(answer));}
 function button(label,attrs='',on=false){return `<button type="button" class="answer-button${selectedClass(on)}" ${attrs} ${disabled()} aria-pressed="${on}">${esc(label)}</button>`;}
function svgStart(label,view='0 0 720 370'){return `<svg class="diagram" viewBox="${view}" xmlns="http://www.w3.org/2000/svg" aria-label="${esc(label)}">`;}
function sceneRegion(q,id,body,bounds){const hot=q.format==='hotspot';return `<g ${hot?`data-hit="${id}" role="button" tabindex="${readOnly()?'-1':'0'}" aria-label="Bereich ${id.slice(1)} auswählen" aria-pressed="false" class="scene-hit"`:''}>${body}${hot?`<rect class="selection-outline" x="${bounds[0]}" y="${bounds[1]}" width="${bounds[2]}" height="${bounds[3]}" rx="9"/>`:''}</g>`;}
function slot(id,i,x,y,w=165){return `<g class="slot" data-slot="${id}" role="button" tabindex="${readOnly()?'-1':'0'}" aria-label="Feld ${i+1}: Begriff zuordnen"><rect x="${x}" y="${y}" width="${w}" height="44" rx="8"/><text x="${x+w/2}" y="${y+27}" text-anchor="middle" class="slot-text">${i+1} · Begriff wählen</text></g>`;}
function slotText(el,label){
 const text=el.querySelector('text'),rect=el.querySelector('rect'),width=Number(rect.getAttribute('width'))-14;
 const x=Number(text.getAttribute('x')),centerY=Number(rect.getAttribute('y'))+22;
 const words=String(label).trim().split(/\s+/).filter(Boolean);
 const style=getComputedStyle(text),measure=document.createElement('canvas').getContext('2d')||{measureText:value=>({width:String(value).length*8})};
 let lines=[],fontSize=14;
 const fits=value=>measure.measureText(value).width<=width;
 for(const size of [14,13,12,11]){
  fontSize=size;text.style.fontSize=`${size}px`;measure.font=`${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`;lines=[];let line='';
  for(const word of words){
   const candidate=line?`${line} ${word}`:word;
   if(fits(candidate)){line=candidate;continue;}
   if(line){lines.push(line);line='';}
   if(fits(word)){line=word;continue;}
   for(const char of [...word]){
    if(line&&!fits(line+char)){lines.push(line);line='';}
    line+=char;
   }
  }
  if(line)lines.push(line);
  if(lines.length<=3)break;
 }
 if(lines.length>3){
  const visible=lines.slice(0,2),remaining=lines.slice(2).join(' ');let last=remaining;
  while(last&&!fits(last+'…'))last=last.slice(0,-1);
  lines=[...visible,last+'…'];
 }
 const step=fontSize+1,firstY=centerY-(lines.length-1)*step/2;
 text.textContent='';text.setAttribute('dominant-baseline','middle');
 lines.forEach((line,i)=>{const part=document.createElementNS('http://www.w3.org/2000/svg','tspan');part.setAttribute('x',String(x));part.setAttribute('y',String(firstY+i*step));part.textContent=line;text.append(part);});
}
function renderScene(q){
 const scene=q.spec.scene,labeling=q.format==='labeling';let html=svgStart(visualName(q),scene==='plant'?'0 0 720 430':'0 0 720 370');
 if(scene==='plant'){
  html+='<rect x="224" y="8" width="272" height="408" rx="18" fill="#e6eddf"/><image href="/visual/assets/cosmos-botanical-v1.png" x="224" y="8" width="272" height="408" preserveAspectRatio="xMidYMid meet"/>';
  const regions=[['r1',[286,16,164,104]],['r2',[355,133,18,172]],['r3',[385,198,86,60]],['r4',[292,309,151,102]]];
  regions.forEach(([id,b])=>{html+=sceneRegion(q,id,`<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" fill="transparent"/>`,b);});
  if(labeling){
   html+='<g fill="none" stroke="#8195a4" stroke-width="1.5"><path d="M413 65H524"/><path d="M363 176H210V176H196"/><path d="M443 223H524"/><path d="M313 353H196"/></g><g fill="#fff" stroke="#708698"><circle cx="413" cy="65" r="3"/><circle cx="363" cy="176" r="3"/><circle cx="443" cy="223" r="3"/><circle cx="313" cy="353" r="3"/></g>';
   html+=slot('r1',0,524,43,170)+slot('r2',1,26,154,170)+slot('r3',2,524,201,170)+slot('r4',3,26,331,170);
  }
 }else if(scene==='sentence'){
  html+='<text x="360" y="62" text-anchor="middle" fill="#6d7e93" font-size="15">Ein Satz · vier Satzbausteine</text>';
  const words=['Am Morgen','fährt','der Bus','zur Schule.'];
  words.forEach((word,i)=>{
   const x=18+i*175;
   html+=sceneRegion(q,'r'+(i+1),`<rect x="${x}" y="112" width="158" height="75" rx="12" fill="${i%2?'#eff3fa':'#e8eff8'}" stroke="#c9d5e6"/><text x="${x+79}" y="156" text-anchor="middle" font-size="20" fill="#2f4766" font-weight="600">${word}</text>`,[x-1,111,160,77]);
   if(labeling){html+=`<path d="M${x+79} 191V245" stroke="#92a6c1" stroke-width="1.4"/>`+slot('r'+(i+1),i,x,245,158);}
  });
 }else{
  html+='<rect x="58" y="20" width="345" height="330" rx="8" fill="white" stroke="#cbd6e3"/><text x="230" y="48" text-anchor="middle" font-size="19" font-weight="700" fill="#415369">SCHUL-SHOP</text><text x="230" y="70" text-anchor="middle" font-size="11" fill="#8a95a4">FIKTIVER MUSTERBELEG · KEINE RECHNUNG</text>';
  const rows=[['20.10.2026 · 10:35',100],['2 × Heft A5             3,00 €',163],['SUMME                    3,00 €',226],['Zahlung: BAR',290]];
  rows.forEach(([text,y],i)=>{
   html+=sceneRegion(q,'r'+(i+1),`<rect x="77" y="${y-23}" width="307" height="42" rx="5" fill="${i===2?'#e9eff8':'#f7f9fb'}"/><text x="90" y="${y+3}" fill="#394d68" font-size="17" ${i===2?'font-weight="700"':''}>${esc(text)}</text>`,[76,y-24,309,44]);
   if(labeling){html+=`<path d="M385 ${y-2}H476" stroke="#8ca3bd"/>`+slot('r'+(i+1),i,477,y-24,200);}
  });
 }
 return html+'</svg>';
}
function renderAngle(q){
 const cx=350,cy=315,r=238,deg=q.spec.degrees,rad=deg*Math.PI/180;
 let html=svgStart('Winkel α mit verschiebbarem und drehbarem Winkelmesser','0 0 720 365');
 html+=`<g data-instrument="protractor" role="group" tabindex="${readOnly()?-1:0}" aria-label="Winkelmesser verschieben: Pfeiltasten; drehen: Umschalt und Pfeiltasten" transform="translate(${instrument.x} ${instrument.y}) rotate(${instrument.rotation} ${cx} ${cy})"><path d="M${cx-r} ${cy}A${r} ${r} 0 0 1 ${cx+r} ${cy}Z" fill="#e8f1fa" fill-opacity=".55" stroke="#a8bdd5" stroke-width="1.4"/><path d="M${cx-183} ${cy}A183 183 0 0 1 ${cx+183} ${cy}" fill="none" stroke="#c0cfdf"/>`;
 for(let d=0;d<=180;d++){
  const a=d*Math.PI/180,big=d%10===0,medium=d%5===0,inner=r-(big?20:medium?13:7);
  html+=`<line x1="${cx+inner*Math.cos(a)}" y1="${cy-inner*Math.sin(a)}" x2="${cx+r*Math.cos(a)}" y2="${cy-r*Math.sin(a)}" stroke="${big?'#5b7595':'#9db1c9'}" stroke-width="${big?1.5:1}"/>`;
  if(big){const tr=r-36;html+=`<text x="${cx+tr*Math.cos(a)}" y="${cy-tr*Math.sin(a)+5}" text-anchor="middle" font-size="14" fill="#506f93">${d}</text>`;}
 }
 html+=`<line x1="${cx-15}" y1="${cy}" x2="${cx+15}" y2="${cy}" stroke="#7d96b4"/><line x1="${cx}" y1="${cy-15}" x2="${cx}" y2="${cy+12}" stroke="#7d96b4"/><circle data-protractor-mode="rotate" cx="${cx+r-8}" cy="${cy-8}" r="46" fill="transparent"/><circle pointer-events="none" cx="${cx+r-8}" cy="${cy-8}" r="17" fill="#fff" stroke="#285ac9" stroke-width="2"/><text x="${cx+r-8}" y="${cy-3}" text-anchor="middle" fill="#285ac9" font-size="16" pointer-events="none">↻</text><text x="350" y="149" text-anchor="middle" font-size="11" fill="#8aa0bb">WINKELMESSER</text></g>`;
 html+=`<path d="M${cx+57} ${cy}A57 57 0 0 0 ${cx+57*Math.cos(rad)} ${cy-57*Math.sin(rad)}" fill="none" stroke="#d39a57" stroke-width="2"/>`;
 html+=`<line x1="${cx}" y1="${cy}" x2="658" y2="${cy}" stroke="#253e61" stroke-width="3"/><line x1="${cx}" y1="${cy}" x2="${cx+281*Math.cos(rad)}" y2="${cy-281*Math.sin(rad)}" stroke="#253e61" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="4" fill="#253e61"/><text x="${cx+82*Math.cos(rad/2)}" y="${cy-82*Math.sin(rad/2)+5}" font-size="23" fill="#a17135" text-anchor="middle">α</text><text x="${cx-4}" y="${cy+30}" fill="#6f8096" font-size="13">S</text>`;
 return html+'</svg>'+`<div class="answer-tools instrument-controls"><p>Verschiebe den Winkelmesser direkt im Bild. Drehe ihn am runden Griff. Tastatur: Pfeiltasten zum Verschieben, Umschalt + Pfeiltasten zum Drehen. Lies α selbst ab.</p></div>`;
}
 function scale(){const s=q.spec,steps=Math.round((s.max-s.min)/s.step),px=v=>75+(v-s.min)/(s.max-s.min)*570;const clock=String(s.unit).trim().toLowerCase()==='uhr'&&s.min>=0&&s.max<=24&&Math.abs(s.step*60-Math.round(s.step*60))<1e-6;const label=v=>clock?String(Math.floor(Math.round(v*60)/60)).padStart(2,'0')+':'+String(Math.round(v*60)%60).padStart(2,'0'):num(v);const current=C.numeric(q.format==='range'?obj()[activeEnd]:answer);let h=svgStart('Beschriftete Skala','0 0 720 300');
 h+=`<g data-surface="scale" role="slider" tabindex="${readOnly()?-1:0}" aria-label="Position auf der Skala; Pfeiltasten verändern die Markierung" aria-valuemin="${s.min}" aria-valuemax="${s.max}" aria-valuenow="${current??s.min}" aria-valuetext="${current===null?'Noch keine Markierung':label(current)}"><rect x="45" y="35" width="630" height="235" fill="transparent"/><line x1="60" x2="660" y1="180" y2="180" stroke="#6a7e98" stroke-width="2"/>`;
 for(let i=0;i<=steps;i++){const v=s.min+i*s.step,x=px(v),major=Math.abs((v-s.min)/s.majorStep-Math.round((v-s.min)/s.majorStep))<1e-6;h+=`<line x1="${x}" x2="${x}" y1="${180-(major?14:7)}" y2="${180+(major?14:7)}" stroke="#7f92ac"/>`;if(major||i===steps)h+=`<text x="${x}" y="227" text-anchor="middle" fill="#405777" font-size="16">${label(v)}</text>`;}
 const points=q.format==='range'?[obj().start,obj().end]:[answer];if(q.format==='range'&&points.every(v=>C.numeric(v)!==null)){h+=`<line x1="${px(points[0])}" x2="${px(points[1])}" y1="180" y2="180" stroke="#285ac9" stroke-width="7"/>`;}
 points.forEach((v,i)=>{if(C.numeric(v)!==null){const x=px(C.numeric(v));h+=`<line x1="${x}" x2="${x}" y1="118" y2="194" stroke="#285ac9" stroke-width="2"/><circle cx="${x}" cy="180" r="8" fill="#285ac9" stroke="white" stroke-width="2"/><text x="${x}" y="98" text-anchor="middle" font-size="13" fill="#285ac9">${q.format==='range'?(i?'Ende':'Anfang'):'Deine Markierung'}</text>`;}});
 h+='</g>';if(s.unit)h+=`<text x="680" y="260" text-anchor="end" fill="#6a7e98">${esc(s.unit)}</text>`;h+='</svg>';if(q.format==='range')h+=`<div class="answer-tools">${button('Anfang setzen','data-end="start"',activeEnd==='start')}${button('Ende setzen','data-end="end"',activeEnd==='end')}</div>`;return h;
 }
 function chart(){const s=q.spec,px=i=>100+(i+.5)*540/s.categories.length,w=Math.min(80,400/s.categories.length),py=v=>300-(v-s.min)/(s.max-s.min)*220;let h=`<div class="measure-table">${s.categories.map(c=>`<div class="measure-cell"><span>${esc(c.label)}</span><strong>${num(c.value)} ${esc(s.unit)}</strong></div>`).join('')}</div>`+svgStart('Säulendiagramm mit veränderbaren Säulen','0 0 720 365');const n=Math.round((s.max-s.min)/s.step),labelEvery=Math.max(1,Math.ceil(n/10));
 for(let i=0;i<=n;i++){const v=s.min+i*s.step,y=py(v);h+=`<line x1="85" x2="660" y1="${y}" y2="${y}" stroke="${i?'#e2e9f2':'#7b8da7'}"/>`;if(i%labelEvery===0||i===n)h+=`<text x="70" y="${y+4}" text-anchor="end" fill="#5e7292" font-size="13">${num(v)}</text>`;}
 h+=`<text x="70" y="50" text-anchor="end" fill="#5e7292">${esc(s.unit)}</text>`;
 s.categories.forEach((c,i)=>{const v=C.numeric(obj()[c.id])??s.min,x=px(i)-w/2;h+=`<g data-bar="${esc(c.id)}" role="slider" tabindex="${readOnly()?-1:0}" aria-label="${esc(c.label)}: Höhe einstellen" aria-valuemin="${s.min}" aria-valuemax="${s.max}" aria-valuenow="${v}"><rect x="${x}" y="80" width="${w}" height="220" fill="#f0f4fa" stroke="#cad5e5" stroke-dasharray="4 3"/><rect x="${x}" y="${py(v)}" width="${w}" height="${300-py(v)}" fill="#6389c3"/><path d="M${x} ${py(v)}h${w}" stroke="#285ac9" stroke-width="4"/><text x="${px(i)}" y="330" text-anchor="middle" fill="#435b7d" font-size="13">${esc(c.label)}</text></g>`;});
 h+='</svg><p class="renderer-status">Ziehe die Säulen auf die passende Höhe. Tastatur: Säule auswählen und Pfeiltasten verwenden.</p>';return h;
 }
 function connections(){const s=q.spec;let h=svgStart('Beziehungen zwischen den Elementen','0 0 720 360');h+=`<defs><marker id="${markerId}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#285ac9"/></marker></defs>`;
 arr().forEach((e,i)=>{const a=s.nodes.find(n=>n.id===e[0]),b=s.nodes.find(n=>n.id===e[1]);if(!a||!b)return;const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,ox=dx/len*32,oy=dy/len*32;h+=`<g data-edge="${i}" tabindex="${readOnly()?-1:0}" role="button" aria-label="Verbindung ${esc(a.label)} nach ${esc(b.label)} entfernen"><path d="M${a.x+ox} ${a.y+oy}L${b.x-ox} ${b.y-oy}" stroke="transparent" stroke-width="18"/><path d="M${a.x+ox} ${a.y+oy}L${b.x-ox} ${b.y-oy}" stroke="#285ac9" stroke-width="3" ${s.directed?`marker-end="url(#${markerId})"`:''}/></g>`;});
 s.nodes.forEach(n=>{h+=`<g data-node="${esc(n.id)}" tabindex="${readOnly()?-1:0}" role="button" aria-label="${esc(n.label)} auswählen" aria-pressed="${selected===n.id}"><circle cx="${n.x}" cy="${n.y}" r="29" fill="${selected===n.id?'#285ac9':'#eaf0fa'}" stroke="#7695c2" stroke-width="2"/><text x="${n.x}" y="${n.y+6}" text-anchor="middle" fill="${selected===n.id?'white':'#355477'}" font-size="20">${s.nodes.indexOf(n)+1}</text><text x="${n.x}" y="${n.y+51}" text-anchor="middle" fill="#355477" font-size="15">${esc((n.shortLabel||n.label).length<=Math.min(12,Math.floor(Math.min(n.x,720-n.x)*2/15))?(n.shortLabel||n.label):(n.shortLabel||"Begriff "+(s.nodes.indexOf(n)+1)))}</text></g>`;});return h+'</svg>'+`<div class="node-legend" role="group" aria-label="Beschriftungen vollständig lesen und auswählen">${s.nodes.map((n,i)=>button((n.shortLabel||(i+1))+" · "+n.label,`data-node="${esc(n.id)}"`,selected===n.id)).join('')}</div><div class="answer-tools"><span class="muted">${selected?'Start gewählt. Wähle jetzt das Ziel.':s.directed?'Anfang → Ziel antippen.':'Zwei zusammengehörige Elemente antippen.'}</span></div><div class="edge-list">${arr().map((e,i)=>button(s.nodes.find(n=>n.id===e[0])?.label+(s.directed?' → ':' — ')+s.nodes.find(n=>n.id===e[1])?.label+' ×',`data-edge="${i}"`)).join('')}</div>`;
 }
 function coordinate(){const s=q.spec,px=v=>95+(v-s.minX)/(s.maxX-s.minX)*530,py=v=>335-(v-s.minY)/(s.maxY-s.minY)*280;let h=svgStart('Koordinatensystem','0 0 720 400');h+=`<g data-surface="coordinate" role="group" tabindex="${readOnly()?-1:0}" aria-label="Koordinatenraster: gewählten Punkt mit Pfeiltasten verschieben"><rect x="65" y="25" width="590" height="340" fill="transparent"/>`;
 for(const x of coordinateTicks(s.minX,s.maxX,s.step)){h+=`<line x1="${px(x)}" x2="${px(x)}" y1="55" y2="335" stroke="${Math.abs(x)<1e-8?'#546b8b':'#dbe4ef'}"/><text x="${px(x)}" y="359" text-anchor="middle" font-size="12" fill="#536b8b">${num(x)}</text>`;}for(const y of coordinateTicks(s.minY,s.maxY,s.step)){h+=`<line x1="95" x2="625" y1="${py(y)}" y2="${py(y)}" stroke="${Math.abs(y)<1e-8?'#546b8b':'#dbe4ef'}"/><text x="78" y="${py(y)+4}" text-anchor="end" font-size="12" fill="#536b8b">${num(y)}</text>`;}
 const points=arr();if(s.mode==='segment'&&points.length===2&&points.every(p=>C.numeric(p?.x)!==null&&C.numeric(p?.y)!==null)){h+=`<line x1="${px(points[0].x)}" y1="${py(points[0].y)}" x2="${px(points[1].x)}" y2="${py(points[1].y)}" stroke="#285ac9" stroke-width="3"/>`;}
 points.forEach((p,i)=>{if(C.numeric(p?.x)!==null&&C.numeric(p?.y)!==null)h+=`<circle cx="${px(p.x)}" cy="${py(p.y)}" data-point-marker="${i}" r="7" fill="${i===1?'#c97725':'#285ac9'}" stroke="white" stroke-width="2"/><text x="${px(p.x)+11}" y="${py(p.y)-10}" font-size="15" fill="${i===1?'#c97725':'#285ac9'}">${esc(s.labels[i])}</text>`;});h+='</g><text x="650" y="360" fill="#536b8b">x</text><text x="78" y="40" fill="#536b8b">y</text></svg>';
 h+='<p class="renderer-status">Punkt wählen und im Raster setzen. Tastatur: Raster fokussieren und Pfeiltasten verwenden. Alternativ Koordinaten eingeben.</p>';h+=`<div class="answer-tools">${s.labels.map((l,i)=>button(l+' setzen',`data-point="${i}"`,activePoint===i)).join('')}</div><div class="coordinate-inputs">${s.labels.map((l,i)=>`<div class="point-input"><b>${esc(l)}</b>${['x','y'].map(axis=>`<label class="field">${axis}<input data-coord="${i}" data-axis="${axis}" aria-label="${esc(l)} ${axis}" type="number" min="${axis==='x'?s.minX:s.minY}" max="${axis==='x'?s.maxX:s.maxY}" step="${s.step}" value="${esc(points[i]?.[axis]??'')}" ${disabled()}></label>`).join('')}</div>`).join('')}</div>`;return h;
 }
 function timeline(){const s=q.spec,px=v=>75+(v-s.min)/(s.max-s.min)*570;let h='<p class="renderer-status">Ereignis auswählen, dann ein Jahr antippen. Eine Zuordnung ohne gewähltes Ereignis antippen, um sie zu entfernen.</p><div class="chiptray timeline-events">'+s.events.map(e=>`<button type="button" class="chip${selectedClass(selected===e.id)}${Object.values(obj()).includes(e.id)?' used':''}" data-timeline-event="${esc(e.id)}" draggable="${!readOnly()}" aria-pressed="${selected===e.id}" ${disabled()}>${esc(e.text)}</button>`).join('')+'</div>';
 h+=svgStart('Zeitachse mit maßstabsgetreuen Abständen','0 0 720 210')+`<path d="M75 105H655L647 100M655 105L647 110" fill="none" stroke="#6a7e98" stroke-width="2"/><text x="75" y="190" fill="#61718a" font-size="13">${num(s.min)}</text><text x="645" y="190" text-anchor="end" fill="#61718a" font-size="13">${num(s.max)} · ${esc(s.unit)}</text>`;
 s.ticks.forEach((t,i)=>{const x=px(t.value),e=s.events.find(e=>e.id===obj()[t.id]),y=i%2?150:55;h+=`<g class="timeline-tick${e?' filled':''}" data-timeline-tick="${esc(t.id)}" data-axis-position="${x}" role="button" tabindex="${readOnly()?-1:0}" aria-label="${esc(t.label)}: ${esc(e?e.text+', zum Entfernen antippen':'Ereignis zuordnen')}"><title>${esc(t.label)}: ${esc(e?.text||'Noch nicht zugeordnet')}</title><rect x="${x-20}" y="${y-27}" width="40" height="${Math.abs(105-y)+55}" fill="transparent"/><path d="M${x} ${y}V105" stroke="#9aadc3"/><circle cx="${x}" cy="105" r="${e?9:6}" fill="${e?'#285ac9':'#fff'}" stroke="#285ac9" stroke-width="2"/><text x="${x}" y="${y}" text-anchor="middle" fill="#354e70" font-size="15">${esc(t.label)}</text></g>`;});
 h+='</svg><div class="timeline-assignments">'+s.ticks.map(t=>`<button type="button" class="answer-button${selectedClass(!!obj()[t.id])}" data-timeline-slot="${esc(t.id)}" ${disabled()}><b>${esc(t.label)}</b><span>${esc(s.events.find(e=>e.id===obj()[t.id])?.text||'Ereignis zuordnen')}</span>${obj()[t.id]?'<span aria-hidden="true">×</span>':''}</button>`).join('')+'</div>';return h;
 }
 function sequenceOrder(){return arr().length===q.spec.items.length&&new Set(arr()).size===arr().length&&arr().every(id=>q.spec.items.some(i=>i.id===id))?arr():q.spec.items.map(i=>i.id);}
 function sequence(){const order=sequenceOrder();return '<p class="renderer-status" aria-live="polite">'+(answer===null?'Noch nicht beantwortet. Ordne die Bilder mit den Pfeilen, durch Ziehen oder durch Antippen von zwei Bildern.':readOnly()?'Gespeicherte Reihenfolge.':'Deine Reihenfolge ist gespeichert. Du kannst sie weiter verändern.')+'</p><div class="sequence-cards">'+order.map((id,index)=>{const item=q.spec.items.find(i=>i.id===id);return `<article class="sequence-card${selectedClass(selected===id)}"><button type="button" class="sequence-picture" data-sequence-item="${esc(id)}" draggable="${!readOnly()}" aria-pressed="${selected===id}" aria-label="Bild ${index+1}: ${esc(item.caption)}, zum Tauschen auswählen" ${disabled()}><span class="sequence-position">${index+1}</span>${window.GCSequenceArt?.render(q.spec.family,item.illustration)||''}<span class="sequence-caption">${esc(item.caption)}</span></button><div class="sequence-moves">${[-1,1].map(d=>`<button type="button" class="answer-button" data-sequence-move="${esc(id)}" data-direction="${d}" aria-label="${esc(item.caption)} nach ${d<0?'links':'rechts'} verschieben" ${disabled()} ${index+d<0||index+d>=order.length?'disabled':''}>${d<0?'←':'→'}</button>`).join('')}</div></article>`;}).join('')+'</div>';
 }
 function moveSequence(id,direction){const order=[...sequenceOrder()],from=order.indexOf(id),to=from+direction;if(from<0||to<0||to>=order.length)return;[order[from],order[to]]=[order[to],order[from]];selected=null;emit(order);}
 function swapSequence(id){if(selected&&selected!==id){const order=[...sequenceOrder()],from=order.indexOf(selected),to=order.indexOf(id);if(from>=0&&to>=0){[order[from],order[to]]=[order[to],order[from]];selected=null;emit(order);}}else{selected=selected===id?null:id;draw();}}
 function independentDreisatz(){const s=q.spec;
  const field=(cell,label)=>{if(!cell.input)return `<span class="dreisatz-given">${esc(cell.text)}</span>`;if(cell.control==='operator')return `<select data-table="${esc(cell.id)}" aria-label="${esc(label)}" ${disabled()}><option value="">…</option>${['×','÷','+','-'].map(v=>`<option value="${v}" ${obj()[cell.id]===v?'selected':''}>${v==='-'?'−':v}</option>`).join('')}</select>`;return `<input data-table="${esc(cell.id)}" aria-label="${esc(label)}" inputmode="${cell.control==='operation'?'text':'decimal'}" type="text" autocomplete="off" value="${esc(obj()[cell.id]??'')}" ${disabled()}>`;};
  const values=(r,i)=>`<div class="dreisatz-values" role="group" aria-label="${['Ausgangswerte','Zwischenschritt','Ergebnis'][i]}">${[2,3].map(c=>`<div class="dreisatz-value">${field(s.rows[r][c],s.columns[c]+', '+['Ausgangswert','Zwischenschritt','Ergebnis'][i])}</div>`).join('')}</div>`;
  const arrow=(r,right)=>{const oc=right?4:0,fc=right?5:1,label=(right?'Rechts':'Links')+', '+(r===1?'erster':'zweiter')+' Rechenschritt';return `<div class="dreisatz-side-arrow ${right?'right':'left'}"><svg viewBox="0 0 40 100" aria-hidden="true"><path d="M30 3 C4 20 4 75 30 94 M19 86 L30 94 L30 80"/></svg><div class="dreisatz-calculation" role="group" aria-label="${label}">${field(s.rows[r][oc],label+', Rechenzeichen')}${field(s.rows[r][fc],label+(s.rows[r][fc].control==='operation'?', ganze Rechnung':', Zahl'))}</div></div>`;};
  const arrows=r=>`<div class="dreisatz-arrows">${arrow(r,false)}${arrow(r,true)}</div>`;
  return `<div class="dreisatz-board independent"><div class="dreisatz-headings">${[2,3].map(c=>`<strong class="dreisatz-heading">${esc(s.columns[c])}</strong>`).join('')}</div>${values(0,0)}${arrows(1)}${values(2,1)}${arrows(3)}${values(4,2)}<p class="dreisatz-caption">Rechne in Pfeilrichtung. ${q.maxPoints===s.rows.flat().filter(c=>c.input).length*.5?'Jedes offene Feld: 0,5 Punkte.':num(q.maxPoints)+' Punkte insgesamt.'}</p></div>`;
 }
 function articleTable(){
  const shapes={
   Muschel:'<path fill="#f1aba4" d="M37 73Q6 61 10 34Q18 12 33 23Q44 3 62 22Q84 7 92 34Q95 56 60 73Z"/><path d="M50 72 22 33M50 72 42 21M50 72 64 24M50 72 80 37" fill="none"/>',
   Stein:'<path fill="#a3bdcc" d="M6 57 21 29 60 15 89 38 94 58 63 75 20 72Z"/><path fill="#6c8c9e" d="M6 57 30 49 63 61 89 38 94 58 63 75 20 72Z"/>',
   Blatt:'<path fill="#81c85f" d="M14 73Q3 16 89 10Q85 79 14 73Z"/><path d="M7 81 72 25M31 60 34 31M47 46 69 48" fill="none"/>',
   Blume:'<path fill="none" d="M50 43V91"/>'+Array.from({length:6},(_,i)=>`<circle cx="50" cy="21" r="13" fill="#fbabb1" transform="rotate(${i*60} 50 42)"/>`).join('')+'<circle cx="50" cy="42" r="12" fill="#fdcf67"/>',
   Zweig:'<path fill="none" stroke="#8c542d" stroke-width="8" d="M10 80 84 19M30 62 23 25M60 39 85 51"/><path fill="#87c875" d="M65 36Q59 7 95 8Q95 34 65 36Z"/>'
  };
  shapes.Kiesel=shapes.Stein;
  const rows=q.spec.rows.map(([noun,cell])=>{
   const options=['der','die','das'].map(value=>button(value,`data-signal="${cell.id}" data-mode="${value}" aria-label="${esc(noun.text)} · ${value}"`,obj()[cell.id]===value)).join('');
   return `<tr><th scope="row"><svg viewBox="0 0 100 100" width="60" height="60" stroke="#334d64" stroke-width="3" aria-hidden="true">${shapes[noun.text]}</svg>${esc(noun.text)}</th><td><div class="signal-options">${options}</div></td></tr>`;
  }).join('');
  return '<table class="signal-table article-table"><thead><tr><th scope="col">Fundstück</th><th scope="col">Artikel</th></tr></thead><tbody>'+rows+'</tbody></table><p class="signal-note">Jeder richtige Artikel zählt einen Punkt. Eine leere Zeile gibt keinen Punkt.</p>';
 }
 function signalTable(){
  const parallel=q.spec.circuit==='parallel';
  const sw=(x,y,label)=>`<g transform="translate(${x} ${y})">
    <text stroke="none" fill="#13365a" x="0" y="-35" font-size="24" font-weight="700" text-anchor="middle">${label}</text>
    <path d="M-39 0 29-25"/><circle cx="-39" r="6" fill="white"/><circle cx="39" r="6" fill="white"/></g>`;
  const branches=parallel?
    '<path d="M127 76H190 M268 76H383 M150 76V168H190 M268 168H309V76"/><circle fill="#25476a" cx="150" cy="76" r="5"/><circle fill="#25476a" cx="309" cy="76" r="5"/>'+sw(229,76,'A')+sw(229,168,'B'):
    '<path d="M127 76H132 M210 76H258 M336 76H383"/>'+sw(171,76,'A')+sw(297,76,'B');
  const description='Batterie und Lampe. Die Schalter A und B liegen '+(parallel?'in zwei parallelen Zweigen.':'im selben Zweig hintereinander.');
  const rows=q.spec.rows.map(([label,cell])=>{
   const keys=['an','aus'].map(value=>button(value,`data-signal="${cell.id}" data-mode="${value}" aria-label="${esc(label.text)} · Lampe ${value}"`,obj()[cell.id]===value)).join('');
   return `<tr><th scope="row">${esc(label.text)}</th><td><div class="signal-options">${keys}</div></td></tr>`;
  }).join('');
  return `<section class="signal-layout"><figure>
    <svg role="img" aria-label="${description}" viewBox="0 0 520 254">
     <rect width="520" height="254" rx="18" fill="#edf5fc"/>
     <g fill="none" stroke="#25476a" stroke-linecap="round" stroke-linejoin="round" stroke-width="5">
      <path d="M127 76H61V134 M61 150V219H467V76H445M35 134H87M46 150H76"/>
      ${branches}
      <circle cx="414" cy="76" r="31" fill="#fff"/><path d="m392 54 44 44m-44 0 44-44"/>
     </g>
     <g fill="#25476a" text-anchor="middle" font-size="22" font-weight="600">
      <text x="414" y="140">Lampe</text><text x="35" y="121">+</text><text x="35" y="173">−</text>
     </g>
    </svg>
    <figcaption>Im Plan sind beide Schalter offen.</figcaption>
   </figure><table class="signal-table"><thead><tr><th scope="col">Schalter</th><th scope="col">Lampe</th></tr></thead>
    <tbody>${rows}</tbody></table>
    <p class="signal-note">Alle vier Zeilen zusammen zählen einen Punkt.</p></section>`;
 }
 function compassMap(){
  const pos=['oben','oben rechts','rechts','unten rechts','unten','unten links','links','oben links'];
  const location=(i,r)=>[Math.round(r*Math.sin(i*Math.PI/4)),Math.round(-r*Math.cos(i*Math.PI/4))];
  const islands=q.spec.regions.map((id,i)=>{
   const [x,y]=location(i,138);
   return `<g data-hit="${id}" tabindex="${readOnly()?'-1':'0'}" class="scene-hit" role="button"
     aria-label="Insel ${'KBRFZPLH'[i]}, auf dem Blatt ${pos[i]}" transform="translate(${x} ${y})">
    <circle r="49" fill="transparent"/>
    <path d="M-32 6Q-37-15-17-24Q-12-33 10-28T33-3Q37 19 14 25T-32 6" fill="#ffe1a3" stroke="#7ee4d9" stroke-width="6"/>
    <path d="M-26-8Q-15-26 8-20L23-17L8-10L-12-6Z" fill="#83b94a"/>
    <text y="11" text-anchor="middle" fill="#102f4a" font-size="26" font-weight="800">${'KBRFZPLH'[i]}</text>
    <circle class="selection-outline" r="41"/>
   </g>`;
  }).join('');
  const [nx,ny]=location(q.spec.north,46);
  const beam=q.spec.regions.indexOf(arr()[0]);
  return `<svg class="compass-map" viewBox="0 0 530 390" role="group" aria-label="Acht Inseln. Norden liegt auf dem Blatt ${pos[q.spec.north]}.">
   <rect width="530" height="390" rx="18" fill="#0b435f"/>
   <path d="${Array.from({length:34},(_,i)=>'M'+(13+i*83%489)+' '+(17+i*53%359)+'q6 5 12 0 t12 0').join(' ')}" fill="none" stroke="#4194aa" stroke-width="2"/>
   <g transform="translate(202 195)">
    ${islands}
    ${beam<0?'':`<path d="M0 0L-14-87H14Z" fill="#ffdd8a" transform="rotate(${beam*45})"/>`}
    <ellipse cy="41" rx="43" ry="12" fill="#3ba5a8"/>
    <path d="M-24 40L-13-24H13L24 40Z" fill="#fff"/><path d="M-16-9H16L19 10H-19Z" fill="#ed7355"/>
    <rect x="-13" y="-40" width="26" height="16" fill="#ffca67"/><path d="M-22-40L0-56L22-40ZM-24-24H24" fill="#ec7354" stroke="#112c49" stroke-width="5"/>
   </g>
   <g transform="translate(454 90)"><circle r="66" fill="#092f47" stroke="#529faf" stroke-width="2"/>
    <path d="M0-30L13 19L0 8L-13 19Z" fill="#ffcf65" transform="rotate(${q.spec.north*45})"/>
    <text x="${nx}" y="${ny+8}" fill="#fff" font-weight="800" font-size="25" text-anchor="middle">N</text>
   </g>
  </svg>`;
 }
 function draw(){const active=document.activeElement,focusData=host.contains(active)?Object.entries(active.dataset||{}):[];let h='';const s=q.spec;
 switch(q.format){
 case'timeline':h=timeline();break;
 case'sequence':h=sequence();break;
 case'hotspot':case'labeling':if(s.scene==='compass'){h=compassMap();break;}h=(q.format==='labeling'?`<div class="chiptray">${s.items.map(i=>`<button type="button" class="chip${selectedClass(selected===i.id)}" data-chip="${esc(i.id)}" draggable="${!readOnly()}" ${disabled()} aria-pressed="${selected===i.id}">${esc(i.text)}</button>`).join('')}</div>`:'')+renderScene(q);if(q.format==='labeling')h+=`<div class="slot-list">${s.regions.map((id,i)=>button((i+1)+' · '+(s.items.find(x=>x.id===obj()[id])?.text||'Begriff wählen'),`data-slot="${id}"`,!!obj()[id])).join('')}</div>`;break;
 case'scale':case'range':h=scale();break;
 case'angle':h=renderAngle(q)+`<div class="answer-tools"><label class="field">Dein abgelesener Winkel α<input data-answer-number type="text" inputmode="decimal" autocomplete="off" value="${esc(answer??'')}" placeholder="Messwert in Grad" ${disabled()}></label><span>°</span></div>`;break;
 case'number':h=`<div class="numeric-answer"><label class="field">Deine Antwort${s.unit?' ('+esc(s.unit)+')':''}<input data-answer-number type="text" autocomplete="off" value="${esc(answer??'')}" placeholder="Zahl oder Bruch, z. B. 3/4" ${disabled()}></label></div>`;break;
 case'grid':h=`<div class="grid-area" style="grid-template-columns:repeat(${s.columns},minmax(0,1fr));max-width:${Math.min(600,s.columns*76)}px" role="group" aria-label="${s.rows*s.columns} gleich große Kästchen">${Array.from({length:s.rows*s.columns},(_,i)=>`<button type="button" class="gridcell${selectedClass(arr().includes(i))}" data-cell="${i}" aria-label="Kästchen ${i+1}" aria-pressed="${arr().includes(i)}" ${disabled()}></button>`).join('')}</div><p class="renderer-status">${arr().length} von ${s.rows*s.columns} Kästchen markiert.</p>`;break;
 case'chart':h=chart();break;
 case'connections':h=connections();break;
 case'coordinate':h=coordinate();break;
 case'evidence':h=`<div class="passage" aria-label="Textbelege auswählen">${s.tokens.map((t,i)=>button(t.text,`data-token="${esc(t.id)}"`,arr().includes(t.id))).join('')}</div>`;break;
 case'table':if(s.layout==='article'){h=articleTable();break;}if(s.layout==='signal'){h=signalTable();break;}if(s.layout==='dreisatz'){h=independentDreisatz();break;}h=`<div class="table-scroll"><table class="answer-table"><thead><tr>${s.columns.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${s.rows.map((row,ri)=>`<tr>${row.map((c,ci)=>`<td>${c.input?`<input data-table="${esc(c.id)}" aria-label="Zeile ${ri+1}, ${esc(s.columns[ci])}" type="text" value="${esc(obj()[c.id]??'')}" ${disabled()}>`:esc(c.text)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;break;
 case'correction':h=`<div class="passage">${s.rows.map((r,i)=>button(r.text,`data-error-row="${esc(r.id)}"`,obj().id===r.id)).join('')}</div><div class="answer-tools"><label class="field">Berichtigung<input data-correction-text type="text" value="${esc(obj().text??'')}" placeholder="Richtigen Wert oder Text eintragen" ${disabled()}></label></div>`;break;
 case'single':case'multi':h=`<div class="passage">${s.options.map(o=>button(o.text,`data-option="${esc(o.id)}"`,arr().includes(o.id))).join('')}</div>`;break;
 }
 host.innerHTML=h;
 if(focusData.length){const next=[...host.querySelectorAll('[data-signal],[data-hit],[data-timeline-event],[data-timeline-tick],[data-timeline-slot],[data-sequence-item],[data-sequence-move],[data-cell],[data-chip],[data-slot],[data-token],[data-node],[data-edge],[data-end],[data-point],[data-error-row],[data-coord],[data-chart-input],[data-surface],[data-bar]')].find(el=>focusData.every(([key,value])=>el.dataset[key]===value));next?.focus({preventScroll:true});}
 if(q.format==='hotspot')host.querySelectorAll('[data-hit]').forEach(el=>{const on=arr().includes(el.dataset.hit);el.classList.toggle('is-selected',on);el.setAttribute('aria-pressed',String(on));});
 if(q.format==='labeling')host.querySelectorAll('g[data-slot]').forEach(el=>{const val=obj()[el.dataset.slot],item=s.items.find(x=>x.id===val),index=s.regions.indexOf(el.dataset.slot)+1;el.classList.toggle('filled',!!item);el.setAttribute('aria-label',item?`Feld ${index}: ${item.text}, zum Entfernen antippen`:`Feld ${index}: Begriff zuordnen`);slotText(el,item?item.text:`${index} · Begriff wählen`);});
 }
 function assign(id){if(!selected){const a={...obj()};if(a[id]){delete a[id];emit(a);}else draw();return;}const a={...obj()};for(const k of Object.keys(a))if(a[k]===selected)delete a[k];a[id]=selected;selected=null;emit(a);}
 function click(e){if(readOnly())return;const el=e.target.closest('[data-signal],[data-timeline-event],[data-timeline-tick],[data-timeline-slot],[data-sequence-item],[data-sequence-move],[data-hit],[data-chip],[data-slot],[data-cell],[data-token],[data-option],[data-node],[data-edge],[data-end],[data-point],[data-error-row]');if(!el)return;const d=el.dataset;
 if(d.signal){
  const next={...obj()};
  if(next[d.signal]===d.mode)delete next[d.signal];else next[d.signal]=d.mode;
  emit(next);return;
 }
 if(d.timelineEvent){selected=selected===d.timelineEvent?null:d.timelineEvent;draw();}else if(d.timelineTick||d.timelineSlot)assign(d.timelineTick||d.timelineSlot);else if(d.sequenceMove)moveSequence(d.sequenceMove,Number(d.direction));else if(d.sequenceItem)swapSequence(d.sequenceItem);else if(d.hit)emit(arr().includes(d.hit)?[]:[d.hit]);else if(d.chip){selected=selected===d.chip?null:d.chip;draw();}else if(d.slot)assign(d.slot);else if(d.cell!==undefined){const i=Number(d.cell);emit(arr().includes(i)?arr().filter(x=>x!==i):[...arr(),i]);}else if(d.token)emit(arr().includes(d.token)?arr().filter(x=>x!==d.token):[...arr(),d.token]);else if(d.option)emit(q.format==='single'?[d.option]:arr().includes(d.option)?arr().filter(x=>x!==d.option):[...arr(),d.option]);else if(d.node){if(selected&&selected!==d.node){const pair=[selected,d.node],exists=arr().findIndex(e=>e[0]===pair[0]&&e[1]===pair[1]||!q.spec.directed&&e[0]===pair[1]&&e[1]===pair[0]);selected=null;emit(exists>=0?arr().filter((_,i)=>i!==exists):[...arr(),pair]);}else{selected=selected===d.node?null:d.node;draw();}}else if(d.edge!==undefined)emit(arr().filter((_,i)=>i!==Number(d.edge)));else if(d.end){activeEnd=d.end;draw();}else if(d.point!==undefined){activePoint=Number(d.point);draw();}else if(d.errorRow)emit({...obj(),id:d.errorRow});
 }
 function updateInstrument(){host.querySelector('[data-instrument]')?.setAttribute('transform',`translate(${instrument.x} ${instrument.y}) rotate(${instrument.rotation} 350 315)`);host.querySelectorAll('[data-instrument-axis]').forEach(el=>{el.value=instrument[el.dataset.instrumentAxis];});}
 function numericInput(e){const el=e.target;if(readOnly()||el.tagName!=='INPUT')return;const d=el.dataset;if(d.instrumentAxis){const n=Number(el.value);if(Number.isFinite(n)){instrument[d.instrumentAxis]=Math.max(Number(el.min),Math.min(Number(el.max),n));updateInstrument();}return;}if('answerNumber'in d)emit(el.value,false);else if(d.table)emit({...obj(),[d.table]:el.value},false);else if('correctionText'in d)emit({...obj(),text:el.value},false);else if(d.coord!==undefined)change(e,false);}
 function change(e,redraw=true){const el=e.target,d=el.dataset,s=q.spec;if(readOnly())return;if(d.table){emit({...obj(),[d.table]:el.value},false);}else if(d.chartInput){const n=C.numeric(el.value);emit({...obj(),[d.chartInput]:n===null?null:Math.max(s.min,Math.min(s.max,s.min+Math.round((n-s.min)/s.step)*s.step))});}else if(d.coord!==undefined){const i=Number(d.coord),a=s.labels.map((_,j)=>arr()[j]||{x:null,y:null}),min=d.axis==='x'?s.minX:s.minY,max=d.axis==='x'?s.maxX:s.maxY,n=C.numeric(el.value);a[i]={...a[i],[d.axis]:n===null?null:Math.max(min,Math.min(max,min+Math.round((n-min)/s.step)*s.step))};emit(a,redraw);}}
 function pointer(e){if(readOnly())return;const tool=e.target.closest('[data-instrument]');if(tool){if(drag)return;e.preventDefault();host.setPointerCapture?.(e.pointerId);const box=tool.closest('svg').getBoundingClientRect();const x=(e.clientX-box.left)/box.width*720,y=(e.clientY-box.top)/box.height*365;drag={type:'protractor',pointerId:e.pointerId,mode:e.target.closest('[data-protractor-mode]')?'rotate':'move',box,x,y,initial:{...instrument},startAngle:Math.atan2(y-315-instrument.y,x-350-instrument.x)*180/Math.PI};return;}const target=e.target.closest('[data-surface],[data-bar]');if(!target)return;e.preventDefault();const svg=target.closest('svg'),box=svg.getBoundingClientRect();drag={type:target.dataset.surface||'chart',bar:target.dataset.bar,box};move(e);}
 function move(e){if(!drag||readOnly()||(drag.pointerId!==undefined&&drag.pointerId!==e.pointerId))return;if(drag.type==='protractor'){const x=(e.clientX-drag.box.left)/drag.box.width*720,y=(e.clientY-drag.box.top)/drag.box.height*365;if(drag.mode==='rotate'){const angle=Math.atan2(y-315-instrument.y,x-350-instrument.x)*180/Math.PI;instrument.rotation=Math.round(((drag.initial.rotation+angle-drag.startAngle+540)%360)-180);}else{instrument.x=Math.round(Math.max(-300,Math.min(300,drag.initial.x+x-drag.x)));instrument.y=Math.round(Math.max(-240,Math.min(120,drag.initial.y+y-drag.y)));}updateInstrument();return;}const s=q.spec,x=(e.clientX-drag.box.left)/drag.box.width*720,viewH=drag.type==='coordinate'?400:drag.type==='chart'?365:300,y=(e.clientY-drag.box.top)/drag.box.height*viewH,snap=(v,min,max)=>Number(Math.max(min,Math.min(max,min+Math.round((v-min)/s.step)*s.step)).toFixed(8));
 if(drag.type==='scale'){const v=snap(s.min+(x-75)/570*(s.max-s.min),s.min,s.max);emit(q.format==='range'?{...obj(),[activeEnd]:v}:v);}else if(drag.type==='chart')emit({...obj(),[drag.bar]:snap(s.min+(300-y)/220*(s.max-s.min),s.min,s.max)});else{const a=s.labels.map((_,i)=>arr()[i]||{x:null,y:null});a[activePoint]={x:snap(s.minX+(x-95)/530*(s.maxX-s.minX),s.minX,s.maxX),y:snap(s.minY+(335-y)/280*(s.maxY-s.minY),s.minY,s.maxY)};emit(a);}
 }
 function key(e){if(readOnly())return;if(e.target.matches('[data-surface="coordinate"]')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const s=q.spec,a=s.labels.map((_,i)=>arr()[i]||{x:null,y:null}),p=a[activePoint],axis=['ArrowLeft','ArrowRight'].includes(e.key)?'x':'y',min=axis==='x'?s.minX:s.minY,max=axis==='x'?s.maxX:s.maxY,base=(v,lo,hi)=>C.numeric(v)??Math.max(lo,Math.min(hi,lo+Math.round((0-lo)/s.step)*s.step));a[activePoint]={x:base(p.x,s.minX,s.maxX),y:base(p.y,s.minY,s.maxY)};a[activePoint][axis]=Number(Math.max(min,Math.min(max,a[activePoint][axis]+(['ArrowRight','ArrowUp'].includes(e.key)?s.step:-s.step))).toFixed(8));emit(a);return;}if(e.target.matches('[data-instrument]')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const step=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;if(e.shiftKey)instrument.rotation=Math.max(-180,Math.min(180,instrument.rotation+step));else if(['ArrowLeft','ArrowRight'].includes(e.key))instrument.x=Math.max(-300,Math.min(300,instrument.x+step*5));else instrument.y=Math.max(-240,Math.min(120,instrument.y+step*5));updateInstrument();return;}if(e.target.matches('[data-sequence-item]')&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();moveSequence(e.target.dataset.sequenceItem,e.key==='ArrowLeft'?-1:1);return;}const el=e.target.closest('[role=button],[role=slider]');if(!el)return;if(el.getAttribute('role')==='button'&&el.tagName.toLowerCase()!=='button'&&['Enter',' '].includes(e.key)){e.preventDefault();click({target:el});return;}if(el.getAttribute('role')==='slider'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();const s=q.spec,bar=el.dataset.bar;let v=C.numeric(bar?obj()[bar]:q.format==='range'?obj()[activeEnd]:answer)??s.min;v=e.key==='Home'?s.min:e.key==='End'?s.max:Math.max(s.min,Math.min(s.max,v+(['ArrowUp','ArrowRight'].includes(e.key)?s.step:-s.step)));v=Number(v.toFixed(8));emit(bar?{...obj(),[bar]:v}:q.format==='range'?{...obj(),[activeEnd]:v}:v);host.querySelector(bar?`[data-bar="${bar}"]`:'[data-surface="scale"]')?.focus();}}
 const up=e=>{if(drag?.pointerId!==undefined&&drag.pointerId!==e.pointerId)return;if(host.hasPointerCapture?.(e.pointerId))host.releasePointerCapture(e.pointerId);drag=null;};host.addEventListener('click',click);host.addEventListener('input',numericInput);host.addEventListener('change',change);host.addEventListener('keydown',key);host.addEventListener('pointerdown',pointer);document.addEventListener('pointermove',move);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
 host.addEventListener('dragstart',e=>{if(readOnly()){e.preventDefault();return;}const el=e.target.closest('[data-chip],[data-timeline-event],[data-sequence-item]');if(el){selected=el.dataset.chip||el.dataset.timelineEvent||el.dataset.sequenceItem;e.dataTransfer?.setData('text/plain',selected);}});
 host.addEventListener('dragover',e=>{if(!readOnly()&&e.target.closest('[data-slot],[data-timeline-tick],[data-timeline-slot],[data-sequence-item]'))e.preventDefault();});
 host.addEventListener('drop',e=>{if(readOnly()||!selected)return;const slot=e.target.closest('[data-slot],[data-timeline-tick],[data-timeline-slot]'),card=e.target.closest('[data-sequence-item]');if(slot){e.preventDefault();assign(slot.dataset.slot||slot.dataset.timelineTick||slot.dataset.timelineSlot);}else if(card){e.preventDefault();const order=[...sequenceOrder()],from=order.indexOf(selected),to=order.indexOf(card.dataset.sequenceItem);if(from>=0&&to>=0&&from!==to){order.splice(to,0,order.splice(from,1)[0]);selected=null;emit(order);}}});
 host.addEventListener('dragend',()=>{selected=null;draw();});
 draw();return {destroy(){document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);},getAnswer:()=>C.clone(answer)};
}
window.GCRenderer={mount,esc};
})();
