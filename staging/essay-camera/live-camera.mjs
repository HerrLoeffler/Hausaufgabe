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
import {borders,corners,createPage,paint,NX,NY,N} from './sheet-plane.mjs';

function cacheDetails(source,im,cache,now){
  if(cache.length&&now-cache.at(-1).now<350)return;
  const q=quality(im,[4,4,im.width-8,im.height-8]);
  if(q.features<45||q.axes<8)return;
  const shot=element('canvas');
  shot.width=source.width;shot.height=source.height;
  shot.getContext('2d',{willReadFrequently:true}).drawImage(source,0,0);
  if(cache.length>=3)cache.splice(1,1)[0].shot.width=0;
  cache.push({shot,im,now});
}

function direction(mask){
  const areas=Array(9).fill(0);
  for(let i=0;i<N;i++)if(!mask[i])areas[Math.floor(i/(NX*NY/3))*3+Math.floor(i%NX*3/NX)]++;
  const i=areas.indexOf(Math.max(...areas));
  return ['oben links','oben','oben rechts','links','in der Mitte','rechts','unten links','unten','unten rechts'][i];
}

export function scanPage({number,previous=[],signal,practice=false,recognition=false}){
  return new Promise((resolve,reject)=>{
    const dialog=element('dialog'),title=element('strong','Seite '+number),
      hint=element('div'),video=element('video'),photo=element('canvas'),probe=element('canvas'),
      bar=element('progress'),actions=element('div'),frame=element('div'),overlay=element('canvas');
    const guide=element('div'),map=element('canvas');
    guide.style.cssText='display:flex;align-items:center;gap:12px;min-height:70px';
    map.width=NX;map.height=NY;
    const tiny=map.getContext('2d'),mini=tiny.createImageData(NX,NY);
    const shot=element('canvas'),source=shot.getContext('2d',{willReadFrequently:true});
    const shown=overlay.getContext('2d');
    map.style.cssText='flex:none;width:50px;height:71px;background:#10273a;border-radius:4px';
    map.setAttribute('aria-hidden','true');map.hidden=true;
    guide.append(map,hint);
    const top=element('div'),count=element('span'),note=element('small');
    dialog.setAttribute('aria-label','Aufsatz scannen');
    dialog.style.cssText='width:min(97vw,620px);max-width:97vw;max-height:97dvh;box-sizing:border-box;padding:14px;border:0;border-radius:20px;background:#10273a;color:white;font:16px/1.35 system-ui;text-align:center;overflow:auto;color-scheme:dark';
    top.style.cssText='display:flex;align-items:center;justify-content:space-between;font-size:19px';
    title.style.color='white';count.style.cssText='font-size:15px;color:#90f2ce;font-weight:650;font-variant-numeric:tabular-nums';
    frame.style.cssText='position:relative;isolation:isolate;background:#061721;border-radius:12px;overflow:hidden;margin:10px 0';
    hint.style.cssText='font:bold 18px/1.3 system-ui;color:white;margin:10px 0;min-height:2.6em;min-width:0;max-height:none;white-space:normal;overflow:visible;overflow-wrap:anywhere;flex:1;display:block';
    hint.setAttribute('role','status');
    video.defaultMuted=video.muted=video.playsInline=video.autoplay=true;
    video.setAttribute('playsinline','');video.setAttribute('muted','');
    const dimensions='width:100%;height:clamp(155px,calc(100dvh - 310px),56dvh);object-fit:contain;display:block;max-width:none';
    video.style.cssText=photo.style.cssText=dimensions;
    overlay.style.cssText=dimensions+';position:absolute;inset:0;pointer-events:none;z-index:4;opacity:1;visibility:visible;transform:translateZ(0)';
    overlay.setAttribute('aria-hidden','true');
    bar.max=N;bar.value=0;bar.style.cssText='width:100%;height:9px;display:block;accent-color:#58e6b1';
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
    const details=[];
    let used=0;
    function dropDetails(){
      for(const v of details)v.shot.width=v.shot.height=0;
      details.length=0;
    }
    function clear(){
      used=0;dropDetails();
      mosaic?.release();mosaic=null;anchor=null;overlay.width=0;bar.value=0;count.textContent='';
    }
    function stop(){
      serial++;dropDetails();shot.width=0;clearTimeout(timer);clearTimeout(watch);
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
      stop();count.textContent=used>1?used+' Bilder kombiniert':'Bild prüfen';map.hidden=true;bar.style.display='none';frame.replaceChildren(photo);frame.style.overflow='auto';
      const duplicate=previous.some(s=>similar(s,anchor.signature));
      const zoom=control('Größer',()=>{
        const large=zoom.textContent==='Größer';
        photo.style.width=large?'200%':'100%';photo.style.height=large?'auto':'clamp(155px,calc(100dvh - 310px),56dvh)';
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
      stop();clear();const token=serial;
      map.hidden=true;bar.style.display='block';photo.style.cssText=dimensions;frame.style.overflow='hidden';
      frame.replaceChildren(video,overlay);actions.replaceChildren(exit);
      hint.textContent='Die Kamera startet …';
      note.textContent='Zeig zuerst das ganze Blatt auf einem dunklen Tisch.';
      const fail=()=>finish(null,'Kamera nicht verfügbar. Bitte nutze „Seite fotografieren“ oder wähle ein Bild.');
      try{
        watch=setTimeout(fail,15000);
        const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1920}},audio:false});
        if(token!==serial){media.getTracks().forEach(t=>t.stop());return;}
        stream=media;track=media.getVideoTracks()[0];track.onended=fail;
        video.srcObject=media;await video.play();
        if(token!==serial)return;
        let last=-1,started=0,lastPaint=0,sourceWidth=0,sourceHeight=0;
        let pause=null,complete=false;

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
                clear();pause=null;complete=false;map.hidden=true;
                probe.width=overlay.width=width;probe.height=overlay.height=height;
                const f=Math.min(1,2200/Math.max(w,h));
                shot.width=Math.round(w*f);shot.height=Math.round(h*f);
                actions.replaceChildren(exit);
              }
              // Sample once. A live video behind a delayed transparent mask
              // would slide out of register even with a perfect homography.
              source.drawImage(video,0,0,shot.width,shot.height);
              ctx.drawImage(shot,0,0,width,height);
              const pixels=ctx.getImageData(0,0,width,height),im=gray(pixels);
              const edges=borders(im);
              let text='Zeig alle vier Ecken des Blatts.';
              if(!anchor&&!edges.H){
                cacheDetails(shot,im,details,now);
                count.textContent='Blatt gesucht';
                note.textContent='Lege das Blatt flach auf einen dunklen Tisch.';
              }
              if(!anchor&&edges.H){
                anchor=inspect(pixels);
                if(!anchor.signature){
                  anchor.signature=Array(192).fill(0);
                  const [l,t]=edges.quad[0],[r,b]=edges.quad[2];
                  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
                    const u=Math.floor((x-l)*12/(r-l)),v=Math.floor((y-t)*16/(b-t));
                    if(u>=0&&u<12&&v>=0&&v<16)anchor.signature[u+12*v]+=Math.max(0,155-im.values[y*width+x]);
                  }
                }
                started=now;mosaic=createPage(photo,im,edges.H);
                actions.replaceChildren(control('Neu starten',start),exit);
              }
              if(anchor){
                const H=mosaic.merge(im,edges,shot);
                if(H&&details.length&&mosaic.frames>=2){
                  const saved=details.shift();
                  mosaic.merge(saved.im,borders(saved.im),saved.shot,true);
                  saved.shot.width=0;
                }
                used=mosaic.sources;
                paint(pixels,mini,mosaic.mask,H,edges);
                tiny.putImageData(mini,0,0);map.hidden=false;
                bar.value=mosaic.count;
                count.textContent=Math.floor(100*mosaic.count/N)+' % gescannt';
                if(mosaic.count===N&&!complete&&!details.length&&mosaic.frames>=3){
                  complete=true;
                  actions.replaceChildren(finishScan,exit);
                }
                if(!H){
                  pause=null;
                  text='Geh langsam zurück zum ganzen Blatt.';
                  note.textContent='Die grünen Stellen bleiben gespeichert.';
                }else if(complete){
                  const p=corners(H);
                  if(!edges.H)pause=null;
                  else if(!pause||p.some(([x,y],i)=>Math.hypot(x-pause.p[i][0],y-pause.p[i][1])>4))
                    pause={p,since:now};
                  text=edges.H?'Alles grün! Halte kurz still.':'Alles grün! Tippe auf „Fertig“.';
                  note.textContent='Ich suche weiter nach schärferen Bildern.';
                  if(pause&&now-pause.since>=2750){review(true);return;}
                }else{
                  text=mosaic.frames<=2?'Blatt gefunden. Kurz stillhalten.':
                    mosaic.count?'Zeig die Stelle '+direction(mosaic.mask)+' näher.':'Halte ruhig. Achte auf gutes Licht.';
                  note.textContent='Grün ist erfasst. Zeig mir die gelben Stellen.';
                }
                if(!complete&&mosaic.frames>1&&now-started>6500&&actions.childElementCount===2)
                  actions.prepend(control('Bild prüfen',()=>review(false)));
              }
              shown.putImageData(pixels,0,0);lastPaint=now;
              if(hint.textContent!==text)hint.textContent=text;
            }
            if(lastPaint&&performance.now()-lastPaint>650){
              shown.clearRect(0,0,overlay.width,overlay.height);
              lastPaint=0;pause=null;
            }
            timer=setTimeout(tick,35);
          }catch{fail();}
        }
        tick();
      }catch{if(token===serial)fail();}
    }
    start();
  });
}
