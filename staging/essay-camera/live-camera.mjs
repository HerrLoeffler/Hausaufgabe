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

import {collect,gray,region,total,cols,rows,project} from './page-mosaic.mjs';
// Full sheet overview stays visible while a close-up runs off the video edge.
// The light rectangle shows the approximate camera footprint on the page.
function drawMap(canvas,im,box,state){
  const ctx=canvas.getContext('2d'),[l,t,r,b]=box;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  for(let i=0;i<total;i++){
    const x=i%cols*24+2,y=Math.floor(i/cols)*24+2;
    ctx.fillStyle=state.good[i]?'#34d399':state.next===i?'#ffd451':'#526679';
    ctx.fillRect(x,y,20,20);
    if(state.good[i]){
      ctx.strokeStyle='#073e33';ctx.lineWidth=3;ctx.beginPath();
      ctx.moveTo(x+4,y+10);ctx.lineTo(x+8,y+14);ctx.lineTo(x+16,y+5);ctx.stroke();
    }
  }
  if(!state.m)return;
  const [a,b1,c,d,e,f]=state.m,det=a*d-c*b1;
  ctx.beginPath();
  for(const [x,y] of [[0,0],[im.width,0],[im.width,im.height],[0,im.height]]){
    const u=((x-e)*d-(y-f)*c)/det,v=((y-f)*a-(x-e)*b1)/det;
    ctx.lineTo((u-l)/(r-l)*canvas.width,(v-t)/(b-t)*canvas.height);
  }
  ctx.closePath();ctx.strokeStyle='#10273a';ctx.lineWidth=7;ctx.stroke();
  ctx.strokeStyle='white';ctx.lineWidth=4;ctx.stroke();
}
function drawOverlay(canvas,im,box,state,highlight){
  const ctx=canvas.getContext('2d');
  if(canvas.width!==im.width*2||canvas.height!==im.height*2){
    canvas.width=im.width*2;canvas.height=im.height*2;
  }
  ctx.setTransform(2,0,0,2,0,0);
  ctx.clearRect(0,0,im.width,im.height);
  if(!state?.m)return;
  ctx.save();ctx.transform(...state.m);
  const [l,t,r,b]=box;
  ctx.lineWidth=1.8/state.m[0];
  ctx.strokeStyle='#f8fcff';ctx.strokeRect(l,t,r-l,b-t);
  for(let i=0;i<total;i++){
    const [x,y,w,h]=region(box,i);
    if(state.good[i]){
      ctx.fillStyle=highlight[i]?'rgba(75,255,158,.54)':'rgba(0,194,103,.21)';ctx.fillRect(x,y,w,h);
      ctx.strokeStyle='rgba(7,128,78,.4)';ctx.lineWidth=.6;ctx.strokeRect(x,y,w,h);
      const u=x+w/2,v=y+h/2;
      ctx.fillStyle='#007449';ctx.beginPath();ctx.arc(u,v,6.6,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#fff';ctx.lineWidth=1.6;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(u-3,v);ctx.lineTo(u-1,v+2);ctx.lineTo(u+3,v-2.5);ctx.stroke();
    }else if(state.next===i){
      ctx.fillStyle='rgba(255,185,26,.17)';ctx.fillRect(x,y,w,h);
      ctx.strokeStyle='#703f04';ctx.lineWidth=4/state.m[0];ctx.strokeRect(x+2,y+2,w-4,h-4);
      ctx.strokeStyle='#ffd451';ctx.lineWidth=2/state.m[0];ctx.strokeRect(x+2,y+2,w-4,h-4);
    }
  }
  ctx.restore();
}
export function scanPage({number,previous=[],signal,practice=false,recognition=false}){
  return new Promise((resolve,reject)=>{
    const dialog=element('dialog'),title=element('strong','Seite '+number),
      hint=element('p'),video=element('video'),photo=element('canvas'),probe=element('canvas'),
      bar=element('progress'),actions=element('div'),frame=element('div'),overlay=element('canvas');
    const guide=element('div'),map=element('canvas');
    guide.style.cssText='display:flex;align-items:center;gap:12px;min-height:70px';
    map.width=cols*24;map.height=rows*24;
    map.style.cssText='flex:none;width:44px;height:66px;background:#10273a;border-radius:4px';
    map.setAttribute('aria-hidden','true');map.hidden=true;
    guide.append(map,hint);
    const top=element('div'),count=element('span'),note=element('small');
    dialog.setAttribute('aria-label','Aufsatz scannen');
    dialog.style.cssText='width:min(97vw,620px);max-width:97vw;max-height:97dvh;box-sizing:border-box;padding:14px;border:0;border-radius:20px;background:#10273a;color:white;font:16px/1.35 system-ui;text-align:center;overflow:auto;color-scheme:dark';
    top.style.cssText='display:flex;align-items:center;justify-content:space-between;font-size:19px';
    title.style.color='white';count.style.cssText='font-size:15px;color:#90f2ce;font-weight:650;font-variant-numeric:tabular-nums';
    frame.style.cssText='position:relative;background:#061721;border-radius:12px;overflow:hidden;margin:10px 0';
    hint.style.cssText='font:bold 18px/1.3 system-ui;color:white;margin:10px 0;min-height:2.6em;flex:1;display:grid;place-items:center';
    hint.setAttribute('role','status');
    video.defaultMuted=video.muted=video.playsInline=video.autoplay=true;
    video.setAttribute('playsinline','');video.setAttribute('muted','');
    const dimensions='width:100%;height:clamp(155px,calc(100dvh - 260px),59dvh);object-fit:contain;display:block;max-width:none';
    video.style.cssText=photo.style.cssText=dimensions;
    overlay.style.cssText=dimensions+';position:absolute;inset:0;pointer-events:none';
    overlay.setAttribute('aria-hidden','true');
    bar.max=total;bar.value=0;bar.style.cssText='width:100%;height:9px;display:block;accent-color:#58e6b1';
    bar.setAttribute('aria-label','Scharf erfasste Bereiche');
    actions.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;gap:8px';
    note.style.cssText='display:block;color:#ccdeea;font:14px/1.35 system-ui;margin-top:8px';
    top.append(title,count);dialog.append(top,frame,bar,guide,actions,note);
    const ctx=probe.getContext('2d',{willReadFrequently:true});
    let stream,timer,done=false,anchor,track,watch,serial=0,mosaic;
    function control(label,run,primary=false){
      const btn=element('button',label);btn.type='button';
      btn.style.cssText='min-height:46px;padding:10px 13px;border:0;border-radius:13px;font:650 16px system-ui;color:#10273a;background:'+(primary?'#65ecd0;flex:1 0 95%':'#eef5fc');
      btn.onclick=run;return btn;
    }
    function clear(){
      mosaic?.release();mosaic=null;anchor=null;overlay.width=0;bar.value=0;count.textContent='';
    }
    function stop(){
      serial++;clearTimeout(timer);clearTimeout(watch);
      if(track)track.onended=null;
      stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
      mosaic?.release();mosaic=null;
    }
    function finish(value,error){
      if(done)return;
      done=true;stop();signal.removeEventListener('abort',cancel);
      document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',cancel);
      dialog.remove();photo.width=probe.width=overlay.width=0;
      if(error)reject(new Error(error));else resolve(value);
    }
    function cancel(){finish(null);}
    function hide(){if(document.hidden)cancel();}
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
      stop();map.hidden=true;bar.style.display='none';frame.replaceChildren(photo);frame.style.overflow='auto';
      const duplicate=previous.some(s=>similar(s,anchor.signature));
      const zoom=control('Größer',()=>{
        const large=zoom.textContent==='Größer';
        photo.style.width=large?'200%':'100%';photo.style.height=large?'auto':'clamp(155px,calc(100dvh - 260px),59dvh)';
        zoom.textContent=large?'Kleiner':'Größer';
      });
      frame.style.maxHeight='59dvh';
      const redo=control('Noch mal',start);
      const accept=()=>{
        hint.textContent=complete?'Ist alles drauf?':'Noch nicht alles ist scharf. Prüfe das Bild.';
        note.textContent=practice?'Nur auf diesem Gerät.':recognition?
          'Nur erfundene Texte. Beim Tippen auf „Speichern und lesen lassen“ geht diese Seite an die KI.':
          'Erst beim Speichern wird das Foto übertragen.';
        const text=practice?'In die Vorschau':recognition?'Speichern und lesen lassen':'Seite speichern';
        actions.replaceChildren(control(text,()=>save(false),true));
        if(number<8&&!recognition)actions.append(control(practice?'Vorschau & nächste Seite':'Speichern & nächste Seite',()=>save(true)));
        actions.append(redo,zoom,exit);
      };
      if(duplicate){
        hint.textContent='Hast du diese Seite schon gescannt?';
        actions.replaceChildren(redo,control('Es ist eine andere Seite',accept),exit);
      }else accept();
    }
    async function start(){
      stop();clear();const token=serial,hold=stability();
      map.hidden=true;bar.style.display='block';photo.style.cssText=dimensions;frame.style.overflow='hidden';
      frame.replaceChildren(video,overlay);actions.replaceChildren(exit);
      hint.textContent='Die Kamera startet …';
      note.textContent='Zeig erst alle vier Ecken. Dann folge dem gelben Feld.';
      const fail=()=>finish(null,'Kamera nicht verfügbar. Bitte nutze „Seite fotografieren“ oder wähle ein Bild.');
      try{
        watch=setTimeout(fail,15000);
        const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1920}},audio:false});
        if(token!==serial){media.getTracks().forEach(t=>t.stop());return;}
        stream=media;track=media.getVideoTracks()[0];track.onended=fail;
        video.srcObject=media;await video.play();
        if(token!==serial)return;
        let last=-1,started=0,misses=0,sourceWidth=0,sourceHeight=0;
        let pause=null,complete=false;
        const flashes=Array(total).fill(0);
        const finishScan=control('Fertig',()=>review(true),true);
        function tick(){
          if(token!==serial)return;
          try{
            const w=video.videoWidth,h=video.videoHeight;
            if(w&&h&&video.readyState>=2&&video.currentTime!==last){
              last=video.currentTime;clearTimeout(watch);watch=setTimeout(fail,8000);
              const scale=512/Math.max(w,h),now=performance.now();
              const width=Math.round(w*scale),height=Math.round(h*scale);
              if(sourceWidth!==w||sourceHeight!==h){
                sourceWidth=w;sourceHeight=h;
                clear();pause=null;complete=false;map.hidden=true;flashes.fill(0);hold({},now);probe.width=width;probe.height=height;actions.replaceChildren(exit);
              }
              ctx.drawImage(video,0,0,width,height);
              const pixels=ctx.getImageData(0,0,width,height),im=gray(pixels);
              let result=inspect(pixels);
              if(result.box&&(result.box[3]-result.box[1])/scale<900)result={hint:'Geh näher ran. Zeig noch alle vier Ecken.'};
              let text=result.hint||'Gut so. Halt kurz still.';
              if(!anchor&&hold(result,now)>=3){
                anchor=result;started=now;misses=0;
                mosaic=collect(photo,video,im,anchor.box);
                actions.replaceChildren(control('Neu starten',start),exit);
              }
              if(anchor){
                const state=mosaic.update(im,result.box);
                for(const i of state.improved||[])flashes[i]=now+470;
                text=state.hint;
                drawOverlay(overlay,im,anchor.box,state,flashes.map(t=>t>now));
                drawMap(map,im,anchor.box,state);map.hidden=false;
                bar.value=state.good.filter(Boolean).length;
                count.textContent=bar.value+' von '+total+' erfasst';
                if(state.complete&&!complete){
                  complete=true;
                  actions.replaceChildren(finishScan,exit);
                }
                if(complete){
                  // Auto-finish only on a stable overview. A slow sweep must
                  // stay live, even when the last visible tile turns green.
                  const [l,t,r,b]=anchor.box;
                  const corners=state.m&&[[l,t],[r,t],[l,b],[r,b]].map(([x,y])=>project(state.m,x,y));
                  const full=state.resting&&result.box&&corners&&
                    corners.every(([u,v])=>u>0&&v>0&&u<width&&v<height);
                  // Measure against the beginning of the pause too, so very
                  // slow cumulative movement cannot end a pass prematurely.
                  if(!full)pause=null;
                  else if(!pause||state.improved?.length||corners.some(([u,v],i)=>
                    Math.hypot(u-pause.corners[i][0],v-pause.corners[i][1])>5)){
                    pause={since:now,corners};
                  }
                  text=full?'Alles grün! Halte kurz still.':'Alles grün! Zeig das ganze Blatt oder tippe auf „Fertig“.';
                  note.textContent='Ich suche weiter nach schärferen Bildern.';
                  if(full&&now-pause.since>=2100){review(true);return;}
                }else{
                  note.textContent='Grün ist erfasst. Zeig das gelbe Feld näher.';
                  misses=state.m?0:misses+1;
                  if(misses>=7)text='Zeig wieder alle vier Ecken. Neues Blatt? Tippe auf „Neu starten“.';
                }
                if(!complete&&now-started>6500&&actions.childElementCount===2)
                  actions.prepend(control('Bild prüfen',()=>review(false)));
              }
              if(hint.textContent!==text)hint.textContent=text;
            }
            timer=setTimeout(tick,140);
          }catch{fail();}
        }
        tick();
      }catch{if(token===serial)fail();}
    }
    start();
  });
}
