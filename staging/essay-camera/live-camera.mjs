// Bright portrait paper on a contrasting table. Only a capture aid, never an OCR confidence score.
const median = values => values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
export function inspect({data,width:w,height:h}) {
  const gray=new Uint8Array(w*h), rim=[], middle=[];
  for(let i=0;i<gray.length;i++){
    const x=i%w,y=Math.floor(i/w);
    const v=gray[i]=(data[4*i]+2*data[4*i+1]+data[4*i+2])>>2;
    if(x<3||x>=w-3||y<3||y>=h-3)rim.push(v);
    if(Math.abs(x-w/2)<w*.14&&Math.abs(y-h/2)<h*.2)middle.push(v);
  }
  const light=median(middle),dark=median(rim);
  if(light<135)return {hint:'Mach mehr Licht und lege das Blatt in die Mitte.'};
  if(light-dark<34)return {hint:'Geh etwas zurück. Zeig alle vier Ecken auf einem dunklen Tisch.'};
  const threshold=(light+dark)/2;
  if(rim.filter(v=>v>threshold).length>rim.length*.018)return {hint:'Geh etwas weiter weg. Zeig alle vier Ecken.'};
  // Locate the four edges on several independent cross sections.
  function bounds(vertical){
    const len=vertical?h:w, cross=vertical?w:h, starts=[],ends=[];
    for(let i=-5;i<=5;i++){
      const offset=Math.round(cross/2+i*Math.min(w,h)*.029);
      const bright=j=>gray[vertical?j*w+offset:offset*w+j]>threshold;
      let a=0,b=len-1;
      while(a<len-2&&!(bright(a)&&bright(a+1)&&bright(a+2)))a++;
      while(b>1&&!(bright(b)&&bright(b-1)&&bright(b-2)))b--;
      starts.push(a);ends.push(b);
    }
    return [median(starts),median(ends)];
  }
  const [l,r]=bounds(false),[t,b]=bounds(true),pw=r-l,ph=b-t;
  if(pw<w*.31||ph<h*.53)return {hint:'Geh näher an das Blatt.'};
  if(pw/ph<.59||pw/ph>.84)return {hint:'Leg ein einzelnes Blatt hochkant hin.'};
  const box=[l,t,r,b],pad=Math.ceil(pw*.055);
  if(Math.min(l,t,w-1-r,h-1-b)<3)return {hint:'Zeig auch den Rand.'};
  // Require continuous paper at the corners, table outside, and contrast across every edge.
  for(let side=0;side<4;side++){
    let misses=0;
    for(let j=0;j<=32;j++){
      const f=.055+j*.89/32;
      const at=d=>gray[Math.round(side<2?t+ph*f:side===2?t+d:b-d)*w+Math.round(side>=2?l+pw*f:side===0?l+d:r-d)];
      const outside=-Math.min(pad,[t,w-1-r,h-1-b,l][side]);
      const inside=Math.max(at(pad),at(pad-3),at(pad+3));
      if(inside<threshold||at(outside)>threshold||inside-at(outside)<26){
        if(j===0||j===32||++misses>2)return {hint:'Halte das Gerät gerade. Lass die Ecken frei.'};
      }
    }
  }
  let ink=0,edges=0,energy=0,shadow=0;
  const signature=Array(192).fill(0);
  for(let y=t+pad;y<b-pad;y++)for(let x=l+pad;x<r-pad;x++){
    const i=y*w+x,v=gray[i],delta=Math.max(0,light-v);
    if(v<threshold)shadow++;
    if(delta>22){
      ink++;
      signature[Math.floor((y-t)*16/ph)*12+Math.floor((x-l)*12/pw)]+=delta;
    }
    const a=Math.abs(4*v-gray[i-1]-gray[i+1]-gray[i-w]-gray[i+w]);
    if(a>14){edges++;energy+=a*a;}
  }
  if(shadow>pw*ph*.36)return {hint:'Nimm die Hand weg und vermeide Schatten.'};
  if(ink<pw*ph*.001||edges<35)return {hint:'Ich sehe kaum Schrift. Prüfe Licht und Abstand.'};
  const score=Math.sqrt(energy/edges);
  if(score<16)return {hint:'Halt kurz still.'};
  return {box,score,signature};
}

export function similar(a,b){
  const dot=(u,v)=>u.reduce((s,x,i)=>s+x*v[i],0);
  return dot(a,b)>.98*Math.sqrt(dot(a,a)*dot(b,b));
}

export function stability(){
  let anchor, count=0,start;
  return (frame,now)=>{
    if(!frame.box){count=0;return 0;}
    if(!count||frame.box.some((x,i)=>Math.abs(x-anchor.box[i])>3)||!similar(frame.signature,anchor.signature)){
      anchor=frame;start=now;count=1;return 1;
    }
    count++;
    return now-start>=850?Math.min(count,6):Math.min(count,5);
  };
}

function element(tag,text){
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  return node;
}

import {gray,quality} from './page-mosaic.mjs';
import {borders,outline,createPage,paint,NX,NY,N,point,inverse} from './sheet-plane.mjs?v=20261228-17';

const VERSION='Scan 17';
// Collect numeric counters only. Never copy DOM text, device labels,
// exception strings, timestamps, identifiers, coordinates or image data.
const reasons=new Map([
  ['covered','verdeckt'],['outside','außerhalb'],['distance','Abstand'],
  ['light','Licht'],['focus','Schärfe'],['detail','Feine Schrift'],['seam','Übergang'],['align','Zuordnung'],
  ['overview','Übersicht'],['paper','Papierrand'],['context','Umgebung'],
  ['steady','Bestätigung'],['motion','Bewegung'],['tracking','Blatt gesucht'],
  ['paused','Kamera pausiert'],['ok','abgeschlossen']
]);
function scanMetrics(){
  let running,elapsed=0,previousId,previousTime,frames=0,frameMs=0;
  let maxCost=0,totalCost=0,checks=0,slow=0,errors=0,pauses=0,lost=0;
  const targetChecks=new Map();
  let lastGain=0,longest=0,lastReason,reason='tracking',lastFix=0;
  const ms=()=>elapsed+(running==null?0:performance.now()-running);
  const integer=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const seconds=t=>(t/1000).toFixed(1)+' s';
  return {
    frame(now,id){
      running??=now;
      // The camera can present frames while JS is busy. Keep that rate
      // distinct from the rate at which the application checks exposures.
      if(Number.isSafeInteger(id)&&id>previousId&&now>previousTime){
        frames+=id-previousId;frameMs+=now-previousTime;
      }
      previousId=id;previousTime=now;
    },
    pause(){elapsed=ms();running=undefined;previousId=undefined;},
    stalled(){pauses++;reason='paused';},
    error(){errors++;},
    sample(cost,page,pose,gain,native,sampled){
      totalCost+=cost;maxCost=Math.max(maxCost,cost);checks++;
      if(native)slow++;
      if(!pose)lost++;
      reason=!pose?'tracking':page.moving?'motion':page.complete?'ok':
        page.targetReason==='ok'?'steady':page.targetReason;
      if(sampled&&page?.target&&!page.moving)
        targetChecks.set(reason,(targetChecks.get(reason)||0)+1);
      if(reason!=='ok'&&reason!=='steady')lastReason=reason;
      const fixed=integer(page?.audit?.targetFixed);
      if(gain||fixed>lastFix){
        const now=ms();
        longest=Math.max(longest,now-lastGain);
        lastGain=now;
      }
      lastFix=fixed;
    },
    report(page,examined,w,h){
      const elapsedMs=ms(),audit=page?.audit||{};
      const label=k=>reasons.get(k)||'offen';
      return [
        'GradeCrew · '+VERSION+' · '+seconds(elapsedMs),
        'Kamera '+integer(w)+' × '+integer(h)+' px',
        'Präsentiert '+(frameMs>0?(frames*1000/frameMs).toFixed(1)+' Bilder/s':'nicht messbar'),
        'Geprüft '+integer(examined)+' · zugeordnet '+integer(page?.registered)+' · volle Auflösung inkl. früher Bilder '+integer(page?.frames),
        'Im Ergebnis '+integer(page?.sources)+' · Ziel verbessert '+integer(audit.targetFixed)+' · Ergebnis geprüft '+integer(audit.outputChecks),
        'Fläche '+(100*integer(page?.progress)/N).toFixed(1)+' % · Schrift offen '+integer(page?.pendingText)+' · '+(page?.complete?'fertig':'in Prüfung'),
        'Zurückgestellte Bereiche wegen Schärfe '+integer(audit.rejectedFocus)+' · Übergang '+integer(audit.rejectedJoin)+' · bewegte Bilder '+integer(audit.rejectedMotion),
        'Prüfungen am Kreis '+([...targetChecks].map(([key,n])=>label(key)+' '+n).join(' · ')||'–'),
        'Aktuell '+label(reason)+' · zuletzt '+(lastReason?label(lastReason):'–'),
        'Letzter Fortschritt '+(lastGain?'vor '+seconds(elapsedMs-lastGain):'ausstehend')+' · längste Wartezeit '+seconds(Math.max(longest,page?.complete?0:elapsedMs-lastGain)),
        'Analyse Ø '+Math.round(totalCost/Math.max(1,checks))+' ms · max. '+Math.round(maxCost)+' ms · Direktbild '+slow,
        'Ohne Position '+lost+' · Kamerapausen '+pauses+' · Lesefehler '+errors
      ].join('\n');
    }
  };
}

