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
  if(light-dark<34)return {hint:'Zeig alle vier Ecken auf einem dunkleren Tisch.'};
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
  if(l<pad||w-r<=pad||t<pad||h-b<=pad)return {hint:'Lass rund um das Blatt Platz.'};
  // Require continuous paper at the corners, table outside, and contrast across every edge.
  for(let side=0;side<4;side++){
    let misses=0;
    for(let j=0;j<=32;j++){
      const f=.055+j*.89/32;
      const at=d=>gray[Math.round(side<2?t+ph*f:side===2?t+d:b-d)*w+Math.round(side>=2?l+pw*f:side===0?l+d:r-d)];
      const inside=Math.max(at(pad),at(pad-3),at(pad+3));
      if(inside<threshold||at(-pad)>threshold||inside-at(-pad)<26){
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
  if(shadow>pw*ph*.16)return {hint:'Nimm die Hand weg und vermeide Schatten.'};
  if(ink<pw*ph*.001||edges<35)return {hint:'Ich sehe kaum Schrift. Prüfe Licht und Abstand.'};
  const score=Math.sqrt(energy/edges);
  if(score<34)return {hint:'Halte still, bis die Schrift scharf ist.'};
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

// Keep live frames on-device. Hand off only one explicitly approved JPEG.
export function scanPage({number,previous,signal}){
  return new Promise((resolve,reject)=>{
    const dialog=element('dialog'),title=element('strong','Aufsatz · Seite '+number),
      hint=element('p'),video=element('video'),photo=element('canvas'),probe=element('canvas'),
      bar=element('progress'),actions=element('div'),frame=element('div');
    dialog.setAttribute('aria-label','Aufsatz scannen');
    dialog.style.cssText='width:min(94vw,620px);max-height:96dvh;box-sizing:border-box;padding:16px;border:0;border-radius:20px;background:#10273a;color:white;font:16px/1.35 system-ui;text-align:center;overflow:auto';
    frame.style.cssText='background:#061721;border-radius:12px;overflow:auto;margin:10px 0';
    hint.style.cssText='font:bold 18px/1.3 system-ui;color:white;margin:10px 0';
    hint.setAttribute('role','status');
    video.muted=true;video.playsInline=true;video.autoplay=true;
    video.style.cssText=photo.style.cssText='width:100%;height:52dvh;object-fit:contain;vertical-align:middle';
    bar.max=6;bar.value=0;bar.style.cssText='width:100%;accent-color:#53d9be';
    bar.setAttribute('aria-label','Ruhig halten');
    actions.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;gap:8px';
    const note=element('small','Nur Testblätter · Erst beim Speichern wird das Foto übertragen.');
    note.style.cssText='display:block;color:#ccdeea;margin-top:8px';
    dialog.append(title,frame,bar,hint,actions,note);
    const ctx=probe.getContext('2d',{willReadFrequently:true}),full=photo.getContext('2d');
    let stream,timer,done=false,best,track,watch,serial=0;
    function control(label,run,primary=false){
      const btn=element('button',label);btn.type='button';
      btn.style.cssText='min-height:48px;padding:10px 16px;border:0;border-radius:13px;font:600 16px system-ui;color:#10273a;background:'+(primary?'#65ecd0':'#eef5fc');
      btn.onclick=run;return btn;
    }
    function stop(){
      serial++;clearTimeout(timer);clearTimeout(watch);
      if(track)track.onended=null;
      stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
    }
    function finish(value,error){
      if(done)return;
      done=true;stop();signal.removeEventListener('abort',cancel);
      document.removeEventListener('visibilitychange',hide);
      window.removeEventListener('pagehide',cancel);
      dialog.remove();photo.width=probe.width=0;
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
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('pagehide',cancel);
    function save(next){
      actions.replaceChildren();hint.textContent='Foto wird vorbereitet …';
      photo.toBlob(blob=>{
        if(done)return;
        if(!blob||blob.size>6*1024*1024)return finish(null,'Bild zu groß. Bitte nutze „Seite fotografieren“.');
        finish({file:new File([blob],'Seite-'+number+'.jpg',{type:blob.type}),signature:best.signature,next});
      },'image/jpeg',.93);
    }
    function review(){
      stop();bar.hidden=true;frame.replaceChildren(photo);
      const duplicate=previous.some(s=>similar(s,best.signature));
      hint.textContent=duplicate?'Sieht aus wie eine frühere Seite. Prüfe die Reihenfolge.':'Siehst du die Überschrift und die letzte Zeile?';
      const zoom=control('Größer',()=>{
        const large=zoom.textContent==='Größer';
        photo.style.width=large?'200%':'100%';photo.style.height=large?'auto':'52dvh';
        zoom.textContent=large?'Kleiner':'Größer';
      });
      frame.style.maxHeight='52dvh';
      actions.replaceChildren(control('Noch mal',start),zoom,exit);
      const accept=()=>{
        actions.replaceChildren(control('Seite speichern',()=>save(false),true));
        if(number<8)actions.append(control('Speichern & nächste Seite',()=>save(true),true));
        actions.append(control('Noch mal',start),exit);
      };
      if(duplicate)actions.append(control('Es ist eine andere Seite',accept));
      else{
        actions.prepend(control('Seite speichern',()=>save(false),true));
        if(number<8)actions.prepend(control('Speichern & nächste Seite',()=>save(true),true));
      }
    }
    async function start(){
      stop();const token=serial,hold=stability();
      best=null;bar.value=0;bar.hidden=false;
      photo.style.width='100%';photo.style.height='52dvh';frame.replaceChildren(video);
      actions.replaceChildren(exit);hint.textContent='Erlaube die Kamera oder nutze ein Foto.';
      const fail=()=>finish(null,'Kamera nicht verfügbar. Bitte nutze „Seite fotografieren“ oder wähle ein Bild.');
      try{
        const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1920}},audio:false});
        if(token!==serial){media.getTracks().forEach(t=>t.stop());return;}
        stream=media;track=media.getVideoTracks()[0];track.onended=fail;
        video.srcObject=media;
        watch=setTimeout(fail,12000);
        await video.play();
        if(token!==serial)return;
        let last=-1;
        function tick(){
          if(token!==serial)return;
          try{
            const w=video.videoWidth,h=video.videoHeight;
            if(w&&h&&video.readyState>=2&&video.currentTime!==last){
              last=video.currentTime;clearTimeout(watch);watch=setTimeout(fail,8000);
              const scale=512/Math.max(w,h);
              probe.width=Math.round(w*scale);probe.height=Math.round(h*scale);
              ctx.drawImage(video,0,0,probe.width,probe.height);
              let result=inspect(ctx.getImageData(0,0,probe.width,probe.height));
              if(result.box&&(result.box[3]-result.box[1])/scale<900)result={hint:'Die Schrift ist zu klein. Geh näher ran oder nutze „Seite fotografieren“.'};
              bar.value=hold(result,performance.now());
              if(bar.value<=1)best=null;
              const text=result.hint||'Gut so! Jetzt stillhalten …';
              if(hint.textContent!==text)hint.textContent=text;
              if(result.box&&(!best||result.score>best.score)){
                const ratio=Math.min(1,2700/Math.max(w,h));
                photo.width=w*ratio;photo.height=h*ratio;
                full.drawImage(video,0,0,photo.width,photo.height);best=result;
              }
              if(bar.value===6)return review();
            }
            timer=setTimeout(tick,160);
          }catch{fail();}
        }
        tick();
      }catch{if(token===serial)fail();}
    }
    start();
  });
}
