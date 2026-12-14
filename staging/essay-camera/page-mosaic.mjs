// Coordinates are in the first full-page preview. Only measured camera pixels
// enter the mosaic. The small reference is immutable until a deliberate restart.
export const cols=4, rows=6, total=cols*rows;
const identity=[1,0,0,1,0,0];
export const project=([a,b,c,d,e,f],x,y)=>[a*x+c*y+e,b*x+d*y+f];
const square=x=>x*x;
export function gray({width,height,data}){
  const values=new Uint8Array(width*height);
  for(let i=0,j=0;i<values.length;i++,j+=4)values[i]=(data[j]+data[j+1]*2+data[j+2])>>2;
  return {width,height,values};
}
function sample(image,x,y){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,k=i+j*image.width,a=image.values;
  return (a[k]*(1-u)+a[k+1]*u)*(1-v)+(a[k+image.width]*(1-u)+a[k+image.width+1]*u)*v;
}
export function landmarks(im,[l,t,r,b],nx=8,ny=11){
  const list=[];
  for(let iy=0;iy<ny;iy++)for(let ix=0;ix<nx;ix++){
    const x=Math.round(l+(r-l)*(ix+.5)/nx),y=Math.round(t+(b-t)*(iy+.5)/ny);
    if(x<11||y<11||x+11>=im.width||y+11>=im.height)continue;
    let sum=0,p=[];
    for(let j=-10;j<=10;j+=2)for(let i=-10;i<=10;i+=2){
      const v=im.values[(y+j)*im.width+x+i];sum+=v;p.push(v);
    }
    const mean=sum/p.length;
    let power=0;
    for(let i=0;i<p.length;i++){p[i]-=mean;power+=p[i]*p[i];}
    if(power>p.length*25)list.push({x,y,p,power});
  }
  return list;
}
// Normalized cross-correlation tolerates exposure changes. Compare each new
// frame to the anchor, never chain it to a potentially drifting previous image.
export function match(im,m,point){
  const [u,v]=project(m,point.x,point.y),offsets=[];
  const stride=im.width,limit=Math.ceil(11*Math.max(Math.abs(m[0])+Math.abs(m[2]),Math.abs(m[1])+Math.abs(m[3])))+1;
  for(let j=-10;j<=10;j+=2)for(let i=-10;i<=10;i+=2)
    offsets.push(Math.round(i*m[0]+j*m[2])+stride*Math.round(i*m[1]+j*m[3]));
  const {p,power}=point;
  let best=.38,bx,by;
  function score(x,y){
    if(x<limit||y<limit||x>=stride-limit||y>=im.height-limit)return -1;
    let dot=0,s=0,ss=0;
    const k=x+stride*y;
    for(let i=0;i<p.length;i++){
      const a=im.values[k+offsets[i]];
      dot+=p[i]*a;s+=a;ss+=a*a;
    }
    return dot/Math.sqrt(power*Math.max(1,ss-s*s/p.length));
  }
  function search(x,y,r,step){
    for(let j=y-r;j<=y+r;j+=step)for(let i=x-r;i<=x+r;i+=step){
      const value=score(i,j);
      if(value>best){best=value;bx=i;by=j;}
    }
  }
  search(Math.round(u),Math.round(v),18,2);
  if(!bx)return;
  search(bx,by,2,1);
  if(best<.68)return;
  function refine(a,b){return Math.max(-.5,Math.min(.5,(b-a)/(2*Math.max(.001,2*best-a-b))));}
  return {x:point.x,y:point.y,u:bx+refine(score(bx-1,by),score(bx+1,by)),
    v:by+refine(score(bx,by-1),score(bx,by+1)),score:best};
}
function fit(points){
  let x=0,y=0,u=0,v=0;
  for(const p of points){x+=p.x;y+=p.y;u+=p.u;v+=p.v;}
  const n=points.length;x/=n;y/=n;u/=n;v/=n;
  let xx=0,yy=0,xy=0,xu=0,yu=0,xv=0,yv=0;
  for(const p of points){
    const dx=p.x-x,dy=p.y-y;
    xx+=dx*dx;yy+=dy*dy;xy+=dx*dy;xu+=dx*(p.u-u);yu+=dy*(p.u-u);xv+=dx*(p.v-v);yv+=dy*(p.v-v);
  }
  const det=xx*yy-xy*xy;
  if(det<1)return;
  const a=(xu*yy-yu*xy)/det,b=(xv*yy-yv*xy)/det,c=(yu*xx-xu*xy)/det,d=(yv*xx-xv*xy)/det;
  if(a<.68||a>2.65||Math.abs(a-d)>.09*a||Math.abs(b+c)>.09*a||Math.abs(b)>.26*a||Math.abs(c)>.26*a)return;
  return [a,b,c,d,u-a*x-c*y,v-b*x-d*y];
}
function inliers(m,matches,tol){
  return matches.filter(p=>{
    const [u,v]=project(m,p.x,p.y);
    return square(u-p.u)+square(v-p.v)<tol*tol;
  });
}
function estimate(matches,box){
  const n=matches.length;
  if(n<7)return;
  let chosen=[],seed=31;
  const pick=()=>matches[(seed=seed*16807%2147483647)%n];
  for(let i=0;i<95;i++){
    const m=fit([pick(),pick(),pick()]);
    if(!m)continue;
    const group=inliers(m,matches,1.8);
    if(group.length>chosen.length)chosen=group;
  }
  if(chosen.length<7||chosen.length<n*.64)return;
  let m=fit(chosen);
  if(!m)return;
  chosen=inliers(m,matches,1.15);
  if(chosen.length<7||chosen.length<n*.58)return;
  const span=k=>Math.max(...chosen.map(p=>p[k]))-Math.min(...chosen.map(p=>p[k]));
  if(span('x')<(box[2]-box[0])*.23||span('y')<(box[3]-box[1])*.16)return;
  m=fit(chosen);
  if(m)return {m,chosen};
}
export function soften(im){
  const {width:w,values:src}=im,values=src.slice();
  for(let i=w+1;i<src.length-w-1;i++)
    values[i]=(4*src[i]+2*(src[i+1]+src[i-1]+src[i+w]+src[i-w])+src[i-w-1]+src[i-w+1]+src[i+w-1]+src[i+w+1])>>4;
  return {...im,values};
}
// Re-acquire after the user starts close or moves faster than the local tracker.
// Search coarse scales with a sparse contrast template, then use the normal
// landmark consensus, stroke and local alignment checks before accepting pixels.
export function recover(reference,frame,[l,t,r,b]){
  const {width:w,height:h}=frame;
  const samples=[];
  for(let y=22;y<h-16;y+=Math.floor(h/22))for(let x=19;x<w-16;x+=Math.floor(w/18)){
    const a=sample(frame,x,y);
    if(a>75)samples.push([x-w/2,y-h/2,a]);
  }
  if(samples.length<80)return [];
  const mean=samples.reduce((s,p)=>s+p[2],0)/samples.length;
  const byInk=samples.map(p=>[p[0],p[1],p[2]-mean]).sort((a,b)=>a[2]-b[2]);
  if(byInk[5][2]>-6)return [];
  const subset=byInk.slice(0,32).concat(byInk.filter((_,i)=>i>=32&&i%12===0));
  const avg=subset.reduce((s,p)=>s+p[2],0)/subset.length;
  const weights=subset.map(p=>p[2]-avg),n=weights.length;
  const energy=weights.reduce((s,v)=>s+v*v,0);
  const guesses=[],src=reference.values;
  for(let z=.94;z<2.66;z*=1.039){
    const offsets=subset.map(([x,y])=>Math.round(x/z)+Math.round(y/z)*w);
    const edgeX=Math.ceil((w/2-12)/z),edgeY=Math.ceil((h/2-12)/z);
    const peaks=[];
    for(let y=Math.max(t,edgeY);y<Math.min(b,h-edgeY);y+=2){
      let top=.33,px;
      for(let x=Math.max(l,edgeX);x<Math.min(r,w-edgeX);x+=2){
        let s=0,ss=0,dot=0;
        for(let i=0,k=y*w+x;i<n;i++){
          const v=src[k+offsets[i]];
          s+=v;ss+=v*v;dot+=v*weights[i];
        }
        if(dot<=0||ss-s*s/n<12*n)continue;
        const score=dot/Math.sqrt(energy*(ss-s*s/n));
        if(score>top){top=score;px=x;}
      }
      if(px)peaks.push({top,px,py:y});
    }
    peaks.sort((a,b)=>b.top-a.top);
    for(const {px,py} of peaks.slice(0,6)){
    let score=.15,m;
    // Refine the offset with the full template. Repeated lines can give a
    // strong but horizontally displaced coarse match.
    const all=samples.map(([x,y])=>Math.round(x/z)+Math.round(y/z)*w);
    const wt=samples.map(p=>p[2]-mean),power=wt.reduce((v,k)=>v+k*k,0);
    for(let y=Math.max(edgeY,py-5);y<=Math.min(h-edgeY-1,py+5);y++)
      for(let x=Math.max(edgeX,px-22);x<=Math.min(w-edgeX-1,px+22);x++){
        let s=0,ss=0,dot=0;
        for(let i=0,k=y*w+x;i<all.length;i++){
          const v=src[k+all[i]];
          s+=v;ss+=v*v;dot+=wt[i]*v;
        }
        const corr=dot/Math.sqrt(power*(ss-s*s/all.length));
        if(corr>score){score=corr;m=[z,0,0,z,w/2-x*z,h/2-y*z];}
      }
    if(m){
      let mismatch=0,checked=0;
      for(let y=5;y<h;y+=12)for(let x=5;x<w;x+=12){
        const u=(x-m[4])/z,v=(y-m[5])/z;
        const margin=Math.min(u-l,r-u,v-t,b-v);
        if(margin>10||Math.abs(margin)<4)continue;
        checked++;
        if((margin<0)!==(frame.values[y*w+x]<110))mismatch++;
      }
      if(mismatch<Math.max(8,checked*.18))guesses.push({score,m});
    }
    }
  }
  return guesses.sort((a,b)=>b.score-a.score).slice(0,4).map(g=>g.m);
}