function cacheDetails(source,im,cache,now){
  if(cache.length&&now-cache.at(-1).now<160)return;
  const q=quality(im,[4,4,im.width-8,im.height-8]);
  if(q.features<45||q.axes<8)return;
  // Keep the first pair and the most recent pair. Reuse the third canvas
  // instead of allocating another high-resolution surface on every pass.
  const shot=cache.length>=4?cache.splice(2,1)[0].shot:element('canvas');
  if(shot.width!==source.width||shot.height!==source.height){
    shot.width=source.width;shot.height=source.height;
  }
  shot.getContext('2d',{willReadFrequently:true}).drawImage(source,0,0);
  cache.push({shot,im,now});
}

// Focus is a device capability. Do not constantly reset a moving lens, or
// make starting video depend on an optional constraint being accepted.
async function continuousFocus(track){
  try{
    const modes=track.getCapabilities?.().focusMode;
    if(!modes?.includes('continuous')||track.getSettings?.().focusMode==='continuous')return;
    const defaults=track.getConstraints?.()||{};
    await track.applyConstraints({...defaults,advanced:[...(defaults.advanced||[]),{focusMode:'continuous'}]});
  }catch{/* Leave the device's own automatic focus in charge. */}
}

function place([u,v]){
  return ['oben links','oben','oben rechts','links','in der Mitte','rechts','unten links','unten','unten rechts'][Math.floor(v*3)*3+Math.floor(u*3)];
}
// A partial edge is useful guidance, never a registration or a vote.
export function showEdges(ctx,edges,w,h){
  let drawn=false;
  ctx.save();ctx.strokeStyle='#ffae24';ctx.lineWidth=3.4;ctx.lineCap='round';
  for(let i=0;i<4;i++){
    const line=edges.lines[i];
    if(!line)continue;
    const horizontal=i%2===0;
    const first=edges.quad[[0,1,3,0][i]],last=edges.quad[[1,2,2,3][i]];
    const axis=horizontal?0:1;
    const lo=Math.max(0,first?.[axis]??0),hi=Math.min(horizontal?w:h,last?.[axis]??Infinity);
    if(!(hi-lo>=6))continue;
    const at=q=>horizontal?[q,line[0]*q+line[1]]:[line[0]*q+line[1],q];
    ctx.beginPath();ctx.moveTo(...at(lo));ctx.lineTo(...at(hi));ctx.stroke();drawn=true;
  }
  ctx.restore();return drawn;
}
// The ring points at one unfinished piece of writing before empty margins.
// Its centre comes from the same projection as the green paper.
function showTarget(ctx,H,target,w,h,small=false){
  const [x,y]=point(H,...target);
  if(!small&&(x<8||y<8||x>w-8||y>h-8))return;
  ctx.save();
  ctx.beginPath();ctx.arc(x,y,small?8:12,0,Math.PI*2);
  ctx.strokeStyle='#733400';ctx.lineWidth=5;ctx.stroke();
  ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();ctx.restore();
}
// Compare the local scale of two optically verified views. This affects
// instructions only. Neither motion nor a predicted pose can save pixels.
export function zoomPass(prev,H,w,h){
  const inv=inverse(prev);
  if(!inv)return false;
  const x=w/2,y=h/2;
  const sample=(a,b)=>point(H,...point(inv,a,b));
  const [u,v]=sample(x,y),[r,t]=sample(x+50,y),[l,b]=sample(x,y+50);
  const sx=(r-u)/50,sy=(b-v)/50,k=(sx+sy)/2;
  return k>.72&&k<1.42&&Math.abs(k-1)>.012&&Math.abs(sx-sy)<.08&&
    Math.abs(t-v)<5&&Math.abs(l-u)<5&&Math.hypot(u-x,v-y)<12+Math.abs(k-1)*.43*w;
}

// A footprint describes a verified view, never evidence of a match by itself.
// Clip in camera coordinates so perspective does not bias the visible fraction.
export function sheetView(H,w,h){
  const inv=H&&inverse(H);
  if(!inv||!(w>0&&h>0))return;
  const corners=[[0,0],[1,0],[1,1],[0,1]];
  const screen=corners.map(([x,y])=>[x*w,y*h]);
  const valid=(m,q)=>q.every(([x,y])=>(m[6]*x+m[7]*y+m[8])*m[8]>0);
  if(!valid(H,corners)||!valid(inv,screen))return;
  const points=screen.map(p=>point(inv,...p));
  let poly=corners.map(p=>point(H,...p));
  if(![...points,...poly].flat().every(Number.isFinite))return;
  for(const [axis,limit,sign] of [[0,0,1],[0,w,-1],[1,0,1],[1,h,-1]]){
    const clipped=[];
    let a=poly.at(-1);
    for(const b of poly){
      const da=sign*(a[axis]-limit),db=sign*(b[axis]-limit);
      if((da<0)!==(db<0))clipped.push(a.map((x,i)=>x+(b[i]-x)*da/(da-db)));
      if(db>=0)clipped.push(b);
      a=b;
    }
    poly=clipped;
  }
  const twice=poly.reduce((sum,[x,y],i)=>{
    const [u,v]=poly[(i+1)%poly.length];
    return sum+x*v-y*u;
  },0);
  return {points,overlap:Math.min(1,Math.abs(twice)/(2*w*h)),
    inside:points.every(([x,y])=>x>=0&&x<=1&&y>=0&&y<=1)};
}

function viewport(ctx,view){
  if(!view)return;
  const {points}=view;
  ctx.save();ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x*NX,y*NY):ctx.moveTo(x*NX,y*NY));
  ctx.closePath();ctx.strokeStyle='#10273a';ctx.lineWidth=5;ctx.stroke();
  ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.stroke();ctx.restore();
}

export function guideScan(mosaic,H,w,h,fast,stillViews=0){
  if(fast)return 'Halt kurz still. Ich warte auf ein scharfes Bild.';
  if(mosaic.complete)return 'Alles grün. Tippe auf „Fertig“.';
  const target=mosaic.progress&&mosaic.target;
  if(target){
    const [x,y]=point(H,...target);
    if(x<8||y<8||x>w-8||y>h-8)return 'Zeig mir die Stelle '+place(target)+'.';
  }
  if(target&&stillViews>=5&&mosaic.targetDensity>=1.12&&
      ['focus','detail','seam','paper'].includes(mosaic.targetReason))
    return 'Zeig den Kreis mit der Schrift daneben.';
  // Cropped corners are expected on a close pass. They tell us nothing
  // about the lens's minimum focus distance or the target's sharpness.
  switch(target?mosaic.targetReason:mosaic.reason){
    case 'covered':return 'Mach das Blatt frei.';
    case 'outside':return 'Schieb den Kreis in die Mitte.';
    case 'distance':return 'Geh ein Stück näher ran.';
    case 'light':return 'Such einen Platz ohne Schatten und Glanz.';
    case 'detail':return mosaic.targetDensity<1.12?
      'Geh langsam näher an den Kreis.':'Bleib kurz so. Ich prüfe die Schrift.';
    case 'focus':return target?(mosaic.targetDensity<1.12?
      'Geh langsam näher an den Kreis.':'So reicht es. Halt die Kamera ruhig.'):'Halte kurz still.';
    case 'seam':{
      const full=[[0,0],[1,0],[1,1],[0,1]].every(p=>{
        const [u,v]=point(H,...p);
        return u>=0&&u<w&&v>=0&&v<h;
      });
      return full?'Geh langsam und gerade zum Kreis.':'Zeig die Schrift neben dem Kreis.';
    }
    case 'steady':return mosaic.confirming?'Noch kurz so. Ich prüfe ein zweites Bild.':'Halte kurz still.';
    case 'overview':return target&&![[0,0],[1,0],[1,1],[0,1]].every(p=>{
      const [x,y]=point(H,...p);return x>=0&&x<w&&y>=0&&y<h;
    })?'Zeig den Rand neben dem Kreis.':'Zeig das ganze Blatt und halte still.';
    case 'paper':return 'Bleib kurz so. Ich prüfe den Rand.';
    case 'context':return 'Zeig den Kreis und ein paar Wörter.';
    case 'align':return target?'Halte den Kreis und etwas Schrift im Bild.':'Zeig das ganze Blatt.';
    default:return 'Halte kurz still.';
  }
}