export function track(reference,box){
  reference=soften(reference);
  const features=landmarks(reference,box);
  let pose=identity,misses=0;
  return (frame,overview,wide=false)=>{
    if(frame.width!==reference.width||frame.height!==reference.height)return;
    frame=soften(frame);
    const [l,t,r,b]=box;
    const attempts=[pose];
    if(overview){
      const [x,y,w,h]=overview;
      const a=(w-x)/(r-l),d=(h-y)/(b-t);
      attempts.unshift([a,0,0,d,x-l*a,y-t*d]);
    }
    if(wide)attempts.push(...recover(reference,frame,box));
    for(const prediction of attempts){
      const solution=estimate(features.map(p=>match(frame,prediction,p)).filter(Boolean),box);
      if(!solution)continue;
      const {m,chosen}=solution;
      // Do not jump a paragraph on repeated text. Dark table beyond a
      // candidate edge must agree with the overview, even if the text repeats.
      let outside=0,wrong=0;
      for(let j=6;j<frame.height;j+=9)for(let i=6;i<frame.width;i+=9){
        const [a,b1,c,d,e,f]=m,det=a*d-b1*c;
        const x=((i-e)*d-(j-f)*c)/det,y=((j-f)*a-(i-e)*b1)/det;
        const border=Math.min(x-l,r-x,y-t,b-y);
        if(Math.abs(border)<6)continue;
        const value=frame.values[j*frame.width+i];
        if(border<0){outside++;if(value>140)wrong++;}
        else if((i<=7||j<=7||i>=frame.width-10||j>=frame.height-10)&&value<80)wrong++;
      }
      if(wrong>Math.max(16,outside*.26))continue;
      // Reject a new sheet with an identical printed heading or ruling.
      let checked=0,different=0,ink=0;
      for(let y=t+5;y<b-5;y+=3)for(let x=l+5;x<r-5;x+=3){
        const [u,v]=project(m,x,y);
        if(u<3||v<3||u>=frame.width-3||v>=frame.height-3)continue;
        const p=reference.values[x+y*reference.width],q=sample(frame,u,v);
        checked++;if(p<172||q<172)ink++;
        if(Math.abs(p-q)>62)different++;
      }
      if(checked<1000||different>Math.max(14,ink*.33))continue;
      pose=m;misses=0;return {m,chosen};
    }
    // A one-line last page cannot span enough landmarks to estimate a
    // free affine transform. Use the four detected edges only if the
    // high-pass writing pattern independently confirms the same sheet.
    if(overview){
      const m=attempts[0];
      if(Math.abs(m[0]-m[3])<.055&&m[0]>.78&&m[0]<1.24){
        let aa=0,bb=0,ab=0,n=0;
        for(let y=t+9;y<b-9;y++)for(let x=l+9;x<r-9;x++){
          const u=m[0]*x+m[4],v=m[3]*y+m[5];
          const k=y*frame.width+x,src=reference.values;
          const p=Math.max(0,Math.max(src[k-4],src[k+4],src[k-frame.width*4],src[k+frame.width*4])-src[k]-9);
          const q=Math.max(0,Math.max(sample(frame,u-4,v),sample(frame,u+4,v),sample(frame,u,v-4),sample(frame,u,v+4))-sample(frame,u,v)-9);
          if(!p&&!q)continue;
          n++;aa+=p*p;bb+=q*q;ab+=p*q;
        }
        if(n>45&&ab/Math.sqrt(aa*bb)>.88){pose=m;misses=0;return {m,chosen:[]};}
      }
    }
    if(++misses>=4)pose=identity;
  };
}
export function region(box,i){
  const [x,y,r,b]=box,w=(r-x)/cols,h=(b-y)/rows;
  return [x+i%cols*w,y+Math.floor(i/cols)*h,w,h];
}
// Evaluate edge spread in actual image pixels. Ink density alone and legibility
// never count as focus. Flat paper is only accepted alongside sharp writing.
export function quality(im,rect){
  const [x,y,w,h]=rect,src=im.values,s=im.width;
  let n=0,sum=0,dark=0,clipped=0,soft=0,strong=0,features=0,contrast=0,peak=0,edge=0,across=0,down=0;
  const stopX=Math.floor(x+w)-3,stopY=Math.floor(y+h)-3;
  for(let j=Math.ceil(y)+3;j<stopY;j+=2)for(let i=Math.ceil(x)+3;i<stopX;i+=2){
    const k=j*s+i,v=src[k];sum+=v;n++;
    if(v<112)dark++;
    if(v>=253)clipped++;
    const dx=Math.abs(src[k+2]-src[k-2]),dy=Math.abs(src[k+2*s]-src[k-2*s]);
    const d=dx>dy?1:s,wide=Math.max(dx,dy);
    if(wide<14)continue;
    features++;contrast+=wide;if(dx>dy)across++;else down++;
    const sharp=Math.max(Math.abs(src[k]-src[k-d]),Math.abs(src[k+d]-src[k]),Math.abs(src[k+2*d]-src[k+d]),Math.abs(src[k-d]-src[k-2*d]));
    edge+=Math.min(wide,sharp);
    if(sharp>peak)peak=sharp;
    if(sharp>=12&&sharp>=wide*.4)strong++;
    if(sharp<wide*.32)soft++;
  }
  const light=sum/Math.max(1,n),flat=features<Math.max(7,n*.0008);
  const shaded=light<135||dark>n*.21;
  const glare=clipped>n*.35&&clipped<n*.99&&light<248;
  const score=flat?0:strong/features;
  const focused=!flat&&score>=.37&&soft<features*.45&&peak>19&&contrast/features>20;
  // Include normalized edge steepness even when the binary focus test saturates.
  const detail=flat?0:score*.55+edge/contrast*.45;
  return {flat,light,focused,shaded,glare,score,detail,features,axes:Math.min(across,down),clipped:clipped/n};
}