export function scanPage({number,previous=[],signal,practice=false,recognition=false}){
  return new Promise((resolve,reject)=>{
    const dialog=element('dialog'),title=element('strong','Seite '+number),
      hint=element('div'),video=element('video'),photo=element('canvas'),probe=element('canvas'),
      bar=element('progress'),actions=element('div'),frame=element('div'),overlay=element('canvas');
    const guide=element('div'),map=element('canvas'),warning=element('div');
    const reviewRing=element('canvas');
    reviewRing.setAttribute('aria-hidden','true');
    reviewRing.dataset.scanReviewTarget='';
    reviewRing.style.cssText='position:absolute;inset:0 auto auto 0;object-fit:contain;display:block;max-width:none;pointer-events:none';
    warning.dataset.scanWarning='';
    warning.hidden=true;
    warning.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:5;border-radius:12px';
    const badge=element('b');
    badge.style.cssText='position:absolute;top:8px;left:50%;transform:translateX(-50%);white-space:nowrap;max-width:96%;padding:5px 12px;border-radius:16px;background:#10273aed;color:white;font:650 14px/1.3 system-ui;box-shadow:0 1px 5px #0005';
    warning.setAttribute('aria-hidden','true');
    warning.append(badge);
    function warn(message=''){
      if(badge.textContent!==message)badge.textContent=message;
      warning.hidden=!message;
    }
    guide.style.cssText='display:flex;align-items:center;gap:12px;min-height:70px';
    map.width=NX;map.height=NY;
    const tiny=map.getContext('2d'),mini=tiny.createImageData(NX,NY);
    const shot=element('canvas'),source=shot.getContext('2d',{willReadFrequently:true});
    const shown=overlay.getContext('2d');
    map.style.cssText='flex:none;width:50px;height:71px;outline:2px solid #ff8300;background:#10273a;border-radius:4px';
    map.setAttribute('aria-hidden','true');map.hidden=true;
    guide.append(map,hint);
    const top=element('div'),count=element('span'),note=element('small');
    dialog.setAttribute('aria-label','Aufsatz scannen');
    dialog.style.cssText='width:min(100vw,760px);max-width:100vw;height:100dvh;max-height:100dvh;box-sizing:border-box;padding:max(10px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom));border:0;border-radius:0;background:#0b1724;color:white;font:16px/1.35 system-ui;text-align:center;overflow:auto;color-scheme:dark';
    top.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;font-size:18px';
    const version=element('em',VERSION);
    version.style.cssText='font:600 13px system-ui;color:#b9cfdf;margin-left:10px';
    title.append(version);
    title.style.color='white';count.style.cssText='font-size:15px;color:#90f2ce;font-weight:650;font-variant-numeric:tabular-nums';
    frame.style.cssText='position:relative;isolation:isolate;background:#060d14;border-radius:12px;overflow:hidden;margin:9px 0';
    hint.style.cssText='font:bold 18px/1.3 system-ui;color:white;margin:10px 0;min-height:2.6em;min-width:0;max-height:none;white-space:normal;overflow:visible;overflow-wrap:anywhere;flex:1;display:block';
    hint.setAttribute('role','status');
    video.defaultMuted=video.muted=video.playsInline=video.autoplay=true;
    video.setAttribute('playsinline','');video.setAttribute('muted','');
    const pictureHeight='clamp(155px,calc(100dvh - 295px),74dvh)';
    const dimensions='width:100%;height:'+pictureHeight+';object-fit:contain;display:block;max-width:none';
    video.style.cssText=photo.style.cssText=dimensions;
    // Both layers come from one exposure. Leave the video playing inline
    // underneath for immediate fallback if the pose or frame is missing.
    const layer=dimensions+';position:absolute;inset:0;pointer-events:none';
    shot.style.cssText=layer+';z-index:3;visibility:hidden';
    shot.setAttribute('aria-hidden','true');shot.dataset.scanExposure='';
    overlay.style.cssText=layer+';z-index:4;opacity:1;visibility:visible';
    overlay.setAttribute('aria-hidden','true');
    bar.max=N;bar.value=0;bar.style.cssText='width:100%;height:9px;display:block;accent-color:#58e6b1';
    bar.setAttribute('aria-label','Gespeicherte Fläche');
    actions.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;gap:8px';
    note.style.cssText='display:block;color:#ccdeea;font:14px/1.35 system-ui;margin-top:8px';
    const live=element('div');
    live.style.cssText='font:600 12px/1.35 system-ui;color:#c5d5e5;margin:5px 0;font-variant-numeric:tabular-nums';
    live.setAttribute('aria-live','off');
    live.dataset.scanStats='';
    const legend=element('div');
    legend.style.cssText='font:600 13px/1.35 system-ui;margin-top:5px';
    for(const [color,label] of [['#ffaf62','○ Fehlt'],['#ffe276','◐ Prüfen'],['#90f2ce','✓ Gesichert']]){
      const item=element('span',label);
      item.style.cssText='display:inline-block;margin:0 6px;color:'+color;
      legend.append(item);
    }
    const info=element('details'),resolution=element('div'),summary=element('summary','Kamera-Info · '+VERSION);
    summary.style.cssText='cursor:pointer;line-height:44px;min-height:44px';
    info.style.cssText='font:13px system-ui;color:#b9cfdf;margin:2px auto 0;overflow-wrap:anywhere';
    const copyState=element('div'),fallback=element('textarea');
    copyState.setAttribute('role','status');
    copyState.style.cssText='margin:5px 0';
    fallback.setAttribute('aria-label','Diagnose zum Kopieren');
    fallback.style.cssText='font:16px/1.45 system-ui;width:100%;box-sizing:border-box;padding:8px;resize:vertical';
    fallback.hidden=true;fallback.readOnly=true;fallback.rows=6;
    const copy=control('Diagnose kopieren',async()=>{
      const generation=serial;
      const report=metrics.report(mosaic,examined,sourceWidth,sourceHeight);
      fallback.hidden=true;fallback.value='';
      copy.disabled=true;
      try{
        await navigator.clipboard.writeText(report);
        if(generation===serial)copyState.textContent='Kopiert. Nur technische Messwerte.';
      }catch{
        if(generation!==serial)return;
        copyState.textContent='Markierte Messwerte gedrückt halten und kopieren.';
        fallback.value=report;fallback.hidden=false;
        fallback.focus();fallback.select();fallback.setSelectionRange(0,report.length);
      }finally{copy.disabled=false;}
    });
    copy.style.marginTop='8px';
    info.append(summary,live,resolution,copy,copyState,fallback);
    // Rotation is useful for guidance during an optical dropout. It does
    // not tell us which line or page is in view. No coordinates, motion
    // samples or permissions enter the page, diagnostics or persistence.
    const rates=window.DeviceMotionEvent;
    const motion=rates||window.DeviceOrientationEvent;
    const eventName=rates?'devicemotion':'deviceorientation';
    let enabled=false,listening=false,turnUntil=0,previousAngle;
    const motionInfo=element('div');
    // Relative orientation only. Euler components wrap and are not
    // independent. Compare the Z-X'-Y'' rotation quaternions up to sign.
    function attitude(a,b,g){
      const half=Math.PI/360;
      const A=Math.cos(a*half),B=Math.cos(b*half),G=Math.cos(g*half);
      const x=Math.sin(b*half),y=Math.sin(g*half),z=Math.sin(a*half);
      return [A*B*G-z*x*y,A*x*G-z*B*y,A*B*y+z*x*G,z*B*G+A*x*y];
    }
    function turn(event){
      if(!listening)return;
      const r=rates?event.rotationRate:event;
      if(!r||![r.alpha,r.beta,r.gamma].every(Number.isFinite)){previousAngle=null;return;}
      const now=performance.now(),axes=[r.alpha,r.beta,r.gamma];
      const q=rates?axes:attitude(...axes);
      const prev=previousAngle,dt=now-prev?.time;
      // Preserve a fast-turn cue, but require coherent motion across
      // samples for smaller tilts. Do not integrate across a sensor gap.
      if(rates&&Math.hypot(...axes)>36)turnUntil=now+260;
      if(!prev||dt<=0||dt>200){previousAngle={q,time:now};return;}
      if(dt<28)return;
      const angle=rates?Math.hypot(...q.map((v,i)=>(prev.q[i]+v)*.5))*dt/1000:
        360/Math.PI*Math.acos(Math.min(1,Math.abs(q.reduce((s,v,i)=>s+prev.q[i]*v,0))));
      if(angle>=1.5&&angle>dt*.023&&angle<45)turnUntil=now+260;
      if(angle>=1.5||dt>=90)previousAngle={q,time:now};
    }
    function motionActive(on){
      turnUntil=0;previousAngle=null;
      if(listening===on)return;
      if(on)window.addEventListener(eventName,turn);
      else window.removeEventListener(eventName,turn);
      listening=on;
    }
    function motionLabel(){
      toggleMotion.textContent=enabled?'Bewegungshilfe ausschalten':'Bewegungshilfe einschalten';
      motionInfo.textContent=enabled?'Drehungen helfen beim Stillhalten. Nur auf diesem Gerät.':
        'Freiwillig. Drehungen werden nur hier für Hinweise genutzt.';
    }
    const toggleMotion=control('',async()=>{
      const generation=serial;
      toggleMotion.disabled=true;
      try{
        const permit=!enabled&&(typeof motion.requestPermission!=='function'||
          await motion.requestPermission()==='granted');
        if(generation!==serial)return;
        const denied=!enabled&&!permit;
        enabled=permit;motionActive(enabled);motionLabel();
        if(denied)motionInfo.textContent='Kein Zugriff. Die Kamera scannt weiter.';
      }catch{
        if(generation!==serial)return;
        enabled=false;motionActive(false);motionLabel();
        motionInfo.textContent='Drehungen nicht verfügbar. Die Kamera scannt weiter.';
      }finally{if(generation===serial)toggleMotion.disabled=false;}
    });
    const motionOptions=element('div');
    if(motion&&window.isSecureContext!==false){
      motionOptions.style.marginTop='12px';
      motionOptions.append(toggleMotion,motionInfo);info.append(motionOptions);
      motionLabel();
    }
    top.append(title,count);dialog.append(top,frame,bar,legend,guide,actions,note,info);
    const ctx=probe.getContext('2d',{willReadFrequently:true});
    let stream,timer,done=false,anchor,track,watch,serial=0,mosaic;
    let scheduleGeneration=0,metrics=scanMetrics();
    function control(label,run,primary=false){
      const btn=element('button',label);btn.type='button';
      btn.style.cssText='min-height:46px;max-width:100%;white-space:normal;padding:10px 11px;border:0;border-radius:13px;font:650 16px system-ui;color:#10273a;background:'+(primary?'#65ecd0;flex:1 0 95%':'#eef5fc');
      btn.onclick=run;return btn;
    }
    const details=[];
    let callback,examined=0,sourceWidth=0,sourceHeight=0;
    function dropDetails(){
      for(const v of details)v.shot.width=v.shot.height=0;
      details.length=0;
    }
    function showNative(){
      shot.style.visibility='hidden';
      shown.clearRect(0,0,overlay.width,overlay.height);
    }
    function clear(){
      metrics=scanMetrics();
      examined=0;dropDetails();live.textContent='';
      mosaic?.release();mosaic=null;anchor=null;overlay.width=0;bar.value=0;count.textContent='';
    }
    function cancelFrame(id){
      // A stale callback is harmless because of the generation check.
      try{if(id!=null)video.cancelVideoFrameCallback?.(id);}catch{}
    }
    function stop(preserve=false){
      motionActive(false);motionOptions.hidden=true;
      metrics.pause();
      serial++;scheduleGeneration++;dropDetails();shot.width=0;shot.style.visibility='hidden';clearTimeout(timer);clearTimeout(watch);
      cancelFrame(callback);
      callback=null;
      if(track)track.onended=null;
      stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
      mosaic?.release();if(!preserve)mosaic=null;
    }
    function finish(value,error){
      if(done)return;
      done=true;stop();signal.removeEventListener('abort',cancel);
      document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',cancel);
      dialog.remove();photo.width=probe.width=overlay.width=reviewRing.width=0;
      if(error)reject(new Error(error));else resolve(value);
    }
    function cancel(){finish(null);}
    function pauseCapture(message){
      if(done)return;
      if(!mosaic?.progress)return cancel();
      stop(true);showNative();warn();
      count.textContent='Kamera pausiert';live.textContent='';
      hint.textContent='Dein Scan bleibt erhalten.';
      note.textContent=message||'Zum Fortsetzen zeig dieselbe Seite.';
      actions.replaceChildren(control('Weiter scannen',()=>start(true),true));
      if(mosaic.frames>=3)actions.append(control('Ansehen',()=>review(mosaic.complete)));
      actions.append(exit);
    }
    function hide(){if(document.hidden&&stream)pauseCapture();}
    const exit=control('Abbrechen',cancel);
    dialog.oncancel=cancel;
    if(signal.aborted)return cancel();
    document.body.append(dialog);
    try{dialog.showModal();}catch{return finish(null,'Bitte nutze „Seite fotografieren“.');}
    signal.addEventListener('abort',cancel,{once:true});
    document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',cancel);
    function save(next){
      actions.replaceChildren();hint.textContent='Seite wird vorbereitet …';
      photo.toBlob(blob=>{
        if(done)return;
        if(!blob||blob.size>6*1024*1024)return finish(null,'Bild zu groß. Bitte nutze „Seite fotografieren“.');
        finish({file:new File([blob],'Seite-'+number+'.jpg',{type:blob.type}),signature:anchor.signature,next,recognize:recognition&&!practice&&!next});
      },'image/jpeg',.93);
    }
    function review(complete){
      stop(true);count.textContent='Vorschau';
      warn();
      live.textContent=examined+' geprüft · '+mosaic.registered+' zugeordnet · '+mosaic.sources+' im Ergebnis';
      map.hidden=true;bar.style.display='none';legend.hidden=true;frame.replaceChildren(photo);frame.style.overflow='auto';
      // Fit the whole page within the review viewport. Only deliberate
      // magnification should put text or a footer below the scroll edge.
      const reviewHeight='54dvh';
      photo.style.height=reviewHeight;frame.style.maxHeight=reviewHeight;
      // Match the exact sheet aspect ratio at both zoom levels. Mark only
      // the perimeter so the user can read the original letters underneath.
      // The canvas exported by save() never contains this annotation.
      if(!complete&&mosaic.target){
        reviewRing.width=NX*6;reviewRing.height=NY*6;
        reviewRing.style.width='100%';reviewRing.style.height=reviewHeight;
        const [u,v]=mosaic.target,pen=reviewRing.getContext('2d');
        pen.beginPath();pen.arc(u*reviewRing.width,v*reviewRing.height,31,0,Math.PI*2);
        pen.strokeStyle='#493509';pen.lineWidth=7;pen.stroke();
        pen.strokeStyle='#ffdf23';pen.lineWidth=4;pen.stroke();
        frame.append(reviewRing);
      }
      frame.scrollTop=frame.scrollLeft=0;
      const duplicate=previous.some(s=>similar(s,anchor.signature));
      const zoom=control('Größer',()=>{
        const large=zoom.textContent==='Größer';
        photo.style.width=large?'200%':'100%';photo.style.height=large?'auto':reviewHeight;
        reviewRing.style.width=photo.style.width;reviewRing.style.height=photo.style.height;
        if(!large)frame.scrollTop=frame.scrollLeft=0;
        else if(!complete&&mosaic.target){
          const [u,v]=mosaic.target;
          frame.scrollLeft=Math.max(0,photo.offsetWidth*u-frame.clientWidth/2);
          frame.scrollTop=Math.max(0,photo.offsetHeight*v-frame.clientHeight/2);
        }
        zoom.textContent=large?'Kleiner':'Größer';
      });
      const redo=control('Noch mal',()=>start());
      const resume=control('Weiter scannen',()=>start(true),!complete);
      const accept=()=>{
        const offerSave=()=>{
          hint.textContent=complete?'Kannst du alle Wörter gut erkennen?':'Sind alle Wörter da?';
          note.textContent=practice?'Nur auf diesem Gerät.':recognition?
            'Nur erfundene Texte. Beim Tippen auf „Speichern und lesen lassen“ geht diese Seite an die KI.':
            'Erst beim Speichern wird das Foto übertragen.';
          const text=practice?'In die Vorschau':recognition?'Speichern und lesen lassen':'Seite speichern';
          actions.replaceChildren(control(text,()=>save(false),true));
          if(number<8&&!recognition)actions.append(control(practice?'Vorschau & nächste Seite':'Speichern & nächste Seite',()=>save(true)));
          actions.append(resume,redo,zoom,exit);
        };
        if(complete)return offerSave();
        const missing=mosaic.pendingText>0;
        hint.textContent=mosaic.targetReason==='seam'?'Die Schrift passt hier noch nicht zusammen.':
          missing&&['focus','detail'].includes(mosaic.targetReason)?'Ein Teil der Schrift ist noch unscharf.':'Es fehlt noch ein Stück.';
        note.textContent=mosaic.target?'Schau in den gelben Kreis '+place(mosaic.target)+'.':'Halte die Kamera kurz still.';
        actions.replaceChildren(resume);
        // Keep a partial preview local. Do not offer the first few
        // fragments as a submission. Allow the reader to check the rest.
        if(mosaic.progress>=N*.35)actions.append(control('Ich kann alles lesen',offerSave));
        actions.append(redo,zoom,exit);
      };
      if(duplicate){
        hint.textContent='Hast du diese Seite schon gescannt?';
        actions.replaceChildren(redo,control('Es ist eine andere Seite',accept),exit);
      }else accept();
    }
    async function start(resume=false){
      stop(resume);
      if(!resume)clear();
      const token=serial;
      frame.style.maxHeight='';frame.scrollTop=frame.scrollLeft=0;overlay.width=0;
      map.hidden=true;bar.style.display='block';photo.style.cssText=dimensions;frame.style.overflow='hidden';
      warn();frame.replaceChildren(video,overlay,shot,warning);actions.replaceChildren(exit);
      count.textContent='';live.textContent='';live.title='';resolution.textContent='';info.open=false;
      legend.hidden=false;fallback.value='';fallback.hidden=true;
      copyState.textContent='Nur Messwerte. Keine Bilder oder Texte vom Blatt.';
      hint.textContent='Die Kamera startet …';
      note.textContent='Zeig zuerst das ganze Blatt auf einem dunklen Tisch.';
      const fail=error=>{
        const name=String(error?.name||'Kamerafehler');
        const text=name==='NotAllowedError'||name==='SecurityError'?
          'Kamerazugriff nicht erlaubt. Erlaube die Kamera in Safari und versuche es erneut.':
          name==='NotFoundError'||name==='OverconstrainedError'?
          'Keine passende Kamera gefunden. Du kannst stattdessen eine Seite fotografieren.':
          name==='NotReadableError'||name==='AbortError'?
          'Die Kamera ist gerade belegt. Schließe andere Kamera-Apps und versuche es erneut.':
          'Die Kamera konnte nicht gestartet werden ('+name+'). Versuche es erneut oder nutze „Seite fotografieren“.';
        if(resume&&mosaic?.progress)return pauseCapture(text);
        finish(null,text);
      };
      try{
        const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1920}},audio:false});
        if(token!==serial){media.getTracks().forEach(t=>t.stop());return;}
        stream=media;track=media.getVideoTracks()[0];track.onended=()=>{
          if(token===serial)mosaic?.progress?pauseCapture():fail({name:'NotReadableError'});
        };
        if(document.hidden){pauseCapture();return;}
        video.srcObject=media;
        void continuousFocus(track);
        let playError;
        try{await video.play();}catch(error){playError=error;}
        if(token!==serial)return;
        motionOptions.hidden=false;toggleMotion.disabled=false;
        if(enabled)motionActive(true);
        let sameSpot,stillViews=0,contextSpot,contextUntil=0;
        let lastLocated=-Infinity,lastMessage='',lostAt,lastView;
        let lastClock=NaN,lastPaint=0,lastSample=-Infinity,lastStats=-Infinity,misses=0,analysisErrors=0;
        let previousProbe,previousDirect=false,stallSince=0,changesAt=0,changed='',waiting=false,hintAt=0;
        let previousId,previousTime,unverified=false,fullCost=0,overruns=0,native=false,draining=false;
        let previousPose,shakeSince=0,shakes=0,awaitingSample=false,lastCue;
        let lastAdvance=performance.now(),nextSeries=0,followUps=0;
        let nextPlay=lastAdvance+800,playing=false;
        async function recoverPlayback(now){
          if(playing||now<nextPlay||document.hidden||!video.paused||token!==serial)return;
          playing=true;nextPlay=now+1000;
          try{await video.play();}catch{/* Retry on this same visible stream. */}
          finally{playing=false;}
        }
        const restart=control('Neu starten',()=>start());
        let canFinish=false;

        const finishScan=control('Ansehen',()=>review(mosaic.complete));
        // At most one callback generation may advance the pipeline. Safari
        // may repeat mediaTime for a live MediaStream, while presentedFrames
        // continues to identify genuinely new camera frames.
        function breakSequence(){
          dropDetails();mosaic?.discontinuity();draining=false;followUps=0;
          lastSample=lastLocated=-Infinity;lastView=previousPose=sameSpot=contextSpot=undefined;
          contextUntil=stillViews=shakes=misses=hintAt=0;lostAt=undefined;awaitingSample=false;
        }
        function clockTick(){tick(false);}
        function schedule(){
          if(token!==serial)return;
          const generation=++scheduleGeneration;
          if(typeof video.requestVideoFrameCallback==='function'){
            try{
              callback=video.requestVideoFrameCallback((_time,meta)=>{
                if(token!==serial||generation!==scheduleGeneration)return;
                callback=null;clearTimeout(timer);
                const id=meta?.presentedFrames,time=meta?.mediaTime;
                // WebKit can leave mediaTime at zero on a valid live feed.
                // A repeated frame identifier cannot become a new vote
                // merely because the playback clock continued ticking.
                const fresh=Number.isSafeInteger(id)?id!==previousId:
                  Number.isFinite(time)&&time!==previousTime;
                if(id<previousId||time<previousTime)breakSequence();
                previousId=id;previousTime=time;
                tick(fresh,id);
              });
              timer=setTimeout(()=>{
                if(token!==serial||generation!==scheduleGeneration)return;
                const pending=callback;callback=null;
                cancelFrame(pending);
                clockTick();
              },stallSince?130:280);
              return;
            }catch{}
          }
          timer=setTimeout(()=>{
            if(token===serial&&generation===scheduleGeneration)clockTick();
          },70);
        }
        function tick(presented,frameId){
          if(token!==serial)return;
          try{
            const w=video.videoWidth,h=video.videoHeight,now=performance.now();
            if(lastPaint&&now-lastPaint>650&&!waiting){
              metrics.stalled();breakSequence();
              warn();
              showNative();
              count.textContent='Kamera pausiert';note.textContent='Dein Scan bleibt erhalten.';
              waiting=true;live.textContent='Warte auf Kamerabild …';
              hint.textContent='Die Kamera pausiert. Dein Scan bleibt erhalten.';
            }
            if(waiting||!lastPaint)void recoverPlayback(now);
            if(w&&h&&video.readyState>=2){
              const scale=512/Math.max(w,h);
              const width=Math.round(w*scale),height=Math.round(h*scale);
              if(!overlay.width||sourceWidth!==w||sourceHeight!==h){
                if(mosaic?.progress)breakSequence();
                else clear();
                previousProbe=undefined;unverified=false;
                lastAdvance=now;nextSeries=0;followUps=0;lastSample=-Infinity;
                fullCost=0;overruns=0;native=false;stillViews=0;sameSpot=null;previousPose=null;lastView=undefined;shakes=0;awaitingSample=false;
                canFinish=!!(mosaic?.progress&&mosaic.frames>=3);
                sourceWidth=w;sourceHeight=h;map.hidden=!mosaic;
                probe.width=overlay.width=width;probe.height=overlay.height=height;
                // Retain a 2560px camera feed, bounding the four early
                // exposures on devices offering even larger resolutions.
                const f=Math.min(1,2560/Math.max(w,h));
                shot.width=Math.round(w*f);shot.height=Math.round(h*f);
                resolution.textContent=live.title='Kamerabild '+w+' × '+h+' px · Verarbeitung '+shot.width+' × '+shot.height+' px';
                if(canFinish)finishScan.textContent=mosaic.complete?'Fertig':'Ansehen';
                actions.replaceChildren(...(canFinish?[finishScan,restart,exit]:mosaic?[restart,exit]:[exit]));
              }
              if(anchor&&anchor.landscape!==(w>h)){
                showNative();warn();lastPaint=now;waiting=false;
                count.textContent='Kamera gedreht';live.textContent='';
                hint.textContent=anchor.landscape?'Dreh das Handy wieder quer.':'Dreh das Handy wieder hochkant.';
                note.textContent='Dein Scan bleibt erhalten.';
                schedule();return;
              }
              // Keep a single source exposure for both the tint and writing.
              // Under load use native playback + page map. In that mode a
              // tracking preview can skip the large canvas completely.
              // Vary the interval a little under load to avoid synchronising with
              // a periodic autofocus hunt. Keep at least one display slot free.
              const interval=Math.min(360,Math.max(135,fullCost*2.5))+
                (native&&mosaic?.frames%2?23:0);
              // Drain the at most four close-up candidates even if every
              // callback arrives after the next full-resolution deadline.
              const drain=!draining&&details.length&&mosaic?.frames>=2&&fullCost>=48;
              draining=!!drain;
              // Catch a short in-focus window when approaching the last target.
              // The preview still yields between full captures on slow devices.
              const closePass=mosaic?.progress&&mosaic.target&&!mosaic.complete&&
                (mosaic.targetDensity>=1.05||misses>0||awaitingSample);
              const cadence=closePass?Math.min(interval,Math.max(92,fullCost+38)):interval;
              const due=!drain&&(!mosaic||mosaic.frames<2||now-lastSample>=cadence);
              const trackingOnly=mosaic?.frames>=2&&(!!drain||(!due&&!followUps));
              const directProbe=presented&&!unverified&&trackingOnly&&native&&!due&&!followUps&&misses<3;
              if(!directProbe)source.drawImage(video,0,0,shot.width,shot.height);
              ctx.drawImage(directProbe?video:shot,0,0,width,height);
              const pixels=ctx.getImageData(0,0,width,height),im=gray(pixels);
              // Some MediaStreams stop reporting both timestamps and rVFC.
              // Only admit a fallback sample on evidence of a new exposure.
              const fallback=!presented&&(typeof video.requestVideoFrameCallback==='function'||video.currentTime===lastClock);
              if(fallback&&previousDirect){
                // Reset the comparison baseline when switching from a
                // one-step video resize to the full-exposure canvas.
                previousDirect=false;previousProbe=im.values;unverified=true;
                schedule();return;
              }
              if((fallback||unverified)&&previousProbe&&previousProbe.length===im.values.length){
                if(!presented)stallSince ||= now;
                let changed=0;
                for(let i=0;i<im.values.length;i+=13)
                  if(Math.abs(im.values[i]-previousProbe[i])>2&&++changed>=8)break;
                if(changed<8){
                  if(presented){unverified=false;stallSince=0;}
                  schedule();return;
                }
              }
              unverified=fallback;
              if(presented)stallSince=0;
              previousDirect=directProbe;previousProbe=im.values;lastClock=video.currentTime;
              clearTimeout(watch);waiting=false;
              examined++;metrics.frame(now,frameId);
              const edges=borders(im);
              let pose,fast=false,gain=false,sampled=false,briefGap=false,turning=false;
              let text='Zeig alle vier Ecken des Blatts.';
              if(!anchor&&!edges.H){
                warn();
                cacheDetails(shot,im,details,now);
                count.textContent=edges.candidate?'Rand gefunden':'Blatt gesucht';
                text=edges.candidate?'Halte kurz still, bis die Schrift scharf ist.':
                  !edges.lines.length?'Mach mehr Licht. Zeig das ganze Blatt.':
                  edges.lines.some(Boolean)?'Geh etwas zurück. Zeig alle vier Ecken.':'Zeig das ganze Blatt auf einem dunklen Tisch.';
                note.textContent=edges.candidate?'Ist es noch unscharf? Geh ein Stück zurück.':'Lege das Blatt flach hin.';
              }
              // Autofocus can start on a completely blurred overview.
              // Only replace an unconfirmed reference. Keep every accepted
              // region until the student explicitly starts a different scan.
              if(anchor&&edges.H&&!mosaic.progress&&misses>=3){
                dropDetails();anchor=null;mosaic=null;misses=0;lastSample=-Infinity;
                canFinish=false;draining=false;
              }
              if(!anchor&&edges.H){
                anchor=inspect(pixels);anchor.landscape=w>h;
                if(!anchor.signature){
                  anchor.signature=Array(192).fill(0);
                  const [l,t]=edges.quad[0],[r,b]=edges.quad[2];
                  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
                    const u=Math.floor((x-l)*12/(r-l)),v=Math.floor((y-t)*16/(b-t));
                    if(u>=0&&u<12&&v>=0&&v<16)anchor.signature[u+12*v]+=Math.max(0,155-im.values[y*width+x]);
                  }
                }
                mosaic=createPage(photo,im,edges.H);
                actions.replaceChildren(restart,exit);
              }
              if(anchor){
                // Keep following the sheet between full-resolution fusions.
                // Measure from acquisition, not the end of a costly merge.
                // A fixed sampling period can miss every brief in-focus view.
                // On a plateau, take a small series of real successive frames.
                // Never queue a backlog or let elapsed time confirm anything.
                const stalled=!mosaic.complete&&now-lastAdvance>=1050;
                if(!stalled||due)followUps=0;
                // Leave a presentation opportunity between expensive captures.
                // Keep tracking the target, but never queue extra costly bursts.
                if(native&&fullCost>50)followUps=0;
                const before=mosaic.audit?.targetFixed,covered=mosaic.count,frames=mosaic.frames;
                const H=mosaic.merge(im,edges,shot,false,trackingOnly,now);
                pose=H;fast=mosaic.moving;
                if(mosaic.frames>frames){
                  sampled=true;
                  lastSample=now;
                  if(followUps)followUps--;
                  else if(stalled&&now>=nextSeries&&(!native||fullCost<=50)){
                    followUps=2;nextSeries=now+820;
                  }
                }
                if(H&&!fast&&details.length&&mosaic.frames>=2&&(!sampled||fullCost<48)){
                  const saved=details.shift();
                  mosaic.merge(saved.im,borders(saved.im),saved.shot,true);
                  saved.shot.width=0;
                }
                gain=covered<mosaic.count;
                if(gain||before<mosaic.audit?.targetFixed){
                  lastAdvance=now;
                  changesAt=now;
                  changed=gain?'Mehr vom Blatt gespeichert.':'Stelle im Kreis verbessert.';
                }
                if(sampled){
                  const cost=performance.now()-now;
                  fullCost=fullCost?fullCost*.7+cost*.3:cost;
                  // Hysteresis prevents flicker near the time budget. A
                  // short burst is still allowed for focus after a stall.
                  overruns=cost>50?Math.min(3,overruns+1):cost<32?Math.max(0,overruns-1):overruns;
                  if(overruns>=3)native=true;
                  if(!overruns)native=false;
                }
                // Reject motion at capture time. Give advice only for sustained
                // disruption, independently of the stored per-cell colours.
                const continuous=H&&previousPose&&now-lastLocated<=420;
                const zoom=continuous&&zoomPass(previousPose,H,width,height);
                if(H&&fast)awaitingSample=true;
                else if(H&&sampled)awaitingSample=false;
                if(!continuous||zoom||!fast||mosaic.complete)shakes=0;
                else if(++shakes===1)shakeSince=now;
                previousPose=H;
                const checking=!mosaic.progress&&mosaic.uncertain.some(Boolean);
                const hold=shakes>=3&&now-shakeSince>=280;
                // Keep the map and saved area while the lens moves. On
                // a cropped page we may have writing without a proven pose.
                // Never project the last circle onto an unregistered image.
                const searching=!H&&mosaic.progress&&mosaic.target;
                // Keep the text through a one-frame dropout. A cached pose
                // is only shown on the mini map, never used for fusion.
                if(H){lastLocated=now;lostAt=undefined;lastView=sheetView(H,width,height);}
                else lostAt??=now;
                turning=!!searching&&now<turnUntil;
                const nearEdge=!!searching&&lastView?.overlap>=.6&&edges.lines.some(Boolean);
                briefGap=!!searching&&!turning&&now-lastLocated<=(nearEdge?950:420)&&now-lostAt<(nearEdge?800:300);
                if(mosaic.complete)warn();
                else if(nearEdge&&!turning)warn();
                else if(!briefGap)warn(turning?'◐ Kurz stillhalten':!H?(searching?'◐ Stelle gesucht':'◐ Blatt gesucht'):hold?'◐ Kurz stillhalten':checking?'◐ Ich prüfe …':'');
                paint(pixels,mini,mosaic.mask,H,edges,true,mosaic.uncertain);
                tiny.putImageData(mini,0,0);map.hidden=!mosaic.progress&&!checking;
                if(mosaic.progress&&!mosaic.complete)viewport(tiny,H||briefGap?lastView:null);
                if(mosaic.progress&&mosaic.target)showTarget(tiny,[NX,0,0,0,NY,0,0,0,1],mosaic.target,NX,NY,true);
                // The exact count stays in the diagnostics. Do not show a
                // full progress bar while the output check has an open veto.
                const confirmed=mosaic.complete&&mosaic.frames>=3&&!details.length;
                const shownProgress=confirmed?N:Math.min(mosaic.progress,Math.floor(.99*N));
                if(bar.value!==shownProgress)bar.value=shownProgress;
                const percent=Math.floor(100*shownProgress/N);
                count.textContent=(H||searching)?(mosaic.progress===N&&!mosaic.complete?'Schrift prüfen':
                  mosaic.progress?(percent||'< 1')+' % gescannt':'Blatt gefunden'):'Blatt gesucht';
                const button=confirmed?'Fertig':'Ansehen';
                if(finishScan.textContent!==button){
                  finishScan.textContent=button;
                  finishScan.style.background=mosaic.complete?'#65ecd0':'#eef5fc';
                  hintAt=0;
                }
                if(!canFinish&&mosaic.frames>=3&&mosaic.progress>0&&!details.length){
                  canFinish=true;actions.replaceChildren(finishScan,restart,exit);
                }
                // Only real, stationary, centred high-resolution observations
                // count towards a change of guidance. They never add coverage.
                const spot=mosaic.target;
                if(!H||fast||zoom||gain||!spot||mosaic.complete||!(mosaic.targetDensity>=1.12)){
                  stillViews=0;sameSpot=null;
                }else if(sampled){
                  const [x,y]=point(H,...spot);
                  if(Math.abs(x/width-.5)>.27||Math.abs(y/height-.5)>.28)stillViews=0;
                  else stillViews=sameSpot&&Math.hypot(spot[0]-sameSpot[0],spot[1]-sameSpot[1])<.015?stillViews+1:1;
                  sameSpot=[...spot];
                }
                if(!H){
                  misses++;
                  text=searching?(edges.H?'Zeig die Stelle '+place(mosaic.target)+' mit ein paar Wörtern.':
                    'Zeig ein paar Wörter '+place(mosaic.target)+'.'):
                    edges.H||edges.candidate?'Halte kurz still.':
                    edges.quad.some(p=>p&&p[0]>=0&&p[1]>=0&&p[0]<width&&p[1]<height)&&misses<25?
                    'Ecke gefunden. Zeig mehr Schrift.':
                    misses<5?'Langsam. Ich suche das Blatt.':'Zeig wieder das ganze Blatt.';
                  if(nearEdge)text='Zeig den Kreis mit der Schrift daneben.';
                  if(turning)text='Dreh das Handy langsamer. Halte es kurz ruhig.';
                  if(!briefGap)note.textContent=searching?'Der Kreis bleibt auf der kleinen Karte.':
                    mosaic.progress?'Dein Scan bleibt erhalten.':'Ich suche dein Blatt.';
                }else{
                  misses=0;
                  // Latch the context cue for the same target through a brief
                  // registration gap. Avoid alternating context / hold / closer.
                  if(gain||!spot||mosaic.complete||contextSpot&&Math.hypot(spot[0]-contextSpot[0],spot[1]-contextSpot[1])>.025)
                    contextSpot=null;
                  text=guideScan(mosaic,H,width,height,hold,stalled?stillViews:0);
                  if(text.startsWith('Zeig den Kreis mit')){contextSpot=[...spot];contextUntil=now+2200;}
                  else if(contextSpot&&!hold&&now<contextUntil&&mosaic.targetDensity>=1&&
                      /^(So reicht|Bleib kurz|Geh langsam näher)/.test(text))
                    text='Zeig den Kreis mit der Schrift daneben.';
                  if(fast&&!hold&&!mosaic.complete&&lastCue==='guide')briefGap=true;
                  // Only optical evidence changes the instruction. A
                  // slow join does not imply the lens is too close.
                  if(!hold&&mosaic.target&&mosaic.targetReason==='seam'&&
                     text.includes('neben dem Kreis')){
                    const [x,y]=point(H,...mosaic.target);
                    if(Math.abs(x/width-.5)>.27||Math.abs(y/height-.5)>.28)
                      text='Schieb den Kreis langsam zur Mitte.';
                    else if(mosaic.targetDensity>=1.12)
                      text='Bleib kurz so. Ich prüfe die Zeile.';
                  }

                  note.textContent=hold?(mosaic.progress?'Grün auf der Karte bleibt gespeichert.':'Ich warte auf ein ruhiges Bild.'):
                    changesAt&&now-changesAt<900?changed:
                    mosaic.complete?'Ich scanne weiter, bis du fertig bist.':
                    stalled&&mosaic.progress?'Ich prüfe weiter · '+mosaic.frames+' Bilder':
                    mosaic.progress?'Ich prüfe auch die Stellen neben dem Kreis.':'Ich prüfe die Schrift.';
                }
              }
              // The fast path skips only the large canvas. The colour layer
              // always uses this callback's pose, never a previous homography.
              if(pose){
                shown.putImageData(pixels,0,0);
                outline(shown,pose,mosaic.complete);
                if(mosaic.progress&&mosaic.target)showTarget(shown,pose,mosaic.target,width,height);
                shot.style.visibility=native?'hidden':'visible';
              }else{
                showNative();
                if(!anchor&&(edges.H||edges.candidate)){
                  outline(shown,edges.H||edges.candidate);
                  if(!native)shot.style.visibility='visible';
                }else if(!mosaic?.complete&&showEdges(shown,edges,width,height)){
                  if(!native)shot.style.visibility='visible';
                  if(!anchor)text=edges.quad.some(Boolean)?'Ecke gefunden. Zeig das ganze Blatt.':'Rand gefunden. Zeig das ganze Blatt.';
                  else if(!mosaic?.progress&&!turning&&!briefGap)text=edges.quad.some(Boolean)?
                    'Ecke gefunden. Zeig mehr Schrift.':'Rand gefunden. Zeig die Schrift daneben.';
                }
              }
              if(mosaic?.complete&&!canFinish){
                count.textContent='Schrift prüfen';
                text='Ich prüfe das letzte Bild.';
                note.textContent='Dein Scan bleibt erhalten.';
              }else if(mosaic?.complete&&canFinish){
                briefGap=false;turning=false;
                count.textContent='100 % gescannt';
                text='Alles grün. Tippe auf „Fertig“.';
                note.textContent='Dein Blatt ist gesichert.';
              }
              analysisErrors=0;delete live.dataset.scanError;
              lastPaint=performance.now();
              metrics.sample(lastPaint-now,mosaic,pose,gain,native,sampled);
              if(now-lastStats>=220||live.textContent.startsWith('Warte')){
                live.textContent='LIVE · '+examined+' geprüft · '+(mosaic?.registered||0)+' zugeordnet · '+(mosaic?.audit?.targetFixed||0)+' Ziele verbessert · '+(mosaic?.frames||0)+' in voller Auflösung';
                lastStats=now;
              }
              // Report real motion, completion and reacquisition immediately.
              // Intermittent alignment and confirmation on a stable target
              // must not alternate the instruction on every exposure.
              if(!briefGap){
                const cue=!anchor?'start':turning?'turn':!pose?'search':!warning.hidden?'hold':
                  mosaic.complete?'done':'guide';
                if(hint.textContent!==text&&(cue!==lastCue||!hintAt||now-hintAt>800&&lastMessage===text)){
                  hint.textContent=text;hintAt=now;
                }
                lastMessage=text;lastCue=cue;
              }
            }
            schedule();
          }catch(error){
            metrics.error();
            warn();
            showNative();count.textContent='Blatt gesucht';note.textContent='Dein Scan bleibt erhalten.';
            analysisErrors++;
            const name=String(error?.name||'Bildfehler');
            live.dataset.scanError=name;
            live.textContent='Kamera läuft · Bild wird neu gelesen · '+name;
            hint.textContent=analysisErrors<4?'Kurz stillhalten. Ich lese das Bild neu.':'Die Kamera läuft, aber die Bildanalyse hakt. Technikcode: '+name;
            schedule();
          }
        }
        watch=setTimeout(()=>{
          if(token!==serial||examined)return;
          const name=String(playError?.name||'kein Kamerabild');
          live.dataset.scanError=name;
          live.textContent='Kamera geöffnet · warte auf erstes Bild · '+name;
          hint.textContent='Halte das Gerät kurz still. Die Kamera liefert noch kein Bild.';
        },8000);
        // Do not draw the video before WebKit has delivered its first frame.
        schedule();
      }catch(error){if(token===serial)fail(error);}
    }
    start();
  });
}