// Sub-pixel tracking errors are magnified in the full-size image. Only copy a
// tile if its strokes line up locally; use the reference for unconfirmed areas.
export function align(ref,next,[x,y,w,h]){
  const stride=ref.width,points=[],a=ref.values,b=next.values;
  for(let j=y+5;j<y+h-5;j+=3)for(let i=x+5;i<x+w-5;i+=3){
    const k=j*stride+i;
    if(Math.abs(a[k-2]-a[k+2])+Math.abs(a[k-stride*2]-a[k+stride*2])>30)points.push(k);
  }
  if(points.length<10)return;
  let min=Infinity,dx=0,dy=0;
  for(let v=-4;v<=4;v++)for(let u=-4;u<=4;u++){
    const offset=v*stride+u;
    let err=0;
    for(let i=0;i<points.length;i+=2){
      const k=points[i];err+=Math.abs(a[k]-b[k+offset]);
    }
    const loss=2*err/points.length+.25*(u*u+v*v);
    if(loss<min){min=loss;dx=u;dy=v;}
  }
  if(min>56||Math.abs(dx)===4||Math.abs(dy)===4)return;
  // Do not admit a different word or an occlusion merely because the ruling matches.
  // Compare local ink distribution at the same scale even for a blurred anchor.
  let aa=0,bb=0,ab=0,sa=0,sb=0,n=0;
  for(let j=y+5;j<y+h-5;j+=7)for(let i=x+5;i<x+w-5;i+=7){
    const k=j*stride+i;
    let u=0,v=0;
    for(let row=-4;row<=4;row+=2)for(let col=-4;col<=4;col+=2){
      const offset=k+row*stride+col;
      u+=a[offset];v+=b[offset+dy*stride+dx];
    }
    aa+=u*u;bb+=v*v;ab+=u*v;sa+=u;sb+=v;n++;
  }
  const normalized=(ab-sa*sb/n)/Math.sqrt((aa-sa*sa/n)*(bb-sb*sb/n));
  if(!(normalized>(min>45 ? .90 : .81)))return;
  return [dx,dy];
}
function sameStrokes(ref,other,[x,y,w,h],[dx,dy]){
  const stride=ref.width;
  let diff=0,n=0;
  for(let j=y+5;j<y+h-5;j+=2)for(let i=x+5;i<x+w-5;i+=2){
    const k=j*stride+i,p=ref.values[k],q=other.values[k+dx+stride*dy];
    if(Math.min(p,q)<170){n++;if(Math.abs(p-q)>30)diff++;}
  }
  return n>15&&diff<n*.035;
}
export function collect(photo,video,refFrame,box,{continuous=false}={}){
  const [l,t,r,b]=box,sx=video.videoWidth/refFrame.width,sy=video.videoHeight/refFrame.height;
  const scale=Math.min(sx,sy,2050/(b-t)),pad=Math.ceil(.055*(r-l));
  const ox=l-pad,oy=t-pad;
  const stage=document.createElement('canvas'),ctx=stage.getContext('2d',{willReadFrequently:true});
  const out=photo.getContext('2d');
  photo.width=stage.width=Math.round((r-l+pad*2)*scale);
  photo.height=stage.height=Math.round((b-t+pad*2)*scale);
  const rects=Array.from({length:total},(_,i)=>{
    const [x,y,w,h]=region(box,i);
    // Keep a narrow paper rim, but exclude the table from sharpness estimates.
    const left=Math.round((x-ox)*scale),top=Math.round((y-oy)*scale);
    return [left,top,Math.round((x+w-ox)*scale)-left,Math.round((y+h-oy)*scale)-top];
  });
  const locate=track(refFrame,box);
  const good=Array(total).fill(false),observations=Array(total).fill(0);
  const best=Array(total).fill(null);
  const owners=Array(total).fill(0);
  let ref,initial,previousPose,frames=0,tries=0,sequence=0;
  function evidence(){
    const counts=new Set(owners.filter(Boolean));
    if(owners.some(Boolean))counts.add(1); // the full-page reference also supplies the rim
    return {sources:counts.size,owners:owners.slice(),frames};
  }
  function paint([a,b,c,d,e,f],source){
    const sx=(source.videoWidth||source.width)/refFrame.width,sy=(source.videoHeight||source.height)/refFrame.height;
    const s=scale/(a*d-b*c);
    ctx.setTransform(s*d/sx,-s*b/sx,-s*c/sy,s*a/sy,s*(c*f-d*e)-ox*scale,s*(b*e-a*f)-oy*scale);
    ctx.fillStyle='white';ctx.fillRect(-video.videoWidth,-video.videoHeight,video.videoWidth*3,video.videoHeight*3);
    ctx.drawImage(source,0,0);
    return gray(ctx.getImageData(0,0,stage.width,stage.height));
  }
  function update(frame,overview,saved){
    const id=++sequence;
    const first=!ref;
    const finder=saved?track(refFrame,box):locate;
    const solution=first?{m:identity}:finder(frame,overview,!!saved||tries%6===2);
    if(!solution&&saved)return;
    if(!saved)tries=solution?0:tries+1;
    if(!solution){previousPose=null;observations.fill(0);return {good,hint:'Zeig wieder das ganze Blatt. Halte es gerade.'};}
    const {m}=solution;
    const drift=first||saved?0:!previousPose?Infinity:Math.max(...[[l,t],[l,b],[r,t],[r,b]].map(([x,y])=>{
      const [u,v]=project(m,x,y),[p,q]=project(previousPose,x,y);
      return Math.hypot(u-p,v-q);
    }));
    if(!saved)previousPose=m;
    // A slow pan is valid if the strokes still align. Pausing controls auto-finish only.
    if(drift>14){observations.fill(0);return {good,m,resting:false,hint:'Bewege dich etwas langsamer.'};}
    const improved=[];
    const current=paint(m,saved||video);
    if(first){ref=current;out.drawImage(stage,0,0);}
    const measures=rects.map(([x,y,w,h],i)=>{
      const [px,py,pw,ph]=region(box,i);
      if(![[px,py],[px+pw,py],[px,py+ph],[px+pw,py+ph]].every(([x,y])=>{
        const [u,v]=project(m,x,y);return u>3&&v>3&&u<frame.width-3&&v<frame.height-3;
      }))return null;
      const inset=Math.ceil(scale*1.5);
      return quality(current,[x+inset,y+inset,w-2*inset,h-2*inset]);
    });
    const exposed=measures.filter(Boolean).map(q=>q.clipped).sort((a,b)=>a-b);
    const typical=exposed[Math.floor(exposed.length/2)]??0;
    for(const q of measures)if(q&&q.clipped>typical+.32)q.glare=true;
    if(first)initial=measures;
    const hasFocus=measures.some(q=>q?.focused&&!q.shaded&&!q.glare);
    // The full first exposure already fills the canvas. Never overwrite the
    // mosaic wholesale later: a sharp bottom must not degrade a sharper top.
    measures.forEach((q,i)=>{
      const prior=best[i];
      // The first image fixes the geometry and supplies the margins. For a live
      // scan, require another exposure for every tile. Keep a sharper first
      // tile when later ones blur. Never infer coverage from a single still.
      if(first&&continuous)return;
      if(!q||!hasFocus||q.shaded||q.glare||!initial[i]||
        !(q.focused||q.flat&&initial[i].flat&&!initial[i].shaded&&!initial[i].glare)){
        observations[i]=0;return;
      }
      if(prior){
        // Keep green sticky. Reject focus noise, large illumination changes,
        // new markings on blank paper and strokes lost to clipping.
        if(!prior.focused||!q.focused||q.detail<prior.detail+.032||
            Math.abs(q.light-initial[i].light)>19||q.clipped>prior.clipped+.09||
            q.features<prior.features*.48||q.features>prior.features*1.6){
          observations[i]=0;return;
        }
      }
      if(first||q.flat&&initial[i].flat){
        if(!first){
          const [x,y,w,h]=rects[i];
          if(Math.abs(q.light-initial[i].light)>18)return;
          if(!continuous){owners[i]=1;good[i]=true;best[i]=q;return;}
          out.save();out.globalAlpha=.5;out.drawImage(stage,x,y,w,h,x,y,w,h);out.restore();
        }
        owners[i]=id;good[i]=true;best[i]=q;return;
      }
      if(!saved&&++observations[i]<(continuous&&!prior&&initial[i].focused?1:2))return;
      const offset=align(ref,current,rects[i]);
      if(!offset)return;
      const [x,y,w,h]=rects[i];
      const original=initial[i];
      if(continuous&&!prior&&original.focused&&!original.shaded&&!original.glare&&
          (original.detail>q.detail+.012||Math.abs(original.detail-q.detail)<=.012&&
            Math.abs(original.light-q.light)<12)){
        // Denoise two genuinely aligned exposures for equally sharp writing.
        // Do not blend if motion or an occlusion changed the stroke pixels.
        if(Math.abs(original.detail-q.detail)<=.012&&sameStrokes(ref,current,rects[i],offset)){
          out.save();out.globalAlpha=.5;
          out.drawImage(stage,x+offset[0],y+offset[1],w,h,x,y,w,h);out.restore();
          owners[i]=id;
        }else owners[i]=1;
        good[i]=true;best[i]=original;return;
      }
      out.drawImage(stage,x+offset[0],y+offset[1],w,h,x,y,w,h);
      owners[i]=id;
      if(prior)improved.push(i);
      good[i]=true;best[i]=q;observations[i]=0;
    });
    frames++;
    const pending=good.map((done,i)=>done?-1:i).filter(i=>i>=0);
    const next=pending.find(i=>measures[i]?.shaded||measures[i]?.glare)??pending.find(i=>measures[i])??pending[0];
    const q=measures[next];
    const where=['oben','in der Mitte','unten'][Math.floor(next/8)];
    const side=next%cols<2?'links':'rechts';
    const hint=!pending.length?'Alles grün. Geschafft!':!q?'Geh etwas zurück. Zeig das ganze Blatt.':
        q.shaded?'Mach Licht. Nimm die Hand vom Blatt.':q.glare?'Kippe das Gerät ein wenig. Es spiegelt.':
        frames<4||q.focused&&observations[next]<3?'Halt kurz still.':'Zeig mir '+where+' '+side+' etwas näher.';
    return {good,m,hint,next,improved,resting:drift<2.6,complete:!pending.length&&(!continuous||frames>=3),...evidence()};
  }
  return {update,evidence,release(){stage.width=stage.height=0;ref=null;}};
}

