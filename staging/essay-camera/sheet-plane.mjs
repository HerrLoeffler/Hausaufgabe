// The same normalized flat sheet drives rectification, sampling and display.
// Coordinates are on [0,1]². All image coordinates refer to the current
// downsampled camera frame, never to the CSS rectangle of a video element.
import {landmarks,match,soften,recover,quality} from './page-mosaic.mjs';

export const NX=105,NY=149,N=NX*NY;
const unit=[[0,0],[1,0],[1,1],[0,1]];
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function point(H,x,y){
  const w=x*H[6]+y*H[7]+H[8];
  return [(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w];
}
export function inverse([a,b,c,d,e,f,g,h,i]){
  const adj=[e*i-f*h,c*h-b*i,b*f-c*e,f*g-d*i,a*i-c*g,c*d-a*f,d*h-e*g,b*g-a*h,a*e-b*d];
  const det=a*adj[0]+b*adj[3]+c*adj[6];
  if(Math.abs(det)>1e-10)return adj.map(v=>v/det);
}
function mul(A,B){
  const R=[];
  for(let i=0;i<9;i+=3)for(let j=0;j<3;j++)
    R.push(A[i]*B[j]+A[i+1]*B[j+3]+A[i+2]*B[j+6]);
  return R;
}
export function corners(H){return unit.map(([x,y])=>point(H,x,y));}
// Eight degrees of freedom. Least squares in normalized coordinates avoids
// ill-conditioning when a zoomed corner is far from the frame centre.
export function solve(pairs){
  const r=Array.from({length:8},()=>new Float64Array(9));
  for(const [x,y,U,V] of pairs){
    const u=U/512,v=V/512;
    for(const a of [[x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]])
      for(let j=0;j<8;j++)if(a[j])for(let k=0;k<9;k++)r[j][k]+=a[j]*a[k];
  }
  const a=solveLinear(r,8);
  if(a)return [...a.map((v,i)=>v*(i<6?512:1)),1];
}
function solveLinear(r,n){
  for(let j=0;j<n;j++){
    let p=j;
    for(let i=j+1;i<n;i++)if(Math.abs(r[i][j])>Math.abs(r[p][j]))p=i;
    [r[j],r[p]]=[r[p],r[j]];
    const d=r[j][j];if(Math.abs(d)<1e-10)return;
    for(let k=j;k<=n;k++)r[j][k]/=d;
    for(let i=0;i<n;i++)if(i!==j){
      const f=r[i][j];for(let k=j;k<=n;k++)r[i][k]-=f*r[j][k];
    }
  }
  return r.map(v=>v[n]);
}
// Fit a boundary from many independent rays. Reject short marks inside the
// sheet, shadows across its middle and page edges cropped out of view.
function line(hits,size,minSpan=.24){
  if(hits.length<10)return;
  let best=[],span=0;
  const step=Math.max(1,Math.floor(hits.length/12));
  for(let i=0;i<hits.length;i+=step)for(let j=i+step;j<hits.length;j+=step){
    const [x,y]=hits[i],[u,v]=hits[j],a=(v-y)/(u-x),b=y-a*x;
    if(Math.abs(a)>.62)continue;
    const c=hits.filter(([x,y])=>Math.abs(a*x+b-y)<2.7);
    if(c.length>best.length)best=c;
  }
  if(best.length<10||best.length<hits.length*.5)return;
  span=best.at(-1)[0]-best[0][0];if(span<size*minSpan)return;
  let x=0,y=0,xx=0,xy=0;
  for(const [u,v] of best){x+=u;y+=v;xx+=u*u;xy+=u*v;}
  const a=(xy-x*y/best.length)/(xx-x*x/best.length);
  return [a,(y-a*x)/best.length];
}
const cross=(x,y)=>{
  if(!x||!y)return;
  const u=(x[1]+x[0]*y[1])/(1-x[0]*y[0]);
  return [u,y[0]*u+y[1]];
};
// A pale desk and a shadowed sheet can sit on the same side of the global
// threshold. Find a sustained local rise with a quiet outside margin. Keep
// the same robust line fit and corner/ink checks as on a dark background.
function contrastEdge(im,side){
  const {width:w,height:h,values:s}=im;
  const along=side%2===0,dim=along?h:w,len=along?w:h;
  const rev=side===1||side===2,hits=[];
  const step=(along?w:1)*(rev?-1:1);
  for(let q=1;q<len-1;q+=3){
    const start=(along?q:q*w)+(rev?(dim-1)*-step:0);
    for(let d=3;d<dim*.53;d++){
      const k=start+d*step;
      if(s[k+step]-s[k-2*step]<13)continue;
      const outer=s[k-3*step],inner=s[k+2*step];
      if(inner<110||inner-outer<18||Math.abs(inner-s[k+6*step])>13)continue;
      if(Math.abs(outer-s[start+Math.max(0,d-9)*step])>12)continue;
      const mid=(outer+inner)*.5;
      if(s[k]<mid||s[k-step]>=mid)continue;
      hits.push([q,rev?dim-d-.5:d-.5,mid]);break;
    }
  }
  const edge=line(hits,len);
  if(!edge)return;
  const levels=hits.filter(([x,y])=>Math.abs(edge[0]*x+edge[1]-y)<2.7).map(p=>p[2]);
  if(levels.length<len*.12)return;
  levels.sort((a,b)=>a-b);
  return {edge,level:levels[levels.length>>1]};
}
// A global cutoff can move a blurred border several pixels into a shadow.
// Re-estimate its local halfway point between desk and paper on each ray.
function refineBoundary(im,side,edge){
  if(!edge)return;
  const {width:w,height:h,values:s}=im;
  const along=side%2===0,dim=along?h:w,len=along?w:h;
  const stride=along?w:1,sign=side===1||side===2?-1:1,hits=[];
  for(let q=1;q<len-1;q+=3){
    const d=Math.round(edge[0]*q+edge[1]);
    if(d<5||d>=dim-5)continue;
    const k=(along?q:q*w)+d*stride,l=s[k-5*stride],r=s[k+5*stride];
    if((r-l)*sign<18)continue;
    const m=(l+r)*.5;
    for(let i=-4;i<4;i++){
      const a=s[k+i*stride],b=s[k+(i+1)*stride];
      if((m-a)*sign>=0&&(b-m)*sign>0){
        hits.push([q,d+i+(m-a)/(b-a)]);break;
      }
    }
  }
  return line(hits,len)||edge;
}
export function borders(im){
  const {width:w,height:h,values:s}=im;
  const level=[];
  for(let i=0;i<s.length;i+=83)level.push(s[i]);
  level.sort((a,b)=>a-b);
  const light=level[Math.floor(level.length*.77)];
  if(light<115)return {lines:[],quad:[]};
  const cut=clamp(light*.66,80,173);
  let paperCut=cut;
  const lines=[];
  for(let side=0;side<4;side++){
    const along=side%2===0,dim=along?h:w,len=along?w:h;
    const rev=side===1||side===2,hits=[];
    for(let q=1;q<len-1;q+=3){
      const k=along?q:q*w,inc=along?w:1;
      const at=d=>s[k+inc*(rev?dim-1-d:d)];
      // A light floor or sleeve may be visible outside the dark desk.
      // Require a genuine gap before accepting a new paper boundary.
      let dark=0;
      for(let d=0;d<dim*.7;d++){
        if(at(d)<cut){dark++;continue;}
        if(dark>=(dark===d?6:Math.max(14,dim*.038))&&at(d+1)>=cut&&at(d+2)>=cut&&at(d+2)-at(d-3)>28){
          hits.push([q,rev?dim-d-.5:d-.5]);break;
        }
        dark=0;
      }
    }
    const direct=line(hits,len),local=contrastEdge(im,side);
    // A shadow crossing many strokes can itself look like a straight edge.
    // Prefer a supported physical boundary farther out than that shadow.
    const middle=l=>l[0]*len*.5+l[1];
    if(local&&(!direct||(middle(direct)-middle(local.edge))*(rev?-1:1)>3)){
      lines.push(refineBoundary(im,side,local.edge));
      paperCut=Math.max(paperCut,local.level);
    }else lines.push(refineBoundary(im,side,direct));
  }
  // A tilted close-up may show a wedge of desk just a few pixels
  // wide. Only look for this short second side beside an established
  // long edge, using densely sampled, high-contrast crossings.
  if(lines.filter(Boolean).length===1){
    const side=lines.findIndex(Boolean);
    for(const i of [(side+1)%4,(side+3)%4]){
      const along=i%2===0,dim=along?h:w,len=along?w:h;
      const rev=i===1||i===2,step=(along?w:1)*(rev?-1:1),hits=[];
      for(let q=1;q<len-1;q++){
        const start=(along?q:q*w)+(rev?(dim-1)*-step:0);
        const outer=s[start],inner=s[start+16*step],mid=(outer+inner)*.5;
        if(inner<130||inner-outer<52)continue;
        for(let d=2;d<15;d++){
          const k=start+d*step;
          if(s[k]<mid||s[k-step]>=mid)continue;
          const v=d-(s[k]-mid)/(s[k]-s[k-step]);
          hits.push([q,rev?dim-1-v:v]);break;
        }
      }
      const edge=line(hits,len,.12);
      if(edge&&hits.length>=len*.10)lines[i]=edge;
    }
  }
  const [t,r,b,l]=lines;
  const quad=[cross(l,t),cross(r,t),cross(r,b),cross(l,b)];
  const result={lines,quad,cut:paperCut};
  if(!quad.every(p=>p&&p[0]>=.2&&p[1]>=.2&&p[0]<w-.2&&p[1]<h-.2))return result;
  const lengths=quad.map((p,i)=>dist(p,quad[(i+1)%4]));
  const ratio=(lengths[0]+lengths[2])/(lengths[1]+lengths[3]);
  if(ratio<.46||ratio>.99||Math.min(...lengths)<Math.min(w,h)*.32||
     lengths.some((v,i)=>v/lengths[(i+2)%4]>1.65))return result;
  const H=solve(unit.map((u,i)=>[...u,...quad[i]]));
  if(!H||!isSane(H))return result;
  let ink=0;
  for(let y=.04;y<.97;y+=.009)for(let x=.04;x<.97;x+=.011){
    const [u,v]=point(H,x,y),k=Math.round(v)*w+Math.round(u);
    if(s[k]+23<Math.max(s[k-2],s[k+2],s[k-w*2],s[k+w*2]))ink++;
  }
  if(ink>=10)result.H=H;
  else result.candidate=H;
  return result;
}
function isSane(H){
  if(!H||!H.every(Number.isFinite)||H[8]<=0)return false;
  const p=corners(H);
  return unit.every(([x,y],i)=>{
    const a=p[i],b=p[(i+1)%4],c=p[(i+2)%4];
    return (H[6]*x+H[7]*y+H[8])/H[8]>.52&&dist(a,b)<1900&&
      (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])>4500;
  });
}
function localAffine(H,x,y){
  const [u,v]=point(H,x,y),[r,s]=point(H,x+1,y),[t,w]=point(H,x,y+1);
  return [r-u,s-v,t-u,w-v,u-(r-u)*x-(t-u)*y,v-(s-v)*x-(w-v)*y];
}
function edgeError(H,edges,w,h){
  const err=[];
  for(let side=0;side<4;side++){
    const l=edges.lines[side];if(!l)continue;
    for(let i=1;i<=8;i++){
      const p=unit[side],q=unit[(side+1)%4],a=i/9;
      const [x,y]=point(H,p[0]*(1-a)+q[0]*a,p[1]*(1-a)+q[1]*a);
      if(x<0||x>w||y<0||y>h)continue;
      err.push(Math.abs(side%2?x-l[0]*y-l[1]:y-l[0]*x-l[1]));
    }
  }
  return err.length?Math.max(...err):0;
}

// Compare stroke locations independently of the boundary detector. Repeated
// page outlines cannot establish that the camera is still on the same sheet.
function stroke(im,u,v,r=3){
  const w=im.width,k=Math.round(u)+w*Math.round(v),s=im.values;
  return Math.max(0,Math.max(s[k-r],s[k+r],s[k-r*w],s[k+r*w])-s[k]-8);
}
function patterns(im,H){
  const pts=[];
  for(let y=.027;y<.98;y+=.006)for(let x=.027;x<.98;x+=.009){
    const [u,v]=point(H,x,y);
    pts.push([x,y,stroke(im,u,v)]);
  }
  return pts;
}
function similarity(pts,im,H,r=3){
  let aa=0,bb=0,ab=0,n=0;
  for(const [x,y,a] of pts){
    const [u,v]=point(H,x,y);
    if(u<r+2||v<r+2||u>=im.width-r-2||v>=im.height-r-2)continue;
    const b=stroke(im,u,v,r);
    if(a>10&&b>10)n++;
    aa+=a*a;bb+=b*b;ab+=a*b;
  }
  return n>=18?ab/Math.sqrt(aa*bb):0;
}
// A paragraph with the same line spacing can pass an ink-only cosine
// comparison. Check the variations *along* the lines independently. Use
// subpixel samples in page space so their physical spacing survives zoom.
function sampleAt(im,H,x,y){
  const z=H[6]*x+H[7]*y+H[8];
  const u=(H[0]*x+H[1]*y+H[2])/z,v=(H[3]*x+H[4]*y+H[5])/z;
  const i=u|0,j=v|0,w=im.width,k=i+w*j,d=u-i,e=v-j,a=im.values;
  if(i<0||j<0||i>=w-1||j>=im.height-1)return NaN;
  return ((1-d)*a[k]+d*a[k+1])*(1-e)+((1-d)*a[k+w]+d*a[k+w+1])*e;
}
function across(im,H,x,y){
  return sampleAt(im,H,x+.006,y)-sampleAt(im,H,x-.006,y);
}
function lettering(pts,frame,H){
  let aa=0,ab=0,bb=0,n=0;
  for(const [x,y,a] of pts){
    const b=across(frame,H,x,y);
    if(!Number.isFinite(b))continue;
    aa+=a*a;bb+=b*b;ab+=a*b;
    n++;
  }
  return n>=24?ab/Math.sqrt(aa*bb):0;
}
// With only one corner in view, two long measured edges still constrain
// the pose. Express displacements in the two edge directions and solve
// for two scales and two perspective terms using the matched lettering.
// The corner alone never establishes identity or confirms coverage.
function cornerFit(rows,anchor,edges){
  const [x,y,u,v]=anchor,a=edges.lines[y?2:0][0],b=edges.lines[x?1:3][0];
  const r=Array.from({length:4},()=>new Float64Array(5));
  for(const [i,j,p,q] of rows){
    const X=i-x,Y=j-y,U=(p-u)/512,V=(q-v)/512;
    for(const s of [[X,b*Y,-U*X,-U*Y,U],[a*X,Y,-V*X,-V*Y,V]])
      for(let m=0;m<4;m++)for(let n=0;n<5;n++)r[m][n]+=s[m]*s[n];
  }
  const fit=solveLinear(r,4);
  if(!fit)return;
  const [w,h,g,t]=fit;
  const Z=1-g*x-t*y;
  if(Z<=0)return;
  return [512*w+u*g,512*h*b+u*t,u*Z-512*(w*x+h*b*y),
          512*w*a+v*g,512*h+v*t,v*Z-512*(w*a*x+h*y),g,t,Z].map(s=>s/Z);
}
function consensus(rows,known,edges){
  const corner=known.length===1&&edges;
  const estimate=some=>corner?cornerFit(some,known[0],edges):solve([...some,...known]);
  if(rows.length<7)return;
  let best=[],seed=31;
  const choose=()=>rows[(seed=seed*16807%2147483647)%rows.length];
  const error=(H,[x,y,u,v])=>dist(point(H,x,y),[u,v]);
  for(let t=0;t<80;t++){
    const some=[];
    while(some.length<(corner?3:4-known.length))some.push(choose());
    const H=estimate(some);
    if(!isSane(H))continue;
    const fit=rows.filter(p=>error(H,p)<(corner?2.6:1.9));
    if(fit.length>best.length)best=fit;
    if(best.length>.9*rows.length)break;
  }
  if(best.length<Math.max(7,rows.length*.48))return;
  for(const i of [0,1]){
    const a=best.map(p=>p[i]);
    if(Math.max(...a)-Math.min(...a)<.14)return;
  }
  // Refine from all matches once the seed transform is no longer tied
  // to four noisy landmarks. Reduces skew at the edge of a close-up.
  let H=estimate([...best,...known]);
  if(isSane(H)){
    const tight=rows.filter(p=>error(H,p)<1.25);
    if(tight.length>=Math.max(8,best.length*.72))H=estimate([...tight,...known]);
  }
  if(isSane(H)&&known.every(p=>error(H,p)<2))return H;
}
// Look for distinctive groups of strokes at several viewing distances. The
// search works even if no corners remain and the last pose is far away.
// Descriptors are normalized locally to tolerate a moving shadow.
function landmarksAtScale(im,z,inv){
  const w=Math.floor(im.width/z),h=Math.floor(im.height/z);
  const a=new Float32Array(w*h),b=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=Math.round(x*z),v=Math.round(y*z),k=v*im.width+u;
    a[y*w+x]=im.values[k];
  }
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const k=x+y*w;
    b[k]=(a[k]*4+2*(a[k-1]+a[k+1]+a[k-w]+a[k+w])+a[k-w-1]+a[k-w+1]+a[k+w-1]+a[k+w+1])/16;
  }
  const descriptors=[];
  for(let y=15;y<h-15;y+=14)for(let x=15;x<w-15;x+=14){
    let u,v,peak=7;
    for(let j=y;j<y+14&&j<h-15;j++)for(let i=x;i<x+14&&i<w-15;i++){
      const k=j*w+i;
      const response=(b[k-4]+b[k+4]+b[k-w*4]+b[k+w*4])*.25-b[k];
      if(response>peak){peak=response;u=i;v=j;}
    }
    if(!u)continue;
    if(inv&&point(inv,u,v).some(d=>d<.04||d>.96))continue;
    const desc=new Float32Array(81);
    let sum=0,sq=0,k=0;
    for(let j=v-12;j<=v+12;j+=3)for(let i=u-12;i<=u+12;i+=3){
      const d=b[j*w+i];
      desc[k++]=d;sum+=d;sq+=d*d;
    }
    const norm=Math.sqrt(Math.max(1,sq-sum*sum/81));
    if(norm<27)continue;
    for(let i=0;i<81;i++)desc[i]=(desc[i]-sum/81)/norm;
    descriptors.push({x:u*z,y:v*z,desc,peak});
  }
  return descriptors.sort((a,b)=>b.peak-a.peak).slice(0,inv?320:130);
}
function locateAnywhere(bank,frame){
  const guesses=[];
  for(const z of [1.01,1.18,1.36,1.56,1.79,2.06,2.37,2.73,3.14]){
    const votes=[];
    for(const q of landmarksAtScale(frame,z)){
      let score=.59,hit;
      for(const p of bank){
        let s=0;
        for(let i=0;i<81;i++)s+=q.desc[i]*p.desc[i];
        if(s>score){score=s;hit=p;}
      }
      if(hit)votes.push({x:hit.x,y:hit.y,u:q.x,v:q.y,score});
    }
    votes.sort((a,b)=>b.score-a.score);
    let best=0,m;
    for(let i=0;i<Math.min(32,votes.length);i++)for(let j=i+1;j<votes.length;j++){
      const p=votes[i],q=votes[j],x=q.x-p.x,y=q.y-p.y,u=q.u-p.u,v=q.v-p.v;
      const r=x*x+y*y;
      if(r<1200)continue;
      const a=(x*u+y*v)/r,b=(x*v-y*u)/r;
      if(a<.80*z||a>1.18*z||Math.abs(b)>.38*z)continue;
      const tx=p.u-a*p.x+b*p.y,ty=p.v-b*p.x-a*p.y;
      let support=0;
      for(const t of votes){
        const dx=a*t.x-b*t.y+tx-t.u,dy=b*t.x+a*t.y+ty-t.v;
        if(dx*dx+dy*dy<32*z*z)support+=t.score;
      }
      if(support>best){best=support;m=[a,-b,tx,b,a,ty,0,0,1];}
    }
    if(best>3)guesses.push({best,m});
  }
  return guesses.sort((a,b)=>b.best-a.best).slice(0,3);
}

// Repeating ruled lines can register one line too high or low. Compare
// predicted paper and desk on a sparse grid even when no line was fitted.
function agreesWithPaper(frame,H,cut){
  const inv=inverse(H);if(!inv)return false;
  let paper=0,outside=0,wrong=0,dark=0,rim=0;
  for(let y=5;y<frame.height;y+=9)for(let x=5;x<frame.width;x+=9){
    const [u,v]=point(inv,x,y),level=frame.values[x+y*frame.width];
    const d=Math.min(u,v,1-u,1-v);
    if(d<-.018){
      outside++;if(level>cut+15)wrong++;
    }else if(d>.018){
      paper++;if(level<Math.min(96,cut-18)){dark++;if(x<12||y<12||x>frame.width-12||y>frame.height-12)rim++;}
    }
  }
  return rim<26&&paper>90&&wrong<Math.max(14,outside*.28)&&dark<.14*paper;
}
// Compare the same physical spans in the central area of the page. A
// moving shadow changes contrast but should not win as a sharper anchor.
function focusIndex(im,H){
  let fine=0,coarse=0;
  for(let y=.085;y<.92;y+=.009)for(let x=.09;x<.92;x+=.013){
    const a=sampleAt(im,H,x,y);
    fine+=(a-sampleAt(im,H,x+.003,y))**2+(a-sampleAt(im,H,x,y+.002))**2;
    coarse+=(a-sampleAt(im,H,x+.012,y))**2+(a-sampleAt(im,H,x,y+.008))**2;
  }
  return fine/Math.max(1,coarse);
}
// During a shake the anchor can retain the page outline but lose thin
// strokes in one direction. For identification only, integrate the NEW
// lettering along a short path in page coordinates. Require one path to
// explain three distinct bands of body text, excluding shared headers and
// footers. Never copy the simulated blur to the output or use it for focus.
function motionMatch(letters,frame,H,H0){
  const bands=[[],[],[]];
  let original=0,current=0;
  for(const p of letters){
    const [x,y,a]=p;
    if(x<.08||x>.92||y<.17||y>=.83)continue;
    bands[Math.floor((y-.17)/.22)].push(p);
    original+=a*a;current+=across(frame,H,x,y)**2;
  }
  if(bands.some(b=>b.length<28)||current<original*1.35)return false;
  const [a,b,c,d]=corners(H0);
  const w=(dist(a,b)+dist(d,c))/2,h=(dist(a,d)+dist(b,c))/2;
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]])for(const radius of [3,5]){
    let total=0;
    for(const band of bands){
      let aa=0,ab=0,bb=0;
      for(const [x,y,u] of band){
        let v=0;
        for(let i=-radius;i<=radius;i++)v+=across(frame,H,x+i*dx/w,y+i*dy/h);
        aa+=u*u;ab+=u*v;bb+=v*v;
      }
      const correlation=ab/Math.sqrt(aa*bb);
      if(!(correlation>.48)){ total=0;break; }
      total+=correlation;
    }
    if(total>1.74)return true;
  }
  return false;
}
export function tracker(ref,H0){
  const focus=focusIndex(ref,H0);
  let locate=referenceTracker(ref,H0),renewed=false;
  const track=(im,edges,archived=false,aim)=>{
    const H=locate(im,edges,archived,!renewed,aim);
    // Replace a soft initial template once, only after matching the same
    // complete page. Never chain successive close-ups into the reference.
    if(!renewed&&!archived&&H&&edges.H&&(locate.recovered||focusIndex(im,H)>focus*1.6)){
      locate=referenceTracker(im,H);renewed=true;
    }
    return H;
  };
  track.discontinuity=()=>locate.discontinuity();
  return track;
}
// Six degrees of freedom for narrow crops where perspective is poorly
// conditioned. Require the same two-dimensional spread as consensus().
function solveAffine(rows){
  for(const i of [0,1]){
    const a=rows.map(p=>p[i]);
    if(Math.max(...a)-Math.min(...a)<.14)return;
  }
  const r=Array.from({length:3},()=>new Float64Array(5));
  for(const a of rows){
    const s=[a[0],a[1],1,a[2],a[3]];
    for(let i=0;i<3;i++)for(let j=0;j<5;j++)r[i][j]+=s[i]*s[j];
  }
  const u=solveLinear(r.map(a=>a.slice(0,4)),3);
  const v=solveLinear(r.map(a=>[a[0],a[1],a[2],a[4]]),3);
  if(u&&v)return [...u,...v,0,0,1];
}
function referenceTracker(ref,H0){
  const orig=soften(ref),inv=inverse(H0),quad=corners(H0);
  const x=quad.map(p=>p[0]),y=quad.map(p=>p[1]);
  const box=[Math.floor(Math.min(...x)),Math.floor(Math.min(...y)),Math.ceil(Math.max(...x)),Math.ceil(Math.max(...y))];
  const pts=patterns(orig,H0);
  const letters=pts.map(([x,y])=>[x,y,across(orig,H0,x,y)]).filter(p=>Math.abs(p[2])>5);
  const anchors=letters.filter(p=>Math.abs(p[2])>24);
  const featuresAt=(nx,ny)=>landmarks(orig,box,nx,ny).map(p=>({...p,uv:point(inv,p.x,p.y)}))
    .filter(p=>p.uv.every(a=>a>.045&&a<.955));
  const features=featuresAt(13,18),sparse=features.length<13*18/2;
  let nearFeatures,interiorFeatures,closeFeatures;
  // A pair of short lines cannot constrain an eight-parameter transform.
  // Cache only corners whose ink is concentrated in one narrow band.
  const bands=unit.map(([u,v])=>{
    const band=letters.filter(([x,y])=>Math.abs(x-u)<.48&&Math.abs(y-v)<.46);
    if(band.length<80||band.length>600||band.at(-1)[1]-band[0][1]>.10)return;
    const inner=band.filter(([x])=>Math.abs(x-u)<.23),outer=band.filter(([x])=>Math.abs(x-u)>=.23);
    if(inner.length<32||outer.length<32)return;
    // A soft reference can have fewer than 24 high-contrast samples
    // inside this crop. Reserve interleaved points, not used to fit
    // scale, for an independent test of the lettering on both sides.
    const extra=[];
    for(const [x,y] of band){
      const a=across(orig,H0,x+.0045,y);
      if(Math.abs(a)>9)extra.push([x+.0045,y,a]);
    }
    return {band,inner,outer,extra};
  });
  const bank=landmarksAtScale(orig,1,inv);
  // A shadow boundary can contribute many more samples than the text.
  // Remove its local brightness gradient. Use interleaved points that
  // are not involved in fitting the pose or scoring the broad strokes.
  function detail(im,H,x,y){
    return across(im,H,x,y)-.5*(across(im,H,x-.012,y)+across(im,H,x+.012,y));
  }
  let fine,ink,extraFine;
  function fineSamples(){
    return fine??=pts.map(([x,y])=>[x+.0045,y,detail(orig,H0,x+.0045,y)]).filter(p=>Math.abs(p[2])>8);
  }
  function textDetail(frame,H){
    let aa=0,ab=0,bb=0,n=0;
    for(const [x,y,a] of fineSamples()){
      const b=detail(frame,H,x,y);
      if(!Number.isFinite(b))continue;
      aa+=a*a;bb+=b*b;ab+=a*b;
      n++;
    }
    // A very small crop may have insufficient interleaved detail.
    // Probe a second, disjoint subpixel grid instead of reducing evidence.
    if(n<64&&n>=32&&H[0]>2.5*H0[0]){
      extraFine??=pts.map(([x,y])=>[x,y+.003,detail(orig,H0,x,y+.003)]).filter(p=>Math.abs(p[2])>8);
      for(const [x,y,a] of extraFine){
        const b=detail(frame,H,x,y);
        if(!Number.isFinite(b))continue;
        aa+=a*a;bb+=b*b;ab+=a*b;
        n++;
      }
    }
    return n>=64?ab/Math.sqrt(aa*bb):0;
  }
  let last=H0,prior,lost=0,key,turn;
  let width=orig.width,height=orig.height;
  function locate(im,edges,archived,allowRecovery,aim){
    // A changed sensor crop shifts the principal point. Translate the
    // search seed only. Every accepted pose still needs fresh matches.
    if(im.width!==width||im.height!==height){
      if(archived||(im.width>im.height)!==(width>height))return;
      locate.discontinuity();
      last=mul([1,0,(im.width-width)/2,0,1,(im.height-height)/2,0,0,1],last);
      width=im.width;height=im.height;
    }
    const frame=soften(im);
    // At > 1.8× magnification a 3 px probe can fall entirely inside
    // a stroke. Retry at twice the radius only with stronger independent
    // letter agreement, both bounding sides, and the same paper checks.
    // Reject a repeated grid at a *specific* pose. A noisy outer edge
    // must not prevent a subsequent match to the actual lettering.
    let smoothed,broad;
    // At 1.65x the probe samples roughly three times the area in the
    // close-up. Match spatial bandwidth only for registration. Never
    // modify the exposure used for focus checks or compositing.
    const scaled=()=>smoothed??=soften(soften(frame));
    // With only one corner, a shared heading and the same line spacing
    // can survive the broad comparison. Verify independent fine detail
    // when the live target has enough reference ink for a second check.
    const distinct=H=>known.length===1&&aim&&!archived&&letters.length>400&&anchors.length>=50?
      lettering(letters,frame,H)>.5||textDetail(frame,H)>.42:
      !edges.H||known.length!==4||anchors.length<50||
      (letters.length<=5000||lettering(anchors,frame,H)>=.5)&&
      // Many weak gradients but little local detail is typical of
      // a shaded reference. An equal shadow cannot identify a page.
      (letters.length<10*anchors.length||letters.length<2*fineSamples().length||textDetail(frame,H)>.32);
    function scaledMatch(H){
      if(!known.length&&!archived&&aim&&H[0]>1.6*H0[0]&&H[0]<3.4*H0[0]){
        // Match the bandwidth of the original low-resolution writing
        // at high magnification. This is used only for identification.
        const probe=H[0]>2.5*H0[0]?(broad??=soften(soften(scaled()))):scaled();
        return similarity(pts,probe,H,6)>.70&&lettering(letters,probe,H)>.64&&
          lettering(anchors,probe,H)>.68&&textDetail(probe,H)>.58;
      }
      if(known.length<2||H[0]<H0[0]*1.3||H[0]>H0[0]*2.2)return false;
      const probe=scaled();
      return similarity(pts,probe,H)>.69&&lettering(letters,probe,H)>.52&&
        lettering(anchors,probe,H)>.60&&textDetail(probe,H)>.5;
    }
    const valid=H=>isSane(H)&&edgeError(H,edges,im.width,im.height)<3&&distinct(H)&&
      (similarity(pts,frame,H)>.70&&lettering(letters,frame,H)>.38||
       known.length===1&&Math.abs(H[0])>1.8*H0[0]&&similarity(pts,frame,H,6)>.70&&lettering(letters,frame,H)>.5||
       scaledMatch(H))&&
      (edges.H||agreesWithPaper(frame,H,edges.cut??135))&&
      // Do not let a shared header vouch for a different visible paragraph.
      (!site||lettering(site.band,frame,H)>.38||
       site.band.filter(([x,y])=>Number.isFinite(across(frame,H,x,y))).length<24);
    const keep=H=>{
      if(!archived){
        // Keep one verified view for small-step optical matching. Never
        // promote it to the independent reference for page identification.
        if(aim&&H[0]>1.24*H0[0]){
          if(!key||lost||H[0]/key.H[0]>1.19||H[0]/key.H[0]<.86)key={frame,H};
        }else key=null;
        // A brief pause at maximum zoom erases the live velocity.
        // Retain the preceding, verified pose for one reversal hypothesis.
        turn=key&&!known.length&&!lost&&prior&&Math.abs(H[0]-last[0])<4&&
          last[0]-prior[0]>4&&last[0]-prior[0]<last[0]*.2?prior:null;
        prior=lost>1?null:last;last=H;lost=0;
      }
      return H;
    };
    const known=[];
    let site;
    edges.quad.forEach((p,i)=>{
      if(p&&p[0]>=0&&p[1]>=0&&p[0]<im.width&&p[1]<im.height){
        known.push([...unit[i],...p]);
        site=known.length===1?bands[i]:undefined;
      }
    });
    // Grid lines can dominate the ordinary similarity on a tilted sheet.
    // A second route is only available for all four measured corners and
    // requires independent, strong evidence from high-contrast lettering.
    if(edges.H&&valid(edges.H))return keep(edges.H);
    if(!archived&&edges.H&&known.length===4&&anchors.length>=50&&
       isSane(edges.H)&&distinct(edges.H)&&edgeError(edges.H,edges,im.width,im.height)<3&&
       similarity(pts,frame,edges.H)>.58&&lettering(letters,frame,edges.H)>.65&&
       lettering(anchors,frame,edges.H)>.84)return keep(edges.H);
    const atRim=known.length===1&&known.some(([x,y,u,v])=>Math.min(x?im.width-u:u,y?im.height-v:v)<10);
    // Fit an incremental similarity. A full projective fit of sparse
    // close-up strokes can distort the unseen edge of the page.
    function incremental(samples,minSpan=36){
      let x=0,y=0,u=0,v=0;
      for(const [a,b,c,d] of samples){x+=a;y+=b;u+=c;v+=d;}
      const n=samples.length;x/=n;y/=n;u/=n;v/=n;
      let dot=0,cross=0,den=0;
      for(const [a,b,c,d] of samples){
        dot+=(a-x)*(c-u)+(b-y)*(d-v);
        cross+=(a-x)*(d-v)-(b-y)*(c-u);
        den+=(a-x)**2+(b-y)**2;
      }
      if(den<n*minSpan**2)return;
      const a=dot/den,b=cross/den;
      return [a,-b,u-a*x+b*y,b,a,v-a*y-b*x,0,0,1];
    }
    // A close-up can contain only a narrow column of writing. A projective
    // fit through that column can magnify a subpixel matching error into a
    // large displacement in the empty half of the frame. First test a
    // similarity in original camera pixels, so no cumulative drift is added.
    function direct(rows){
      if(rows.length<9)return;
      const samples=rows.map(([x,y,u,v])=>[...point(H0,x,y),u,v]);
      function residual([a,b,c,d],[x,y,u,v]){
        return (a*x-b*y+c-u)**2+(b*x+a*y+d-v)**2;
      }
      let best=[],seed=31;
      const pick=()=>samples[(seed=seed*16807%2147483647)%samples.length];
      for(let i=0;i<48;i++){
        const [x,y,u,v]=pick(),[s,t,p,q]=pick(),dx=s-x,dy=t-y,r=dx*dx+dy*dy;
        if(r<625)continue;
        const a=((p-u)*dx+(q-v)*dy)/r,b=((q-v)*dx-(p-u)*dy)/r;
        const guess=[a,b,u-a*x+b*y,v-b*x-a*y];
        const support=samples.filter(p=>residual(guess,p)<2.4**2);
        if(support.length>best.length)best=support;
      }
      let H;
      for(const tol of [1.8,1.35,1.35]){
        const n=best.length;
        if(n<Math.max(9,samples.length*.55))return;
        const step=incremental(best,25);
        if(!step)return;
        H=mul(step,H0);
        const model=[step[0],step[3],step[2],step[5]];
        best=samples.filter(p=>residual(model,p)<tol*tol);
      }
      if(best.length>=9&&H&&valid(H)&&lettering(letters,broad||scaled(),H)>.62&&textDetail(broad||scaled(),H)>.54)return H;
    }
    function fit(prediction,target=false){
      const warp=mul(prediction,inv),rows=[],zoom=Math.abs(warp[0]/warp[8]);
      // A cropped corner or magnified interior contains only a fraction
      // of the original landmarks. Sample more densely only in these views.
      const samples=known.length===1&&!target?(nearFeatures??=featuresAt(17,24)):
        !known.length&&aim&&!archived&&zoom>2.25?(closeFeatures??=featuresAt(31,43)):
        (!known.length||target)&&zoom>1.75?(interiorFeatures??=featuresAt(21,29)):features;
      // A dense page already has native texture across at least half the
      // landmark grid. Preserve this detail and the original template of
      // pre-overview shots. Match scales for sparse live close-ups.
      const source=sparse&&!archived&&(known.length!==1||target)&&zoom>1.5?
        !known.length&&aim&&zoom>2.5?(broad??=soften(soften(scaled()))):scaled():frame;
      for(const p of samples){
        const [u,v]=point(warp,p.x,p.y);
        if(u<0||v<0||u>=im.width||v>=im.height)continue;
        const q=match(source,localAffine(warp,p.x,p.y),p);
        if(q)rows.push([...p.uv,q.u,q.v]);
      }
      // When all four edges are detected but the ink disagrees, forcing
      // those same four corners into every fit reproduces the bad pose.
      // Fit to ink alone, then require agreement with the physical edges.
      if(known.length===1){
        const constrained=consensus(rows,known,edges);
        if(valid(constrained))return constrained;
      }
      // On a densely printed page at moderate zoom the original stroke
      // alignment resolves tiny letters better than a constrained motion.
      const narrow=!known.length&&!archived&&aim&&zoom>1.3&&(sparse||zoom>1.86);
      if(narrow){
        const fixed=direct(rows);
        if(fixed)return fixed;
      }
      if(target&&!known.length&&prior){
        const matched=rows.filter(([x,y,u,v])=>dist(point(prediction,x,y),[u,v])<4);
        if(matched.length>Math.max(9,rows.length*.6)){
          const fixed=solveAffine(matched);
          if(valid(fixed)&&lettering(letters,source,fixed)>.65&&textDetail(source,fixed)>.55)return fixed;
        }
      }
      const H=consensus(rows,known.length===4?[]:known);
      if(valid(H)){
        // Without visible corners, accept projective extrapolation only
        // when ink constrains both axes of the current view.
        if(narrow){
          const inliers=rows.filter(([x,y,u,v])=>dist(point(H,x,y),[u,v])<2);
          const span=i=>Math.max(...inliers.map(p=>p[i]))-Math.min(...inliers.map(p=>p[i]));
          if(span(2)<im.width*.42||span(3)<im.height*.42)return;
        }
        return H;
      }
      if(target){
        const matched=rows.filter(([x,y,u,v])=>dist(point(prediction,x,y),[u,v])<3);
        if(matched.length>Math.max(9,rows.length*.56)){
          const fixed=solveAffine(matched);
          if(valid(fixed)&&lettering(letters,source,fixed)>.6&&textDetail(source,fixed)>.5)return fixed;
        }
      }
      // A printed line at the viewport rim can look like the far edge
      // while the actual corner is off screen. Instead of pinning that
      // corner, refit from this frame's ink alone only if the real
      // corner projects beyond that rim. Keep all visible edge and desk
      // checks and require independent high-contrast lettering.
      if(known.length===1||known.length===2){
        const w=im.width,h=im.height,rim=10;
        const near=known.filter(([x,y,u,v])=>Math.min(x?w-u:u,y?h-v:v)<rim);
        if(near.length){
          const ink=consensus(rows,[]);
          if(ink&&near.some(([x,y,u,v])=>{
            const [a,b]=point(ink,x,y);
            return (x?w-u<rim&&a>w:u<rim&&a<0)||(y?h-v<rim&&b>h:v<rim&&b<0);
          })&&valid(ink)&&lettering(letters,frame,ink)>.66&&lettering(anchors,frame,ink)>.72)return ink;
        }
      }
    }
    if(edges.H){
      const refined=fit(edges.H);
      if(refined)return keep(refined);
      if(allowRecovery&&!archived&&known.length===4&&isSane(edges.H)&&distinct(edges.H)&&
         edgeError(edges.H,edges,im.width,im.height)<3&&motionMatch(letters,frame,edges.H,H0)){
        locate.recovered=true;
        return keep(edges.H);
      }
      return;
    }
    function follow(prediction){
      // At moderate scales the original reference resolves fine strokes
      // more precisely, especially in shadows. Do not accumulate drift.
      if(!key||lost>1||archived||known.length||!aim||prediction[0]<1.86*H0[0])return;
      const back=inverse(key.H),warp=back&&mul(prediction,back);
      if(!warp||warp[0]/warp[8]>1.5||warp[0]/warp[8]<.7)return;
      const features=key.pts??=landmarks(key.frame,[0,0,im.width,im.height],...(key.H[0]>2.3*H0[0]?[19,25]:[13,17]))
        .filter(p=>point(back,p.x,p.y).every(x=>x>.04&&x<.96));
      const rows=[];
      for(const p of features){
        const [u,v]=point(warp,p.x,p.y);
        if(u<13||v<13||u>=im.width-13||v>=im.height-13)continue;
        const q=match(frame,localAffine(warp,p.x,p.y),p);
        if(q&&q.score>.80&&dist([u,v],[q.u,q.v])<12)rows.push([p.x,p.y,q.u,q.v]);
      }
      if(rows.length<9)return;
      let samples=rows;
      for(const tol of [3,1.35]){
        const fit=incremental(samples);
        if(!fit)return;
        samples=rows.filter(([x,y,u,v])=>dist(point(fit,x,y),[u,v])<tol);
        if(samples.length<Math.max(9,rows.length*.70))return;
      }
      const step=incremental(samples);
      if(!step)return;
      const H=mul(step,key.H);
      if(valid(H)&&lettering(letters,broad||scaled(),H)>.62&&textDetail(broad||scaled(),H)>.54)return H;
    }
    // Extrapolate the last two accepted poses to seed the next search.
    // Always refit the original page landmarks and recheck actual lettering.
    // Never use a prediction as evidence in itself.
    if(!archived&&aim&&!known.length&&prior&&lost<=1&&Math.abs(last[0]-prior[0])>4){
      const samples=[[.35,.35],[.65,.35],[.65,.65],[.35,.65]];
      const pred=solve(samples.map(([x,y])=>{
        const [u,v]=point(last,x,y),[a,b]=point(prior,x,y);
        return [x,y,u+(u-a)*(lost+1),v+(v-b)*(lost+1)];
      }));
      if(isSane(pred)&&Math.abs(pred[0]-last[0])<last[0]*.30){
        const H=follow(pred)||fit(pred,true);
        if(H)return keep(H);
      }
    }
    const next=follow(last)||fit(last);
    if(next)return keep(next);
    if(turn&&!archived&&aim&&!known.length&&!lost){
      // A prediction can only initialize search. Always obtain new
      // correspondences and pass the same original-letter checks.
      const reverse=follow(turn)||fit(turn,true);
      if(reverse)return keep(reverse);
    }
    // A circle is a search hint only. Use its neighbouring strokes and
    // the closest visible side to seed a fit before throttling the costly
    // global search. A printed line can mimic a second side at the rim.
    // Always refit from fresh landmarks, never accept the seed directly.
    // On a densely written sheet prefer the full landmark search when
    // it is due. Between searches try the circle on every lost frame.
    const between=lost%4!==0;
    if(!archived&&aim&&(!known.length||atRim)&&(between||sparse&&edges.lines.some(Boolean))){
      const [x,y]=aim,b=edges.lines[3]||edges.lines[1];
      const a=b&&Math.min(x,1-x)<Math.min(y,1-y)?null:edges.lines[0]||edges.lines[2];
      const m=a?a[0]:b?-b[0]:0;
      const w=dist(quad[0],quad[1])/Math.hypot(1,m),h=dist(quad[0],quad[3])/Math.hypot(1,m);
      ink??=pts.filter(p=>p[2]>10);
      const subset=ink.filter(([i,j])=>Math.abs(i-x)<.29&&Math.abs(j-y)<.27);
      let best=.32,pred;
      for(let z=1.35;z<3.01;z+=.035){
        const W=z*w,D=z*h;
        let u=im.width/2,v=im.height/2;
        if(a)v=a[0]*u+a[1]+(y-(edges.lines[0]?0:1))*D*(1+m*m);
        else if(b)u=b[0]*v+b[1]+(x-(edges.lines[3]?0:1))*W*(1+m*m);
        const H=[W,-m*D,u-W*x+m*D*y,m*W,D,v-m*W*x-D*y,0,0,1];
        if(Math.abs(u-im.width/2)>.25*im.width||Math.abs(v-im.height/2)>.25*im.height)continue;
        const s=similarity(subset,frame,H,5);
        if(s>best){best=s;pred=H;}
      }
      if(pred){
        const H=fit(pred,true);
        if(H&&lettering(letters,smoothed||frame,H)>.54&&textDetail(smoothed||frame,H)>.45)return keep(H);
      }
    }
    const globalSearch=archived||lost++%4===0;
    // After a dropout a real corner and its two measured edge directions
    // can seed a fresh close-up immediately. Only throttle the costly
    // unconstrained whole-sheet search. A target never verifies a pose.
    const localRetry=!archived&&aim&&known.length>0&&known.length<=2;
    if(!globalSearch&&!site&&!localRetry)return;
    // A visible corner pins translation and both edge directions. Search
    // distance, then refine with matched ink rather than guessing a zoom.
    if(known.length){
      const [x,y,u,v]=known[0],a=edges.lines[y?2:0][0],b=edges.lines[x?1:3][0];
      const w=dist(quad[0],quad[1]),h=dist(quad[0],quad[3]);
      const pose=(z,r=z)=>{
        const W=z*w/Math.hypot(1,a),D=r*h/Math.hypot(1,b);
        return [W,b*D,u-W*x-b*D*y,a*W,D,v-a*W*x-D*y,0,0,1];
      };
      // The measured edges pin the corner and both directions. Search
      // scale at that corner, then refine each axis for a small tilt.
      // Verify both ends of the band and all visible strokes.
      if(site){
        let best=0,pred,sx,sy;
        function score(z,r){
          const H=pose(z,r),s=lettering(site.band,frame,H);
          if(s>best){best=s;pred=H;sx=z;sy=r;}
        }
        for(let z=1.2;z<2.4;z+=.01)score(z,z);
        if(best>.2){
          const coarse=sx;
          for(let i=-9;i<=9;i++)score(coarse+i*.001,coarse+i*.001);
          const uniform=pred,peak=best;
          for(const d of [.004,.001]){
            const u=sx;
            for(let i=-12;i<=12;i++)score(u+i*d,sy);
            const v=sy;
            for(let i=-12;i<=12;i++)score(sx,v+i*d);
          }
          // A weak improvement is not enough to justify stretching the page.
          if(best-peak<.025){pred=uniform;best=peak;}
        }
        const confirmed=H=>lettering(anchors,frame,H)>.64||
          (best>.60&&lettering(site.inner,frame,H)>.53&&lettering(site.outer,frame,H)>.53&&
           anchors.filter(([x,y])=>Number.isFinite(across(frame,H,x,y))).length<24&&
           // Match spatial bandwidth only for verification. The original
           // exposure always supplies the output and all sharpness tests.
           lettering(site.extra,soften(soften(frame)),H)>.59);
        if(best>.55&&isSane(pred)&&edgeError(pred,edges,im.width,im.height)<3&&
           lettering(letters,frame,pred)>.53&&confirmed(pred)&&
           lettering(site.inner,frame,pred)>.4&&lettering(site.outer,frame,pred)>.4&&
           (similarity(pts,frame,pred,5)>.70||similarity(pts,frame,pred,6)>.70)&&
           agreesWithPaper(frame,pred,edges.cut??135))return keep(pred);
      }
      if(!globalSearch&&!localRetry)return;
      const subset=pts.filter((_,i)=>i%5===0);
      let best=0,pred;
      for(let z=.85;z<=3;z+=.025){
        const H=pose(z);
        const s=similarity(subset,frame,H);
        if(s>best){best=s;pred=H;}
      }
      if(pred){
        const H=fit(pred);
        if(H)return keep(H);
      }
    }
    if(!globalSearch)return;
    for(const {m} of locateAnywhere(bank,frame)){
      const H=fit(mul(m,H0));
      if(H)return keep(H);
    }
    for(const [a,b,c,d,e,f] of recover(orig,frame,box)){
      const H=fit(mul([a,c,e,b,d,f,0,0,1],H0));
      if(H)return keep(H);
    }
  }
  locate.discontinuity=()=>{prior=key=turn=undefined;lost=0;};
  return locate;
}

// Inverse mapping avoids holes. Keep the uncoloured source and presentation
// buffers separate. No previously composited output is ever re-sampled.
const pitch=12,W=NX*pitch,D=NY*pitch;
const littleEndian=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
function warp(src,im,H,out){
  const w=src.width,h=src.height,s=src.data,rx=w/im.width,ry=h/im.height;
  const a=H[0]/W,b=H[3]/W,c=H[6]/W;
  // RGB samples are bounded by bilinear interpolation. At 2^52 the
  // spacing of binary64 numbers is one, so adding and subtracting this
  // bias exactly reproduces Uint8ClampedArray rounding (ties to even).
  // Pack once and reuse the rounded values for the luminance plane.
  const bias=2**52;
  const values=new Uint8Array(W*D),dest=out.data,words=new Uint32Array(dest.buffer,dest.byteOffset,dest.byteLength>>2);
  for(let y=0,k=0;y<D;y++){
    const t=(y+.5)/D;
    let u=H[1]*t+H[2]+a*.5,v=H[4]*t+H[5]+b*.5,z=H[7]*t+H[8]+c*.5;
    for(const end=k+W;k<end;k++,u+=a,v+=b,z+=c){
      const X=(u/z+.5)*rx-.5,Y=(v/z+.5)*ry-.5;
      if(X<0||Y<0||X>=w-1||Y>=h-1){
        const offset=k*4;
        dest[offset+3]=0;
        values[k]=(dest[offset]+2*dest[offset+1]+dest[offset+2])>>2;
        continue;
      }
      const i=X|0,j=Y|0,du=X-i,dv=Y-j,p=(i+j*w)*4,q=p+w*4;
      const tu=1-du,tv=1-dv;
      const r0=(((tu*s[p]+du*s[p+4])*tv+(tu*s[q]+du*s[q+4])*dv)+bias)-bias;
      const g0=(((tu*s[p+1]+du*s[p+5])*tv+(tu*s[q+1]+du*s[q+5])*dv)+bias)-bias;
      const b0=(((tu*s[p+2]+du*s[p+6])*tv+(tu*s[q+2]+du*s[q+6])*dv)+bias)-bias;
      words[k]=littleEndian?r0|(g0<<8)|(b0<<16)|0xff000000:(r0<<24)|(g0<<16)|(b0<<8)|255;
      values[k]=(r0+g0*2+b0)>>2;
    }
  }
  return {values,width:W,height:D};
}
function visible(data,x,y,w,h){
  const k=(x+y*W)*4+3,m=k+(h-1)*W*4;
  return data[k]&&data[k+(w-1)*4]&&data[m]&&data[m+(w-1)*4];
}

// The display has 2 mm cells. They are NOT independent image cut lines.
// Choose seams near gaps between lines, then in gaps between words. Keep
// these boundaries fixed for the entire sweep, including all close-ups.
function regions(im){
  const s=im.values,blocks=[];
  function cuts(n,step,range,cost){
    const cuts=[0];
    for(let i=step;i<n-step*.55;i+=step){
      let min=Infinity,at=i;
      for(let j=i-range;j<=i+range;j++){
        const v=cost(j*pitch)+Math.abs(i-j)*4;
        if(v<min){min=v;at=j;}
      }
      cuts.push(at);
    }
    cuts.push(n);return cuts;
  }
  function seam(start,end,inc,d){
    let diff=0;
    for(let k=start;k<end;k+=inc)for(let t=-3;t<=3;t+=2)
      diff+=Math.max(0,Math.abs(s[k+(t+2)*d]-s[k+(t-2)*d])-10);
    return diff;
  }
  const rows=cuts(NY,7,2,y=>seam(y*W+6,y*W+W-6,2,W));
  for(let r=1;r<rows.length;r++){
    const y=rows[r-1]*pitch,stop=rows[r]*pitch;
    const cols=cuts(NX,15,4,x=>seam(x+y*W,x+stop*W,2*W,1));
    for(let j=1;j<cols.length;j++){
      const x=cols[j-1]*pitch,w=cols[j]*pitch-x,h=stop-y;
      // A curved paper edge can cross the fitted plane by a few pixels.
      // Keep every output pixel but do not use the desk as a focus target.
      const l=x===0?9:0,t=y===0?9:0;
      const rect=[x+l,y+t,w-l-(x+w===W?9:0),h-t-(y+h===D?9:0)];
      blocks.push({x,y,w,h,rect,best:0,run:0,ink:false,done:false});
    }
  }
  return blocks;
}

// Test local contrast at a larger scale than sensor noise. Keep faint
// pencil strokes in the focus test even in a low-contrast, soft overview.
function hasStroke(a,[x,y,w,h],cluster=false){
  const sum=k=>a[k]+a[k-1]+a[k+1]+a[k-W]+a[k-W-1]+a[k-W+1]+a[k+W]+a[k+W-1]+a[k+W+1];
  let n=0;
  const hits=cluster?[]:null;
  for(let j=y+5;j<y+h-5;j+=2)for(let i=x+5;i<x+w-5;i+=2){
    const k=j*W+i;
    const c=sum(k),l=sum(k-4),r=sum(k+4),u=sum(k-4*W),v=sum(k+4*W);
    if(Math.max(l,r,u,v)-c<=90)continue;
    if(!cluster){if(++n>=4)return true;continue;}
    // Scattered sensor noise can look like faint writing for one frame.
    // Only a local cluster can permanently veto later clean paper.
    if(Math.max(l+r,u+v)-2*c<162)continue;
    let local=1;
    for(let i2=hits.length-1;i2>=0;i2--){
      if(k-hits[i2]>6*W+6)break;
      if(Math.abs(i-hits[i2]%W)<=6&&++local>=4)return true;
    }
    hits.push(k);
  }
  return false;
}

// An end of a soft fold cut by a tile boundary looks like a two-axis
// dot. Verify that it belongs to a much longer one-axis band beyond
// that tile before allowing the normal three clean-paper observations.
function crossingFold(im,[x,y,w,h],q,rgba){
  if(q.features>96||q.detail>.56)return false;
  const a=im.values;
  let l=x+w,t=y+h,r=x,b=y;
  for(let j=y+3;j<y+h-3;j+=2)for(let i=x+3;i<x+w-3;i+=2){
    const k=j*W+i;
    if(Math.max(Math.abs(a[k+2]-a[k-2]),Math.abs(a[k+2*W]-a[k-2*W]))<14)continue;
    l=Math.min(l,i);t=Math.min(t,j);r=Math.max(r,i);b=Math.max(b,j);
  }
  if(Math.max(r-l,b-t)>28)return false;
  const left=l-x<8,right=x+w-r<8,top=t-y<8,bottom=y+h-b<8;
  if(!left&&!right&&!top&&!bottom)return false;
  l=Math.max(3,l-(left?92:24));t=Math.max(3,t-(top?92:24));
  r=Math.min(W-3,r+(right?92:24));b=Math.min(D-3,b+(bottom?92:24));
  if(!visible(rgba,l,t,r-l,b-t))return false;
  let xx=0,xy=0,yy=0,n=0,loX=W,loY=D,hiX=0,hiY=0;
  const rows=new Uint8Array(b-t),cols=new Uint8Array(r-l);
  for(let j=t+3;j<b-3;j+=2)for(let i=l+3;i<r-3;i+=2){
    const k=j*W+i,dx=a[k+2]-a[k-2],dy=a[k+2*W]-a[k-2*W];
    if(Math.max(Math.abs(dx),Math.abs(dy))<14)continue;
    if(a[k]<q.light-94)return false;
    rows[j-t]=cols[i-l]=1;
    xx+=dx*dx;yy+=dy*dy;xy+=dx*dy;n++;
    loX=Math.min(loX,i);loY=Math.min(loY,j);
    hiX=Math.max(hiX,i);hiY=Math.max(hiY,j);
  }
  if(n<=q.features*3||Math.min(hiX-loX,hiY-loY)>=39||Math.max(hiX-loX,hiY-loY)<=65||
     Math.hypot(xx-yy,2*xy)<=.83*(xx+yy))return false;
  const horizontal=hiX-loX>hiY-loY,band=horizontal?cols:rows;
  const end=horizontal?hiX-l:hiY-t;
  for(let i=horizontal?loX-l:loY-t;i<end;i+=2)if(!band[i])return false;
  return true;
}

// Cuts for copying must be wide enough to avoid splitting letters. The
// focus check can look inside these cuts. Use smaller probes only when
// the parent looks good: a dark heading can swamp a nearby soft word.
// Ignore isolated edges, ruled lines and areas without enough contrast.
function softWord(im,[x,y,w,h]){
  const nx=Math.ceil(w/68),ny=Math.ceil(h/64);
  for(let row=0;row<ny;row++)for(let col=0;col<nx;col++){
    const l=Math.floor(w*col/nx),t=Math.floor(h*row/ny);
    const r=[x+l,y+t,Math.floor(w*(col+1)/nx)-l,Math.floor(h*(row+1)/ny)-t];
    const q=quality(im,r);
    if(q.features>=26&&q.axes>=7&&q.score<.55&&q.detail<.53&&hasStroke(im.values,r)&&
        !fineEdges(im,r,q,true)&&!finePencil(im,r,q))
      return [(r[0]+r[2]/2)/W,(r[1]+r[3]/2)/D];
  }
}

// A broad coloured obstruction on near-white paper must not be used as
// sharp handwriting. Thin markings still pass. This is a conservative
// photometric heuristic, not object recognition.
function obstructed(data,[x,y,w,h]){
  for(let j=y+6;j<y+h-6;j+=6)for(let i=x+6;i<x+w-6;i+=6){
    const k=4*(i+j*W);
    if(data[k]-data[k+2]<51||data[k]-data[k+1]<24)continue;
    let hits=0;
    for(let v=-6;v<=6;v+=3)for(let u=-6;u<=6;u+=3){
      const p=k+4*(u+v*W);
      if(data[p]-data[p+2]>50&&data[p]-data[p+1]>23)hits++;
    }
    if(hits>=22)return true;
  }
  return false;
}

// Correlate actual stroke shapes against the unmixed reference. The peak
// position is independent of a constant brightness shift. Reject ambiguous
// or off-window offsets instead of copying unregistered candidate pixels.
function strokeOffset(a,b,{x,y,w,h},minMatch=.54){
  // Sparse writing can have too few features for a correlation peak.
  // Before rejecting it, verify direct agreement, including the margins.
  let same=true;
  for(let j=y;j<y+h&&same;j++)for(let i=x;i<x+w;i++){
    const k=j*W+i;
    if(Math.abs(a[k]-b[k])>14){same=false;break;}
  }
  if(same)return [0,0];
  const points=[];
  let sum=0,sq=0;
  for(let j=y+8;j<y+h-8;j+=3)for(let i=x+8;i<x+w-8;i+=3){
    const k=j*W+i;
    if(Math.abs(a[k+3]-a[k-3])+Math.abs(a[k+3*W]-a[k-3*W])<19)continue;
    points.push(k);sum+=a[k];sq+=a[k]*a[k];
  }
  const n=points.length,variance=sq-sum*sum/n;
  if(n<10||variance<n*60)return;
  let max=minMatch,dx,dy;
  for(let v=-6;v<=6;v++)for(let u=-6;u<=6;u++){
    let total=0,power=0,cross=0;
    const offset=u+W*v;
    for(let i=0;i<n;i++){
      const k=points[i],v=b[k+offset];
      total+=v;power+=v*v;cross+=a[k]*v;
    }
    const match=(cross-sum*total/n)/Math.sqrt(variance*(power-total*total/n))-.0006*(u*u+v*v);
    if(match>max){max=match;dx=u;dy=v;}
  }
  if(Math.abs(dx)<6&&Math.abs(dy)<6)return [dx,dy];
}

// Fine print can be a grey line on the first overview. Directly matching
// that to sharp letters fails even on an exactly tracked sheet. Match a
// low-pass copy at the same scale, then take pixels from the sharp original.
// Never use this fallback on blank paper or a previously sharp region.
function matchSoftPrint(a,b,{x,y,w,h}){
  const n=w+1,rows=h+1,ii=new Uint32Array(n*rows);
  for(let j=0;j<h;j++){
    let sum=0;
    for(let i=0;i<w;i++){
      sum+=b[(j+y)*W+x+i];
      ii[(j+1)*n+i+1]=ii[j*n+i+1]+sum;
    }
  }
  const pos=[],values=[];
  let sum=0,power=0;
  for(let j=11;j<h-10;j+=3)for(let i=11;i<w-10;i+=3){
    const k=(y+j)*W+x+i;
    if(Math.abs(a[k-5]-a[k+5])+Math.abs(a[k-5*W]-a[k+5*W])<12)continue;
    pos.push((j-5)*n+i-5);values.push(a[k]);sum+=a[k];power+=a[k]*a[k];
  }
  const size=pos.length,variance=power-sum*sum/size;
  if(size<15||variance<40*size)return;
  let peak=.76,best;
  for(let v=-5;v<=5;v++)for(let u=-5;u<=5;u++){
    let s=0,p=0,c=0;
    for(let i=0;i<size;i++){
      const k=pos[i]+v*n+u;
      const val=ii[k]+ii[k+11*n+11]-ii[k+11*n]-ii[k+11];
      s+=val;p+=val*val;c+=val*values[i];
    }
    const match=(c-sum*s/size)/Math.sqrt(variance*(p-s*s/size))-.001*(u*u+v*v);
    if(match>peak){peak=match;best=[u,v];}
  }
  if(best&&Math.max(Math.abs(best[0]),Math.abs(best[1]))<5)return best;
}

// The page transform cannot account for every fold. Use real overlap
// outside each proposed cut, including neighbours written earlier in this
// same frame. Keep the two signed gradient components: a horizontal rule
// constrains height but must not force a sideways jump in the word.
function joinOffset(a,b,alpha,confirmed,{x,y,w,h},dx,dy,recheckedPaper=false,refine=false){
  const seams=[],edges=[];
  const saved=k=>confirmed[Math.floor(k/W/pitch)*NX+Math.floor(k%W/pitch)];
  function side(start,along,inside,len){
    const pts=[];
    let energy=0,edge=0;
    for(let i=0;i<len;i+=2){
      const p=start+along*i;
      if(!saved(p))continue;
      for(let j=2;j<=14;j+=2){
        if(along===W&&(p%W-j*inside<0||p%W-j*inside>=W))continue;
        const k=p-j*inside,px=k%W;
        if(px<12||px>=W-12||k<12*W||k>=(D-12)*W)continue;
        const u=a[k+2]-a[k-2],v=a[k+2*W]-a[k-2*W],e=u*u+v*v;
        // A feathered paper silhouette may reach the next block along
        // the outer 3 mm. Only disregard its weak *normal* gradient on
        // repeatedly confirmed blank paper. Keep the actual cut check.
        if(recheckedPaper&&e<=40*40&&a[k]>185&&
            ((px<18||px>=W-18)&&Math.abs(v)<5||
             (k<18*W||k>=(D-18)*W)&&Math.abs(u)<5))continue;
        if(e<400)continue;
        // At a junction the derivative can cross from corrected paper
        // into a provisional neighbour with a different white point.
        // On bright, flat paper replace only that mixed measurement
        // with independent checks on each side and in the new frame.
        // The actual stroke crossing is checked independently below.
        if(a[k]>210&&Math.abs(along===W?u:v)<5&&
            (!saved(k-2*along)||!saved(k+2*along))){
          const step=saved(k-2*along)?-along:along;
          if(saved(k+4*step)&&Math.abs(a[k+4*step]-a[k])<5&&
             Math.abs(a[k-2*step]-a[k-4*step])<5&&
             alpha[4*(k-2*along)+3]&&alpha[4*(k+2*along)+3]&&
             Math.abs(b[k-2*along]-b[k+2*along])<5)continue;
        }
        if(j<=6)edge+=e;
        energy+=e;pts.push(k,u,v);
      }
    }
    // Check the actual cut separately from its surroundings. A single
    // misplaced downstroke can hide in an otherwise excellent long edge.
    // Compare both views at the same paper coordinate, allowing one
    // pixel along the cut for sampling. Estimate background locally in
    // each exposure so a shadow does not look like a black pen stroke.
    edges.push(offset=>{
      for(let i=1;i<len-1;i++){
        const k=start+i*along;
        if(k%W<12||k%W>=W-12||k<12*W||k>=(D-12)*W)continue;
        if(!saved(k))continue;
        const q=k+offset;
        if(!alpha[4*q+3])return false;
        // Never allow a +/-4 sample to wrap into the next row or read
        // stale colour in the transparent part of a cropped exposure.
        if(q%W<4||q%W>=W-4||q<4*W||q>=(D-4)*W||
            !alpha[4*(q-4*along)+3]||!alpha[4*(q+4*along)+3]||
            !alpha[4*(q-4*inside)+3])continue;
        if(a[k]>199&&b[q]>199)continue;
        const paperA=Math.max(a[k-4*along],a[k+4*along],a[k-4*inside],a[k]);
        const paperB=Math.max(b[q-4*along],b[q+4*along],b[q-4*inside],b[q]);
        const inkA=paperA-a[k],inkB=paperB-b[q];
        if(inkA>68&&paperB-Math.min(b[q-along],b[q],b[q+along])<inkA*.30||
           inkB>68&&paperA-Math.min(a[k-along],a[k],a[k+along])<inkB*.30)return false;
      }
      return true;
    });
    if(edge<2400||pts.length<15)return;
    const similarity=(u,v)=>{
      let cross=0,power=0;
      const offset=u+v*W;
      for(let i=0;i<pts.length;i+=3){
        const k=pts[i]+offset;
        if(!alpha[4*k+3]||!alpha[4*(k-2)+3]||!alpha[4*(k+2)+3]||
            !alpha[4*(k-2*W)+3]||!alpha[4*(k+2*W)+3])return -1;
        const gx=b[k+2]-b[k-2],gy=b[k+2*W]-b[k-2*W];
        cross+=gx*pts[i+1]+gy*pts[i+2];power+=gx*gx+gy*gy;
      }
      return cross/Math.sqrt(energy*Math.max(power,1));
    };
    seams.push(similarity);
  }
  if(x)side(y*W+x-1,W,1,h);
  if(x+w<W)side(y*W+x+w,W,-1,h);
  if(y)side((y-1)*W+x,1,W,w);
  if(y+h<D)side((y+h)*W+x,1,-W,w);
  const intact=(u,v)=>edges.every(check=>check(u+W*v));
  if(!seams.length)return intact(dx,dy)?[dx,dy]:null;
  // All crossing sides must agree. Leave the old pixels intact on a
  // conflict and request a new view rather than averaging pen strokes.
  function score(u,v){
    let low=1,sum=0;
    for(const match of seams){
      const c=match(u,v);
      if(c<.57)return -1;
      low=Math.min(low,c);sum+=c;
    }
    return .5*(low+sum/seams.length)-.001*((u-dx)**2+(v-dy)**2);
  }
  let best=score(dx,dy),shift=best>=0?[dx,dy]:null;
  if(best>.95)return intact(dx,dy)?shift:null;
  for(let v=-9;v<=9;v++)for(let u=-9;u<=9;u++){
    const q=score(u,v);
    if(q>best){best=q;shift=[u,v];}
  }
  if(shift&&intact(...shift))return shift;
  // The peak of the overlap can fall between pixels. On a confirmed
  // retry, try the neighbouring samples of the stroke fit as well.
  // Never relax the ink check or move farther along a repeated line.
  if(!refine||!shift)return null;
  let floor=Math.max(.64,best-.26),alternate=null;
  for(let v=dy-1;v<=dy+1;v++)for(let u=dx-1;u<=dx+1;u++){
    if(Math.abs(u-shift[0])>1||Math.abs(v-shift[1])>1)continue;
    const q=score(u,v);
    if(q>floor&&intact(u,v)){alternate=[u,v];floor=q;}
  }
  return alternate;
}

// A grid printed inside an exercise may cover very little of the page.
// Test for a narrow line of pale blue ink between brighter neighbours,
// continuing beyond individual letters. Require both axes, each with a
// regular pitch. Neither blue handwriting nor a single underline is a
// grid. Work exclusively on the focus copy, never on the saved colours.
function exerciseGrid(src,rgba){
  function axis(n,len,across,along){
    const peaks=[];
    for(let i=5;i<n-5;i++){
      let hits=0,start=0,last=-100,low,high;
      for(let j=6,k=i*across+6*along;j<len-6;j+=7,k+=7*along){
        if(src[k]<150||!rgba[4*k+3]||rgba[4*k+2]-rgba[4*k]<12||
           Math.min(src[k-4*across],src[k+4*across])-src[k]<14)continue;
        if(j-last>35){start=j;hits=0;}
        last=j;
        if(++hits>=10&&hits*11>=j-start){low??=start;high=j;}
      }
      if(low===undefined)continue;
      let p=peaks.at(-1);
      if(!p||i>p.end+1){p={start:i,low,high};peaks.push(p);}
      p.end=i;p.low=Math.min(low,p.low);p.high=Math.max(high,p.high);
    }
    const lines=new Set();
    for(let i=2;i<peaks.length;i++){
      const a=peaks[i-2],b=peaks[i-1],c=peaks[i];
      if([a,b,c].some(p=>p.end-p.start>4)||b.start-a.start<16||b.start-a.start>64||
         Math.abs(c.start-2*b.start+a.start)>2||
         Math.min(a.high,b.high,c.high)-Math.max(a.low,b.low,c.low)<45)continue;
      lines.add(a);lines.add(b);lines.add(c);
    }
    return [...lines];
  }
  const rows=axis(D,W,W,1);
  if(!rows.length)return;
  const cols=axis(W,D,1,W);
  if(!cols.length)return;
  const values=src.slice();
  function remove(lines,perpendicular,len,across,along){
    for(const {start,end,low,high} of lines){
      const cross=perpendicular.filter(p=>p.start>=low-32&&p.start<=high+32&&start>=p.low-32&&start<=p.high+32);
      if(cross.length<3)continue;
      for(let j=Math.max(5,low-16);j<=Math.min(len-6,high+16);j++){
        const left=j*along+(start-3)*across,right=j*along+(end+3)*across;
        const paper=Math.max(src[left],src[right],src[left+4*along],src[right-4*along]);
        for(let i=start-1;i<=end+1;i++){
          const k=j*along+i*across;
          if(src[k]>=150&&rgba[4*k+2]-rgba[4*k]>=5)
            values[k]=Math.max(values[k],Math.min(paper,src[k]+2*(rgba[4*k+2]-rgba[4*k])));
        }
      }
    }
  }
  remove(rows,cols,W,W,1);remove(cols,rows,D,1,W);
  return values;
}

// A slightly bowed fold does not stay on one row after rectification.
// Measure a vertical shadow profile on narrow strips. A single letter
// must never define the profile: require smooth troughs all the way
// across the page, then interpolate only their shared attenuation.
function bentFold(src,rgba,seed,values){
  const step=36,half=step/2,radius=30,band=radius*2+1;
  const samples=new Uint8Array(13),profile=new Uint8Array(band),strips=[];
  if(seed<=radius||seed>=D-radius)return;
  let prior;
  for(let x=half;x<W;x+=step){
    for(let i=0,k=(seed-radius)*W+x;i<band;i++,k+=W){
      let n=0;
      for(let dx=-12;dx<=12;dx+=2)if(rgba[4*(k+dx)+3])samples[n++]=src[k+dx];
      profile[i]=n===13?samples.sort()[7]:0;
    }
    let mid=16;
    for(let j=17;j<band-16;j++)if(profile[j]<profile[mid])mid=j;
    const top=profile[mid-16],bottom=profile[mid+16],depth=Math.min(top,bottom)-profile[mid];
    if(Math.min(top,bottom)<185||Math.abs(top-bottom)>8||depth<22||depth>78)continue;
    const delta=new Uint8Array(band);
    let width=0,weight=0,centre=0,ok=true;
    for(let j=mid-15;j<=mid+15;j++){
      if(Math.abs(profile[j]-profile[j-1])>12){ok=false;break;}
      const d=Math.max(0,Math.round(top+(bottom-top)*(j-mid+16)/32)-profile[j]);
      if(d>12)width++;
      delta[j]=d;weight+=d;centre+=d*j;
    }
    if(!ok||width<8||width>22)continue;
    centre/=weight;
    if(prior&&(x-prior.x>3*step||Math.abs(centre-prior.centre)>1+(x-prior.x)*.055||
       Math.abs(depth-prior.depth)>12))return;
    strips.push(prior={x,centre,depth,delta});
  }
  if(strips.length<.8*W/step||strips[0].x>2*step||strips.at(-1).x<W-2*step)return;
  values??=src.slice();
  for(let x=0,i=0;x<W;x++){
    if(i+2<strips.length&&x>strips[i+1].x)i++;
    const a=strips[i],b=strips[i+1],f=clamp((x-a.x)/(b.x-a.x),0,1);
    for(let j=0,k=(seed-radius)*W+x;j<band;j++,k+=W){
      const d=Math.round((1-f)*a.delta[j]+f*b.delta[j]);
      if(d)values[k]=Math.min(255,src[k]+d);
    }
  }
  return values;
}

// A broad horizontal crease can cross a text block. Estimate only the
// attenuation shared across most of the sheet. Keep all local residuals
// (including a pencil dot) in the focus signal and the original in export.
function foldFocus(src,rgba){
  // Cheap first pass. Do not sort thousands of rows on a flat sheet.
  const bands=[];
  let possible=false;
  for(let y=16;y<D-16;y+=3){
    let hits=0;
    for(let k=y*W+22;k<(y+1)*W-20;k+=54){
      if(rgba[4*k+3]&&src[k]>=138&&Math.min(src[k-16*W],src[k+16*W])-src[k]>=16)hits++;
    }
    if(hits>=8)possible=true;
    if(hits<13)continue;
    const last=bands.at(-1);
    if(!last||y-last.start>30)bands.push({start:y,seed:y,hits});
    else if(hits>last.hits){last.seed=y;last.hits=hits;}
  }
  if(!possible)return;
  const level=new Uint8Array(D),row=new Uint8Array(48);
  for(let y=0;y<D;y++){
    let n=0;
    for(let k=y*W+22;k<(y+1)*W-20;k+=27)if(rgba[4*k+3])row[n++]=src[k];
    if(n>=32){
      const samples=row.subarray(0,n).sort();
      const p=samples[n>>1];
      if(p>=148&&p-samples[n>>2]<=9&&samples[n*3>>2]-p<=9)level[y]=p;
    }
  }
  let values;
  for(let y=16;y<D-16;y++){
    const a=level[y-16],b=level[y+16],mid=level[y];
    if(!mid||a<200||b<200||Math.abs(a-b)>8||Math.min(a,b)-mid<23||
        Math.max(a,b)-mid>78||level[y-1]<mid||level[y+1]<mid)continue;
    let valid=true,wide=0;
    for(let j=y-15;j<=y+15;j++){
      if(!level[j]||Math.abs(level[j]-level[j-1])>12){valid=false;break;}
      if(level[j]<Math.min(a,b)-12)wide++;
    }
    if(!valid||wide<8||wide>22)continue;
    values??=src.slice();
    for(const band of bands)if(Math.abs(y-band.seed)<32)band.handled=true;
    for(let j=y-15;j<=y+15;j++){
      const delta=Math.max(0,Math.round(a+(b-a)*(j-y+16)/32)-level[j]);
      for(let k=j*W;k<(j+1)*W;k++)values[k]=Math.min(255,src[k]+delta);
    }
    y+=30;
  }
  // Skip already compensated rows. Bound the work on striped patterns.
  for(const band of bands.filter(b=>!b.handled).sort((a,b)=>b.hits-a.hits).slice(0,3))
    values=bentFold(src,rgba,band.seed,values)||values;
  return values;
}

// Camera focus must be supported by the writing, not the preprinted grid.
// Estimate only repeated, page-spanning, narrow lines after rectification.
// Subtract their median contrast on an analysis copy, never on the output.
// A lone underline, local dash or short row of numbers is not a pattern.
function withoutRulings(im,rgba){
  const src=im.values;
  function detect(size,len,across,along){
    const peaks=[],hist=new Uint16Array(256);
    for(let i=5;i<size-5;i++){
      let total=0,hits=0;
      const start=i*across;
      for(let j=12;j<len-12;j+=11){
        const k=start+j*along;
        if(!rgba[4*k+3]||!rgba[4*(k-4*across)+3]||!rgba[4*(k+4*across)+3])continue;
        total++;
        if(Math.min(src[k-4*across],src[k+4*across])-src[k]>=10)hits++;
      }
      if(total<35||hits<total*.64)continue;
      let p=peaks.at(-1);
      if(!p||i>p.end+1){p={start:i,end:i};peaks.push(p);}
      p.end=i;
    }
    const runs=peaks.filter(p=>p.end-p.start<=4);
    if(runs.length<3)return [];
    const repeated=new Set();
    for(let k=2;k<runs.length;k++){
      const a=runs[k-2].start,b=runs[k-1].start,c=runs[k].start;
      if(b-a>=16&&b-a<=120&&Math.abs(c-2*b+a)<=2)
        for(let r=k-2;r<=k;r++)repeated.add(runs[r]);
    }
    const lines=[];
    for(const {start,end} of repeated)for(let i=start-1;i<=end+1;i++){
      hist.fill(0);let n=0;
      for(let j=12;j<len-12;j+=5){
        const k=i*across+j*along;
        const left=(start-3)*across+j*along,right=(end+3)*across+j*along;
        if(!rgba[4*k+3]||!rgba[4*left+3]||!rgba[4*right+3])continue;
        const ref=Math.max(src[left],src[right]);
        hist[Math.max(0,ref-src[k])]++;
        n++;
      }
      let mid=n/2,contrast=0;
      while(contrast<255&&mid>hist[contrast])mid-=hist[contrast++];
      if(contrast>=4)lines.push([i,contrast]);
    }
    return lines;
  }
  const rows=detect(D,W,W,1),cols=detect(W,D,1,W);
  if(!rows.length&&!cols.length){
    const grid=exerciseGrid(src,rgba)||foldFocus(src,rgba);
    return grid?{values:grid,width:W,height:D}:im;
  }
  const values=src.slice();
  function remove(lines,n,across,along){
    for(const [i,contrast] of lines)for(let j=4;j<n-4;j++){
      const k=i*across+j*along;
      // The grid intersection has only one visible top layer.
      const paper=Math.max(src[k-4*across],src[k+4*across],
        src[k-4*across+4*along],src[k+4*across-4*along]);
      values[k]=Math.max(values[k],Math.min(paper,src[k]+contrast));
    }
  }
  remove(rows,W,W,1);
  remove(cols,D,1,W);
  // When one axis already spans the page, keep its existing focus
  // evidence. Use the local grid only to verify possible motion trails.
  const grid=(!rows.length||!cols.length)&&exerciseGrid(src,rgba);
  return {values,width:W,height:D,grid};
}

// A printed rule can tilt slightly across a photograph or end at a
// printed margin. Accept only long, very straight supported bands with
// no local branches. Never remove these pixels from the saved image.
function straightBands(s,[x,y,w,h],q,rgba){
  if(q.axes>Math.max(5,q.features*.055)||q.features<12)return false;
  function rows(n,m,along,across){
    const row=new Uint16Array(m);
    let total=0;
    for(let j=3;j<m-3;j++){
      const k=x+y*W+j*across;
      for(let i=3;i<n-3;i+=2){
        const p=k+i*along;
        if(Math.max(s[p-3*across],s[p+3*across])-s[p]>=11){
          row[j]++;total++;
        }
      }
    }
    if(!total)return false;
    let r=3;
    while(r<m-3){
      if(!row[r]){r++;continue;}
      const start=r;
      let peak=0;
      while(r<m-3&&row[r])peak=Math.max(peak,row[r++]);
      if(r-start>8||peak<Math.max(14,.29*(n-6)))return false;
      // The line may cross a block, but it must be visibly long in
      // page coordinates. A short pencil mark is not a printed rule.
      if(peak<.4*(n-6)){
        let extra=0;
        for(let i=-48;i<n+48;i+=2){
          if(i>=0&&i<n)continue;
          if(along===1?(x+i<4||x+i>=W-4):(y+i<4||y+i>=D-4))continue;
          const k=x+y*W+i*along;
          for(let j=start;j<r;j++){
            const p=k+j*across;
            if(rgba[4*p+3]&&rgba[4*(p-3*across)+3]&&rgba[4*(p+3*across)+3]&&
                Math.max(s[p-3*across],s[p+3*across])-s[p]>=11){extra++;break;}
          }
        }
        if(extra<16)return false;
      }
    }
    return true;
  }
  return rows(w,h,1,W)||rows(h,w,W,1);
}

// An extremely pale, defocused pencil loop can fall below the normal
// 14-level edge threshold. On blank-looking bright paper look for a
// connected sequence of darker centres flanked by paper on both sides.
// A flat field, an isolated speck or a one-sided shadow cannot vote here.
// Severe defocus can spread a fine line until the usual four-pixel
// contrast measure sees only blank paper. Look for repeated, wide,
// smooth troughs on bright paper, with structure in both directions.
// A uniform shadow, a straight ruling or isolated speckles do not vote.
function broadTrace(s,[x,y,w,h]){
  let count=0,rows=0;
  for(let j=Math.max(14,y+3);j<Math.min(D-14,y+h-3);j+=3){
    let marked=0;
    for(let i=x+14;i<x+w-14;i+=3){
      const k=j*W+i,v=s[k];
      if(v>245||v<150)continue;
      if(Math.abs(s[k+1]-s[k-1])+Math.abs(s[k+W]-s[k-W])>10)continue;
      const dx=Math.min(s[k-13],s[k+13])-v,dy=Math.min(s[k-W*13],s[k+W*13])-v;
      if(dx>=8&&Math.max(s[k-3],s[k+3])-v<=6&&Math.max(s[k-13*W],s[k+13*W])-v>=6||
         dy>=8&&Math.max(s[k-3*W],s[k+3*W])-v<=6&&Math.max(s[k-13],s[k+13])-v>=6){
        count++;marked++;
      }
    }
    if(marked>=3)rows++;
    if(rows>=3&&count>=20)return true;
  }
  return false;
}

function paleTrace(s,[x,y,w,h]){
  let run=0;
  const sum=k=>s[k]+s[k-1]+s[k+1]+s[k-W]+s[k-W-1]+s[k-W+1]+s[k+W]+s[k+W-1]+s[k+W+1];
  for(let j=y+7;j<y+h-7;j+=2){
    let marked=0;
    for(let i=x+7;i<x+w-7;i+=2){
      const k=j*W+i;
      if(s[k]>247)continue;
      const dark=sum(k);
      if(Math.max(Math.min(sum(k-6),sum(k+6)),Math.min(sum(k-6*W),sum(k+6*W)))-dark>68)marked++;
    }
    run=marked>=3?run+1:0;
    if(run>=4)return true;
  }
  return false;
}

// Faint lines can have less contrast than the absolute 'sharp' threshold.
// Measure the actual transition width at full pixel density. Apply only
// to low-contrast marks on bright paper and require texture elsewhere.
function finePencil(im,[x,y,w,h],q){
  if(q.light<226||q.features<12)return false;
  const s=im.values;
  let steep=0,broad=0,n=0,dark=0,centres=0,mass=0,sharp=0,soft=0;
  for(let j=y+3;j<y+h-3;j++)for(let i=x+3;i<x+w-3;i++){
    const k=j*W+i,dx=Math.abs(s[k+2]-s[k-2]),dy=Math.abs(s[k+2*W]-s[k-2*W]);
    const d=dx>dy?1:W,delta=Math.max(dx,dy);
    // A genuine thin stroke has bright paper on both sides.
    if(Math.max(Math.min(s[k-2],s[k+2]),Math.min(s[k-2*W],s[k+2*W]))-s[k]>=12)centres++;
    if(delta<12)continue;
    const step=Math.max(Math.abs(s[k]-s[k-d]),Math.abs(s[k]-s[k+d]),
      Math.abs(s[k-d]-s[k-2*d]),Math.abs(s[k+d]-s[k+2*d]));
    n++;
    if(delta>42)dark++;
    mass+=delta;
    if(step>=delta*.45){steep++;sharp+=delta;}
    if(step<delta*.35){broad++;soft+=delta;}
  }
  // Measure narrow strokes at full density, weighting the transition
  // by its contrast to separate repeated real strokes from paper noise.
  if(n>=48&&q.features<=650&&centres>=12&&sharp>=.76*mass&&soft<.065*mass)return true;
  return n>=48&&dark<.18*n&&steep>=.72*n&&broad<.065*n;
}

// With soft grey pencil the absolute edge threshold in quality() can
// discard a sharply resolved mark. Estimate edge width independently:
// what share of each 4-pixel transition occurs in a single pixel?
function fineEdges(im,[x,y,w,h],q,small=false){
  if(!q.focused||q.axes<10||q.score<(small ? .38 : .54)||q.detail<(small ? .39 : .54))return false;
  let n=0,steep=0,broad=0,horizontal=0;
  const s=im.values;
  for(let j=y+4;j<y+h-4;j+=2)for(let i=x+4;i<x+w-4;i+=2){
    const k=j*W+i,dx=Math.abs(s[k+2]-s[k-2]),dy=Math.abs(s[k+2*W]-s[k-2*W]);
    const d=dx>dy?1:W,delta=Math.max(dx,dy);
    if(delta<28)continue;
    const step=Math.max(Math.abs(s[k]-s[k-d]),Math.abs(s[k]-s[k+d]),
      Math.abs(s[k-d]-s[k-2*d]),Math.abs(s[k+d]-s[k+2*d]));
    n++;if(d===1)horizontal++;
    if(step>=delta*.43)steep++;
    if(step<delta*.34)broad++;
  }
  return n>=(small?20:48)&&Math.min(horizontal,n-horizontal)>=.18*n&&
    steep>=(small ? .67 : .62)*n&&broad<.11*n;
}

// A turned-up edge can leave a soft wedge on an otherwise empty margin.
// Unlike a stroke, shade touching the edge gets steadily lighter towards
// the centre. Inspect the entire block, including low contrast dips. Do
// not discard ink, an isolated dot, or anything away from the paper rim.
function marginShade(a,b,q){
  if(q.axes||q.features<20||q.focused||q.detail>.28||q.light<158||q.clipped>.1)return false;
  const [x,y,w,h]=b.rect;
  const bottom=b.y+b.h===D;
  if(!bottom&&b.y!==0)return false;
  const step=bottom?-W:W,start=x+(bottom?y+h-1:y)*W;
  let band=0,width=0;
  for(let i=2;i<w-2;i++){
    const k=start+i;
    let peak=a[k],low=255,high=0;
    for(let j=0;j<h-2;j++){
      const v=a[k+j*step];
      if(v<132||peak-v>7||j&&Math.abs(v-a[k+(j-1)*step])>13)return false;
      peak=Math.max(peak,v);
      if(j>=Math.min(42,h-12)){low=Math.min(low,v);high=Math.max(high,v);}
    }
    if(high-low>8)return false;
    band=low-a[k]>18?band+1:0;
    width=Math.max(width,band);
  }
  return width>=22;
}

// A plain strip of a ruled sheet can be high contrast and still have
// no letters to focus on. Require a long, axis-aligned line with clean
// paper on both sides. A dot, diagonal stroke or loop vetoes the shortcut.
function ruling(s,[x,y,w,h],q){
  if(q.axes>5||q.features<28)return false;
  function straight(n,rows,along,across){
    let marked=0,span=0;
    for(let r=3;r<rows-3;r++){
      let lo=255,hi=0;
      const start=y*W+x+r*across;
      for(let i=3;i<n-3;i+=2){
        const k=start+i*along,v=(2*s[k]+s[k-1]+s[k+1])/4;
        lo=Math.min(lo,v);hi=Math.max(hi,v);
      }
      if(hi-lo>12)return false;
      if(hi<q.light-8){
        if(!marked)span=r;
        if(r-span>9)return false;
        marked++;
      }
    }
    return marked>0;
  }
  return straight(w,h,1,W)||straight(h,w,W,1);
}

// Dense, black printed markings can make the mean brightness look like
// shadow. Require repeated sharp transitions in both directions AND real
// light paper between dark marks. A flat obstruction cannot qualify.
function densePrint(im,[x,y,w,h],q){
  if(!q.focused||q.score<.79||q.detail<.74||q.axes<Math.max(28,q.features*.20))return false;
  const a=im.values;
  let white=0,dark=0,across=0,down=0,n=0;
  for(let j=y+4;j<y+h-4;j+=2)for(let i=x+4;i<x+w-4;i+=2){
    const k=j*W+i;
    n++;if(a[k]>180)white++;if(a[k]<85)dark++;
    if(Math.abs(a[k-2]-a[k+2])>100)across++;
    if(Math.abs(a[k-2*W]-a[k+2*W])>100)down++;
  }
  return white>n*.21&&dark>n*.12&&Math.min(across,down)>n*.075;
}

// A block full of small sharp print can fall below the mean-light
// threshold under a moving phone shadow. Measure the paper between
// strokes locally. Reject dark occluders, weak contrast and broad marks.
function shadedPrint(im,[x,y,w,h],q){
  if(!q.focused||q.score<.88||q.detail<.80||q.axes<Math.max(60,q.features*.24)||
      q.light<103||q.clipped>.05)return false;
  // Paper under a phone shadow can fall below 130 while the ink is
  // still fully resolved. Use a bounded local white reference and
  // require real contrast, two-axis detail and matching fresh views.
  const white=Math.min(130,Math.max(109,q.light+3));
  const a=im.values;
  let count=0,n=0;
  for(let j=y;j<y+h-8;j+=16)for(let i=x;i<x+w-8;i+=16){
    let paper=0,dark=0,total=0;
    for(let v=j+2;v<Math.min(j+16,y+h-2);v+=2)for(let u=i+2;u<Math.min(i+16,x+w-2);u+=2){
      const k=v*W+u;
      if(a[k]>=white)paper++;
      if(a[k]<83)dark++;
      if(Math.max(Math.abs(a[k+2]-a[k-2]),Math.abs(a[k+2*W]-a[k-2*W]))>66)count++;
      total++;n++;
    }
    if(paper<total*.22||dark>total*.47)return false;
  }
  return count>n*.10;
}

// A small white occlusion can delete an entire letter without changing
// the block correlation. In shadows, compare against nearby paper, not
// a single global white point or an absolute darkness threshold.
function shadowInk(a,b,[x,y,w,h],dx,dy){
  const shift=dy*W+dx;
  for(let j=y;j<y+h;j+=3)for(let i=x;i<x+w;i+=3){
    if(j<4||j>=D-4||i<4||i>=W-4||j+dy<4||j+dy>=D-4||i+dx<4||i+dx>=W-4)continue;
    const k=j*W+i,p=k+shift;
    let low=255,high=0,light=0,dark=255;
    for(let v=-4;v<=4;v++)for(let r=v*W-4;r<=v*W+4;r++){
      low=Math.min(low,a[k+r]);high=Math.max(high,a[k+r]);
      light=Math.max(light,b[p+r]);dark=Math.min(dark,b[p+r]);
    }
    if(high-low>28&&high-a[k]>15&&light-dark<14)return false;
  }
  return true;
}

// Replacing several neighbours together is allowed only if their saved
// strokes survive in the new exposure. Estimate a common translation in
// the saved ink, then check every old block, including short words. This
// is a verification transform only. No cumulative resampling of the JPEG.
function retainedInk(saved,next,alpha,group){
  const marks=[];
  for(const {b} of group){
    if(!b.done||!b.ink)continue;
    const points=[];
    for(let j=b.y+2;j<b.y+b.h-2;j+=2)for(let i=b.x+2;i<b.x+b.w-2;i+=2){
      const k=j*W+i;
      if(saved[k]<180&&Math.max(saved[k-2],saved[k+2],saved[k-2*W],saved[k+2*W])-saved[k]>42)points.push(k);
    }
    if(points.length<8)return false;
    marks.push(points);
  }
  if(!marks.length)return false;
  const sample=marks.flat(),step=Math.max(1,Math.floor(sample.length/96));
  if(sample.length<36)return false;
  let best=-1,offset=0;
  for(let v=-14;v<=14;v++)for(let u=-14;u<=14;u++){
    const d=v*W+u;
    let score=0;
    for(let i=0;i<sample.length;i+=step){
      const k=sample[i],p=k+d;
      if(!alpha[4*p+3]||Math.abs(p%W-k%W)>14)continue;
      score+=Math.max(next[p-2],next[p+2],next[p-2*W],next[p+2*W])-next[p];
    }
    if(score>best){best=score;offset=d;}
  }
  for(const points of marks){
    const missing=[];
    for(const k of points){
      const p=k+offset;
      if(Math.abs(p%W-k%W)>14||!alpha[4*p+3])return false;
      if(Math.min(next[p],next[p+1],next[p-1],next[p-W],next[p+W])<=saved[k]+42)continue;
      // A single missing character can be far below 1% of a paragraph.
      // Compare clustered lost strokes locally as well as the overall rate.
      let local=1;
      for(let j=missing.length-1;j>=0;j--){
        if(k-missing[j]>14*W+10)break;
        if(Math.abs(k%W-missing[j]%W)<=10&&++local>=3)return false;
      }
      missing.push(k);
      if(missing.length>points.length*.06)return false;
    }
  }
  return true;
}

// A patch can agree with the surrounding paragraph even when both close
// exposures lose the same letter. Check the original suspect word against
// local paper tone, allowing two pixels of spread from the first blur.
function keepsWord(saved,next,alpha,[x,y,w,h],dx,dy){
  if(x+dx<0||y+dy<0||x+w+dx>W||y+h+dy>D||!visible(alpha,x+dx,y+dy,w,h))return false;
  const shift=dy*W+dx;
  let before=0,after=0,missing=0;
  for(let j=y;j<y+h;j+=2)for(let i=x;i<x+w;i+=2){
    const k=j*W+i;
    before=Math.max(before,saved[k]);after=Math.max(after,next[k+shift]);
  }
  for(let j=y+2;j<y+h-2;j++)for(let i=x+2;i<x+w-2;i++){
    const k=j*W+i,ink=before-saved[k];
    if(ink<35)continue;
    let contrast=0;
    for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++)
      contrast=Math.max(contrast,after-next[k+shift+v*W+u]);
    if(contrast<ink*.30&&++missing>=8)return false;
  }
  return true;
}

// A smear spreads ink over several pixels. An exact edge-to-edge
// comparison against it would reject even the correct sharp replacement.
// At the actual proposed join, check that every old stroke is still
// supported and that small neighbourhoods have not lost their ink.
function retainsBlurredInk(saved,next,alpha,b,dx,dy){
  const shift=dy*W+dx;
  let supported=0;
  for(let y=b.y+3;y<b.y+b.h-3;y+=2)for(let x=b.x+3;x<b.x+b.w-3;x+=2){
    const k=y*W+x,p=k+shift;
    if(saved[k]>178)continue;
    if(x+dx<4||x+dx>=W-4||y+dy<4||y+dy>=D-4||!alpha[4*p+3])return false;
    let before=0,after=0,min=255;
    for(let v=-3;v<=3;v++){
      for(let u=-3;u<=3;u++){
        const d=v*W+u;
        before+=Math.max(0,200-saved[k+d]);
        after+=Math.max(0,200-next[p+d]);
        min=Math.min(min,next[p+d]);
      }
    }
    if(min>saved[k]+42||before>300&&after<before*.28)return false;
    supported++;
  }
  return supported>=8;
}

// Reopen the *cut*, not the saved work. A fold can move one whole line
// relative to the rest of the sheet. Two independently confirmed sides
// can then disagree forever at a fixed cut. Move the cut to the outer
// perimeter of a contiguous group captured sharply in one exposure.
// Validate everything before writing the first pixel.
function repairGroup(seed,blocks,candidates,previous,current,rgba,mask,composite){
  const touches=(a,b)=>((a.x+a.w===b.x||b.x+b.w===a.x)&&a.y===b.y)||
    ((a.y+a.h===b.y||b.y+b.h===a.y)&&a.x<b.x+b.w&&b.x<a.x+a.w);
  const region=new Set([seed]);
  for(const b of region){
    for(const n of blocks)if(!region.has(n)&&(n.ink||n.late)&&touches(b,n)){
      region.add(n);
    }
  }
  const available=new Map(candidates.map(c=>[c.b,c]));
  function eligible(b){
    const c=available.get(b);
    return c?.ink&&c.repeat&&!b.late&&(!b.done||b.ink&&c.detail>=b.detail-.018)&&
      strokeOffset(previous,current,b,.82);
  }
  function verify(group){
    if(!retainedInk(composite,current,rgba,group))return;
    const outside=mask.slice();
    for(const {b} of group)for(let j=b.y/pitch;j<(b.y+b.h)/pitch;j++)
      outside.fill(0,j*NX+b.x/pitch,j*NX+(b.x+b.w)/pitch);
    for(const {b} of group){
      const shift=joinOffset(composite,current,rgba,outside,b,0,0);
      if(!shift||shift[0]||shift[1])return;
    }
    return group;
  }
  if([...region].every(eligible)){
    const full=verify(candidates.filter(c=>region.has(c.b)));
    if(full)return full;
  }
  // Adjacent ink can connect a small table to an offscreen heading.
  // Grow only across cuts that cannot stay in this exposure. Include all
  // adjacent unconfirmed writing and verify the resulting perimeter again.
  // A local attempt must preserve the suspect strokes as well as saved ink.
  const local=new Set([seed]),strip=new Uint8Array(N);
  for(const b of local){
    const delta=eligible(b);
    if(local.size>18||!delta)return;
    // The full region was visible in both exposures. Stay inside that
    // shared footprint while checking both directions of the local fit.
    const inset=[b.x+6,b.y+6,b.w-12,b.h-12];
    if(!keepsWord(previous,current,rgba,inset,...delta)||
       !keepsWord(current,previous,rgba,inset,-delta[0],-delta[1]))return;
    if(!b.done){
      const offset=strokeOffset(composite,current,b)||matchSoftPrint(composite,current,b);
      if(!offset||Math.max(Math.abs(offset[0]),Math.abs(offset[1]))>2||
        !retainsBlurredInk(composite,current,rgba,b,...offset)||
        !keepsWord(composite,current,rgba,b.rect,...offset))return;
    }
    for(const n of region){
      if(local.has(n)||!touches(b,n))continue;
      if(n.done){
        strip.fill(0);
        for(let j=n.y/pitch;j<(n.y+n.h)/pitch;j++)
          strip.fill(1,j*NX+n.x/pitch,j*NX+(n.x+n.w)/pitch);
        const shift=joinOffset(composite,current,rgba,strip,b,0,0);
        if(shift&&!shift[0]&&!shift[1])continue;
      }
      local.add(n);
    }
  }
  if(local.size>1)return verify(candidates.filter(c=>local.has(c.b)));
}

// Local sampling rate in real camera pixels per output pixel. Account
// for perspective and foreshortening, not the size of the enlarged JPEG.
function sampling(H,rx,ry,{x,y,w,h}){
  const u=(x+w*.5)/W,v=(y+h*.5)/D;
  const [a,b]=point(H,u,v),[c,d]=point(H,u+1/W,v),[e,f]=point(H,u,v+1/D);
  const ax=(c-a)*rx,ay=(d-b)*ry,bx=(e-a)*rx,by=(f-b)*ry;
  return Math.abs(ax*by-ay*bx)/Math.max(Math.hypot(ax,ay),Math.hypot(bx,by),.001);
}

// A smooth illumination estimate, computed only from this exposure.
// High percentile ignores dark strokes. Match paper across exposures
// without alpha-blending double images of the text.
function illumination(im,data){
  const size=36,n=W/size,rows=Math.ceil(D/size),gain=new Float32Array(n*rows);
  // Measure broad colour gradients only, never white-balance individual
  // blocks. Median slopes across distant strips ignore isolated drawings.
  const strip=()=>({r:new Uint16Array(129),b:new Uint16Array(129),count:0});
  const across=Array.from({length:n},strip),down=Array.from({length:rows},strip);
  const hist=new Uint16Array(256),red=new Uint32Array(129),blue=new Uint32Array(129);
  // Two lights can cast a moving curved shadow. The colour of the
  // paper then follows its brightness more closely than its position.
  const groups=Array.from({length:32},()=>({r:new Uint32Array(129),b:new Uint32Array(129),count:0,sum:0}));
  let valid=0,paper=0;
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    hist.fill(0);let samples=0;
    for(let y=j*size+1;y<Math.min(D,(j+1)*size);y+=3)
      for(let x=i*size+1;x<(i+1)*size;x+=3){
        const k=y*W+x;
        if(!data[4*k+3])continue;
        hist[im.values[k]]++;samples++;valid++;
        if(im.values[k]<165)continue;
        const g=data[4*k+1];
        const dr=Math.round(256*(data[4*k]-g)/g),db=Math.round(256*(data[4*k+2]-g)/g);
        if(Math.abs(dr)>64||Math.abs(db)>64)continue;
        red[64+dr]++;blue[64+db]++;paper++;
        if(y%9===1&&x%9===1){
          const group=groups[im.values[k]>>3];
          group.r[64+dr]++;group.b[64+db]++;group.count++;
          group.sum+=im.values[k];
        }
        const a=across[i],b=down[j];
        a.r[64+dr]++;a.b[64+db]++;a.count++;
        b.r[64+dr]++;b.b[64+db]++;b.count++;
      }
    let level=255,left=samples*.17;
    while(level>0&&left>hist[level])left-=hist[level--];
    gain[i+n*j]=242/Math.max(130,level);
  }
  function ratio(bins,count=paper){
    let i=0,total=0;
    while((total+=bins[i])<count*.5)i++;
    return 1+(i-64)/256;
  }
  const enough=paper>=Math.max(500,valid*.55);
  function slope(strips,channel){
    if(!enough)return 0;
    const values=strips.map(s=>s.count>=420?ratio(s[channel],s.count):null),slopes=[];
    for(let i=0;i<values.length;i++)if(values[i]!=null)
      for(let j=i+Math.ceil(values.length/3);j<values.length;j++)if(values[j]!=null)
        slopes.push((values[j]-values[i])/(j-i));
    if(slopes.length<20)return 0;
    slopes.sort((a,b)=>a-b);
    return clamp(slopes[slopes.length>>1],-.32/values.length,.32/values.length);
  }
  // Fit only when both warm and cool paper are common and the
  // intervening tones support the same slope. Distinct coloured marks
  // do not vote via an isolated patch or get balanced separately.
  if(enough){
    const total=groups.reduce((n,s)=>n+s.count,0),tones=groups.filter(s=>s.count>=total*.07&&s.count>=100);
    if(tones.length>=2){
      const a=tones[0],b=tones.at(-1),lo=a.sum/a.count,hi=b.sum/b.count;
      const ar=ratio(a.r,a.count),ab=ratio(a.b,a.count);
      const br=ratio(b.r,b.count),bb=ratio(b.b,b.count);
      if(hi-lo>24&&ar<.98&&ab>1.04&&br>1.02&&bb<.96){
        const scale=242/hi,range=242/lo-scale;
        let support=0,transition=0;
        for(const s of groups)if(s.count>=36){
          const t=clamp((242*s.count/s.sum-scale)/range,0,1);
          if(Math.abs(ratio(s.r,s.count)-br-t*(ar-br))<.035&&
             Math.abs(ratio(s.b,s.count)-bb-t*(ab-bb))<.035){
            support+=s.count;
            if(t>.12&&t<.88)transition+=s.count;
          }
        }
        if(support>=total*.9&&transition>=total*.03){
          // Precompute the smooth colour correction on the same broad
          // illumination grid. No extra per-pixel colour measurement.
          const rgb=new Float32Array(gain.length*3);
          for(let i=0;i<gain.length;i++){
            const t=clamp((gain[i]-scale)/range,0,1);
            const r=br+t*(ar-br),b=bb+t*(ab-bb),g=gain[i]*(r+2+b)*.25;
            rgb[3*i]=g/r;rgb[3*i+1]=g;rgb[3*i+2]=g/b;
          }
          return (start,len,y,dest,source,dx,dy,luma)=>{
            // Bilinear interpolation along the row. The three gains
            // vary linearly until the next grid centre.
            const offset=dx+dy*W,row=clamp((y+dy)/size-.5,0,rows-1);
            const lo=Math.floor(row),hi=Math.min(rows-1,lo+1),t=row-lo;
            let x=start,i=4*(x+y*W),k=i+offset*4;
            while(x<start+len){
              const col=(x+dx)/size-.5,l=Math.floor(col),a=col-l;
              const end=Math.min(start+len,Math.max(x+1,(l+1.5)*size-dx));
              const u=3*(n*lo+clamp(l,0,n-1)),v=3*(n*hi+clamp(l,0,n-1)),d=l>=0&&l<n-1?3:0;
              const r=rgb[u]*(1-t)+rgb[v]*t,g=rgb[u+1]*(1-t)+rgb[v+1]*t,b=rgb[u+2]*(1-t)+rgb[v+2]*t;
              const dr=(rgb[u+d]*(1-t)+rgb[v+d]*t-r)/size;
              const dg=(rgb[u+d+1]*(1-t)+rgb[v+d+1]*t-g)/size;
              const db=(rgb[u+d+2]*(1-t)+rgb[v+d+2]*t-b)/size;
              let R=r+a*size*dr,G=g+a*size*dg,B=b+a*size*db;
              for(;x<end;x++,i+=4,k+=4,R+=dr,G+=dg,B+=db){
                dest[i]=source[k]*R;
                dest[i+1]=source[k+1]*G;
                dest[i+2]=source[k+2]*B;
                dest[i+3]=255;
                luma[i/4]=(dest[i]+2*dest[i+1]+dest[i+2])>>2;
              }
            }
          };
        }
      }
    }
  }
  const rx=slope(across,'r'),ry=slope(down,'r'),bx=slope(across,'b'),by=slope(down,'b');
  const rGain=enough?ratio(red):1,bGain=enough?ratio(blue):1;
  const cx=across.reduce((sum,s,i)=>sum+i*s.count,0)/(paper||1);
  const cy=down.reduce((sum,s,i)=>sum+i*s.count,0)/(paper||1);
  return (start,len,y,dest,source,dx,dy,luma)=>{
    const offset=dx+dy*W;
    const row=clamp((y+dy)/size-.5,0,rows-1),lo=Math.floor(row),hi=Math.min(rows-1,lo+1),t=row-lo;
    for(let x=start;x<start+len;x++){
      const col=clamp((x+dx)/size-.5,0,n-1),l=Math.floor(col),r=Math.min(n-1,l+1),a=col-l;
      const scale=(gain[l+n*lo]*(1-a)+gain[r+n*lo]*a)*(1-t)+(gain[l+n*hi]*(1-a)+gain[r+n*hi]*a)*t;
      const redRatio=clamp(rGain+rx*(col-cx)+ry*(row-cy),.75,1.25);
      const blueRatio=clamp(bGain+bx*(col-cx)+by*(row-cy),.75,1.25);
      const kg=(redRatio+2+blueRatio)*.25,kr=kg/redRatio,kb=kg/blueRatio;
      const i=4*(x+y*W),k=i+offset*4;
      dest[i]=source[k]*scale*kr;
      dest[i+1]=source[k+1]*scale*kg;
      dest[i+2]=source[k+2]*scale*kb;
      dest[i+3]=255;
      luma[i/4]=(dest[i]+2*dest[i+1]+dest[i+2])>>2;
    }
  };
}
// A horizontal shake can leave the horizontal edges of every line
// razor sharp. Check both axes of the structure tensor, including the
// cross term for diagonal motion. Exclude the desk, outer paper edges
// and invalid pixels in cropped views. Featureless paper has no vote.
function smeared(s,rgba){
  let xx=0,yy=0,xy=0,n=0,high=0,horiz=0,vert=0;
  for(let y=16;y<D-16;y+=3)for(let x=16;x<W-16;x+=3){
    const k=x+y*W;
    if(!rgba[4*(k-W-1)+3]||!rgba[4*(k+W+1)+3]||
       !rgba[4*(k-W+1)+3]||!rgba[4*(k+W-1)+3])continue;
    const dx=s[k+1]-s[k-1],dy=s[k+W]-s[k-W];
    if(dx*dx+dy*dy<900)continue;
    // Long straight rules on an exercise book aren't a camera pan.
    if(Math.abs(dx)<9&&x>40&&x<W-40&&rgba[4*(k-37)+3]&&rgba[4*(k+37)+3]&&
       Math.abs(s[k+W-37]-s[k-W-37]-dy)<14&&Math.abs(s[k+W+37]-s[k-W+37]-dy)<14)continue;
    xx+=dx*dx;yy+=dy*dy;xy+=dx*dy;n++;
    if(!rgba[4*(k-3*W-3)+3]||!rgba[4*(k+3*W+3)+3]||
       !rgba[4*(k+3*W-3)+3]||!rgba[4*(k-3*W+3)+3])continue;
    if(dx*dx+dy*dy>128*128)high++;
    // A short streak can retain strong perpendicular edges. Check
    // gradient persistence along the trail and across it separately.
    horiz+=dx*(s[k+3]-s[k+1])+dy*(s[k+2+W]-s[k+2-W]);
    vert+=dx*(s[k+2*W+1]-s[k+2*W-1])+dy*(s[k+3*W]-s[k+W]);
  }
  if(n<=380)return false;
  const energy=xx+yy,power=Math.hypot(xx-yy,2*xy);
  return power>.79*energy||n>900&&power>.52*energy&&high<.31*n&&
    (power>.55*energy&&Math.min(horiz,vert)>-.50*energy&&Math.max(horiz,vert)>.68*energy&&
     Math.min(horiz,vert)<-.06*energy||
     // Interpolation during rectification weakens the signed
     // cross-trail contrast on a slightly rotated page.
     high<.17*n&&Math.max(horiz,vert)>.62*energy&&Math.abs(Math.min(horiz,vert))<.12*energy||
     Math.abs(2*xy)>.32*energy&&high<.08*n&&power>.62*energy);
}
// A single fast pan can leave crisp edges perpendicular to the motion.
// Look for parallel streaks across a word, including short words between
// sharp neighbours. Pool 16 x 12 cells into overlapping 32 x 24 windows.
// A ruling or a pen stroke also has a preferred direction. Require texture
// across both axes and repeated gradients *along* the inferred motion.
function localStreaks(a,rgba){
  const nx=Math.ceil(W/16),ny=Math.ceil(D/12),size=nx*ny;
  // Measure gradients relative to the brightness of this exposure.
  // Normalizing only at export can make a trail appear for the first
  // time after the last block was accepted. Use a sparse white point.
  const bins=new Uint32Array(256);
  let samples=0;
  for(let k=0;k<a.length;k+=251)if(rgba[4*k+3]){bins[a[k]]++;samples++;}
  let white=255,skip=samples*.17;
  while(white>150&&skip>bins[white])skip-=bins[white--];
  const gain=white<220?242/white:1;
  const xx=new Float32Array(size),yy=new Float32Array(size),xy=new Float32Array(size);
  const count=new Uint8Array(size),high=new Uint8Array(size),strength=new Uint16Array(size);
  for(let y=10;y<D-10;y+=2){
    const row=Math.floor(y/12)*nx;
    for(let x=10,k=y*W+10;x<W-10;x+=2,k+=2){
      const u=(a[k+1]-a[k-1])*gain,v=(a[k+W]-a[k-W])*gain,sq=u*u+v*v;
      if(sq<256||!rgba[4*k+3])continue;
      const i=row+(x>>4);
      xx[i]+=u*u;yy[i]+=v*v;xy[i]+=2*u*v;
      count[i]++;strength[i]+=Math.max(Math.abs(u),Math.abs(v));
      if(sq>128*128)high[i]++;
    }
  }
  // Local loss of detail matters in relation to *this* page. A naturally
  // faint pencil stroke, handwriting slant or regular ruling on its own
  // is not evidence that the camera moved.
  const total=(a,i)=>a[i]+a[i+1]+a[i+nx]+a[i+nx+1];
  let scene=0,sharp=0;
  for(let i=0;i<size;i++){scene+=count[i];sharp+=high[i];}
  const spots=[];
  const image={values:a,width:W,height:D};
  for(let j=1;j<ny-2;j++){
    let shortLast=-2,shortAxis=0,shortRun=0;
    let last=-2,px=0,py=0,chain=0,weak=-2,run=0;
    for(let col=1;col<nx-2;col++){
      const i=nx*j+col,n=total(count,i);
      if(n<46||total(strength,i)>100*n||total(high,i)>.36*n)continue;
      // Reuse the overlapping windows for defocus too. Unlike a pan,
      // optical blur can soften letters equally in both directions.
      // Check the width of the transitions, not just faintness: pencil
      // and ruled paper should not trigger a mandatory close pass.
      if(sharp>scene*.24&&n>=55&&total(strength,i)<47*n&&total(high,i)<.035*n){
        const x=col*16,y=j*12,r=[x-3,y-3,38,30];
        if(visible(rgba,...r)){
          const q=quality(image,r);
          if(q.detail<.65&&q.score<.76&&q.features>=64&&q.axes>=.18*q.features&&
             hasStroke(a,r)&&!finePencil(image,r,q)&&
             (q.light<224&&total(high,i)===0||!fineEdges(image,r,q,true))){
            spots.push([x+16,y+12,r]);
            continue;
          }
        }
      }
      const A=total(xx,i),B=total(yy,i),u=(A-B)/(A+B),v=total(xy,i)/(A+B);
      const power=u*u+v*v;
      // A three-pixel pan erases fine print before a two-pixel gradient
      // lag becomes convincing. Compare at a one-pixel lag along the pan
      // and check for much weaker correlation across it in adjacent windows.
      // Even at low contrast a sharp stroke can jump by half its range
      // on one pixel. Exclude these strokes before counting the run.
      if(n>=60&&sharp>scene*.35&&total(high,i)<.33*n&&power<.64&&
          Math.abs(u)>.06&&Math.abs(v)<.36){
        const along=u<0?1:W,across=u<0?W:1;
        let energy2=0,peak=0,low=255,bright=0,dot=0,den=0,reverse=0,rows=0;
        for(let t=0;t<24;t+=2){
          let hits=0;
          for(let l=0,k=(j*12+t)*W+col*16;l<32;l+=2,k+=2){
            const dx=a[k+1]-a[k-1],dy=a[k+W]-a[k-W];
            // A cast shadow lowers ink and paper together. Use the brightest
            // sample in the same window as the local paper ceiling. Keep
            // the global ceiling for highlights and the original edge test.
            bright=Math.max(bright,a[k]);
            if((dx*dx+dy*dy)*gain*gain<256)continue;
            hits++;low=Math.min(low,a[k]);energy2+=2*(dx*dx+dy*dy);
            const g=a[k+across]-a[k-across];
            for(let d=-1;d<=1;d+=2){
              const p=k+along*d,h=a[p+across]-a[p-across],r=k+across*d*2;
              peak=Math.max(peak,Math.abs(a[p]-a[k]));dot+=2*g*h;den+=g*g+h*h;
              reverse+=dx*(a[r+1]-a[r-1])+dy*(a[r+W]-a[r-W]);
            }
          }
          if(hits>=3)rows++;
        }
        if(rows>=7&&peak<.47*(Math.min(white,bright)-low)&&dot>.815*den&&reverse<.08*energy2){
          shortRun=shortLast===col-1&&shortAxis===along?shortRun+1:1;
          shortLast=col;shortAxis=along;
          if(shortRun>=3&&visible(rgba,col*16-4,j*12-4,40,32))spots.push([col*16+16,j*12+12]);
        }
      }
      if(total(strength,i)>90*n||total(high,i)>.28*n)continue;
      // A shallow diagonal can spread the edge energy across both
      // axes. Require a dense loss of strong edges relative to crisp
      // type on both sides before considering that weaker signal.
      const mixed=power>=.12&&power<.33&&n>=66&&total(strength,i)<47*n&&
        sharp>scene*.40&&total(high,i)<.035*n;
      if((!mixed&&power<.33)||power>.987)continue;
      const x=col*16,y=j*12;
      if(!visible(rgba,x-4,y-4,40,32))continue;
      const angle=Math.atan2(v,u)/2;
      const step=Math.abs(Math.round(2*Math.cos(angle))*W-Math.round(2*Math.sin(angle)));
      if(!step)continue;
      let cross=0,energy=0,rows=0,cols=0;
      for(let t=0;t<24;t+=2){
        let hits=0;
        for(let l=0,k=(y+t)*W+x;l<32;l+=2,k+=2){
          const dx=a[k+1]-a[k-1],dy=a[k+W]-a[k-W],sq=dx*dx+dy*dy;
          if(sq*gain*gain<256)continue;
          hits++;cols|=1<<(l>>1);
          for(let d=-step;d<=step;d+=2*step){
            const p=k+d,g=a[p+1]-a[p-1],h=a[p+W]-a[p-W];
            cross+=2*(dx*g+dy*h);energy+=sq+g*g+h*h;
          }
        }
        if(hits>=3)rows++;
      }
      if(rows<7||cross<(mixed ? .52 : .60)*energy)continue;
      let span=0;
      while(cols){span++;cols&=cols-1;}
      if(span<11||mixed&&(rows<8||span<13))continue;
      const avg=total(strength,i)/n;
      let nearby=0,resolved=0;
      for(let d=Math.max(0,col-9);d<=Math.min(nx-1,col+10);d++){
        if(d===col||d===col+1)continue;
        const k=nx*j+d;
        nearby+=count[k]+count[k+nx];resolved+=high[k]+high[k+nx];
      }
      // Even a few letters can leave a low-energy but very coherent
      // trail. Demand stronger corroboration for sparse observations.
      const supported=n>=61||avg<30&&rows>=9&&span>=12&&cross>.9*energy&&power>.55;
      const contrast=supported&&nearby>=125&&resolved>nearby*(mixed ? .45 : .35)&&
        (avg<42||power>.78||sharp>scene*.40)&&total(high,i)*nearby<.56*resolved*n;
      const reliable=cross>.84*energy&&power>.44&&span>=12&&n>=70;
      // In the middle of a whole smeared line, both neighbours can be
      // smeared as well. Require three consecutive dense, soft windows
      // with similar gradients and a clear loss relative to this page.
      if(sharp>scene*.39&&n>=76&&avg<64&&total(high,i)<.10*n&&
          rows>=8&&span>=14&&cross>.56*energy){
        run=weak===col-1&&u*px+v*py>.14?run+1:1;
        weak=col;
      }
      const band=weak===col&&run>=3;
      if(!supported||mixed&&!contrast&&!band){px=u;py=v;continue;}
      chain=last===col-1&&u*px+v*py>.42?chain+1:1;
      // Short motion on a very crisp page may still have hard edges.
      // Look for a chain of parallel, correlated transitions there.
      const strip=sharp>scene*.42&&chain>=2&&n>=75&&span>=12&&
        power>.38&&cross>.72*energy&&total(high,i)<.25*n;
      if(contrast||band||strip||reliable&&(sharp>scene*.35&&chain>=2&&avg<56||
          chain>=4&&n>=82&&span>=14&&(Math.abs(v)>.32&&avg<37||cross>.946*energy&&avg<54))){
        spots.push([x+16,y+12]);
      }
      last=col;px=u;py=v;
    }
  }
  return spots;
}

// Two sharp observations bracketing a lost pose must agree even on a
// short word beside much larger text. Global correlation alone can miss
// a changed letter. Compare dark strokes locally in both directions.
function matchesInk(a,b,block,dx,dy){
  const [x,y,w,h]=block.rect,delta=dy*W+dx;
  if(x+dx<0||y+dy<0||x+w+dx>W||y+h+dy>D)return false;
  for(let j=y+1;j<y+h-1;j+=12)for(let i=x+1;i<x+w-1;i+=12){
    const stop=Math.min(j+12,y+h-1),end=Math.min(i+12,x+w-1);
    let u=0,v=0,errors=0;
    for(let r=j;r<stop;r++)for(let c=i;c<end;c++){
      const k=r*W+c;
      u=Math.max(u,a[k]);v=Math.max(v,b[k+delta]);
    }
    for(let r=j;r<stop;r++)for(let c=i;c<end;c++){
      const k=r*W+c,p=k+delta;
      if(u-a[k]<28&&v-b[p]<28)continue;
      let s=0,t=0;
      for(let m=-W;m<=W;m+=W)for(let d=m-1;d<=m+1;d++){
        s=Math.max(s,u-a[k+d]);t=Math.max(t,v-b[p+d]);
      }
      if((u-a[k]>t*1.6+22||v-b[p]>s*1.6+22)&&++errors>=4)return false;
    }
  }
  return true;
}

export function createPage(photo,ref,H0){
  const locate=tracker(ref,H0);
  photo.width=W;photo.height=D;
  const ctx=photo.getContext('2d'),out=ctx.createImageData(W,D),raw=ctx.createImageData(W,D);
  const owner=new Uint32Array(N),mask=new Uint8Array(N),composite=new Uint8Array(W*D);
  const uncertain=new Uint8Array(N);
  const audit={rejectedFocus:0,rejectedJoin:0,rejectedMotion:0,targetFixed:0,outputChecks:0};
  let frames=0,base,blocks,count=0,progress=0,improvements=0,reason='steady';
  let measured=0,registered=0,target=null,prior,moving=false,pendingText=0;
  // One extra luminance plane, independent of the first frame and of the
  // composited JPEG. Only a fully visible, sharp block can vote twice.
  let previous,repairs=0,sequence=0,lastFull=-Infinity,lastPose,missedPreview=false,missedFull=false;
  // Keep the destination in page coordinates through partial visibility
  // and focus changes. All other regions still receive every exposure.
  // Never aim at an already green neighbour just because a probe overlaps.
  // Reuse a luminance scratch plane only after a failed shadow join.
  let aim,joinPreview,joinRow;
  function chooseTarget(){
    if(target&&aim&&(!target.done||target.late))return;
    target=aim=null;
    if(!progress)return;
    const rank=b=>(b.seen?4:0)+(b.ink?1:0)+(b.strong?1:0);
    for(const b of blocks)if((!b.done||b.late)&&(!target||rank(b)>rank(target)))target=b;
    if(!target)return;
    const {x,y,w,h,soft}=target;
    aim=soft&&soft[0]*W>=x&&soft[0]*W<x+w&&soft[1]*D>=y&&soft[1]*D<y+h?
      soft:[(x+w/2)/W,(y+h/2)/D];
  }
  function interrupt(){
    previous=null;missedPreview=missedFull=false;
    for(const b of blocks||[]){b.run=0;b.blank=0;b.edgeRun=0;}
  }
  function discontinuity(){
    // Discard only transient evidence. The page, its confirmed pixels,
    // original lettering and outstanding target survive the interruption.
    interrupt();locate.discontinuity();
    prior=lastPose=undefined;moving=false;lastFull=-Infinity;
    for(const b of blocks||[]){b.earlyRun=0;b.softSeq=b.lastSharp=-1;}
  }
  function merge(im,edges,shot,archived=false,trackOnly=false,now){
    let zoomOrigin,zoomLimit;
    const H=frames?locate(im,edges,archived,aim):H0;
    if(!archived)measured++;
    const run=archived?'earlyRun':'run';
    if(!H){
      // Preview-only frames never vote. A single missing preview between
      // two fresh, registered exposures must not wipe out the first vote.
      if(archived){for(const b of blocks||[])b.earlyRun=0;}
      else if(trackOnly&&!missedPreview&&!missedFull&&now>=lastFull&&now-lastFull<170)
        missedPreview=true;
      // A missed pose is not an exposure. On an established page keep
      // one pending ink observation through one such miss, for at most
      // two full-resolution sampling intervals. Never bridge blank paper,
      // shadow votes, repeated failures or an observed motion veto.
      else if(progress&&previous&&!missedPreview&&!missedFull&&now>lastFull&&now-lastFull<=360){
        missedFull=true;
        for(const b of blocks){
          b.blank=b.edgeRun=0;b.softSeq=-1;
          if(!b.ink||b.lastSharp!==sequence)b.run=0;
        }
      }
      else interrupt();
      return;
    }
    if(!archived){
      if(missedPreview&&!(now>=lastFull&&now-lastFull<=350))interrupt();
      if(missedFull&&(!(now>lastFull&&now-lastFull<=720)||
          [[.25,.25],[.75,.25],[.25,.75],[.75,.75]].some(([u,v])=>
            dist(point(H,u,v),point(lastPose,u,v))>24)))interrupt();
      registered++;moving=false;
      // Use the movement of inner page points, not far-off, extrapolated
      // corners. This is a conservative veto for a whip pan, not a way
      // to infer exposure time from the application's refresh rate.
      if(Number.isFinite(now)){
        const dt=now-prior?.now;
        if(dt>0&&dt<350){
          const drift=[[.25,.25],[.75,.25],[.25,.75],[.75,.75]].map(
            ([u,v])=>dist(point(H,u,v),point(prior.H,u,v)));
          // On a slow phone a fast sweep can span the whole frame between
          // callbacks. Cap the allowed displacement in 512px probe space.
          // A stable return is still eligible immediately after a move.
          const limit=Math.min(24,.42*Math.max(20,dt));
          moving=drift.sort((a,b)=>a-b)[1]>limit;
          // During an axial approach, distant points can leave the frame
          // while the actual words barely move. Verify expansion around
          // the optical centre, then veto motion per block, not per sheet.
          if(moving&&target&&aim&&progress&&dt>=80){
            const inv=inverse(prior.H),x=im.width/2,y=im.height/2;
            if(inv){
              const project=(u,v)=>point(H,...point(inv,u,v));
              const [a,b]=project(x,y),[r,t]=project(x+80,y),[l,d]=project(x,y+80);
              const sx=(r-a)/80,sy=(d-b)/80;
              if(Math.hypot(a-x,b-y)<6&&sx>1.025&&sx<1.225&&
                 Math.abs(sx-sy)<.036&&Math.abs(t-b)<3&&Math.abs(l-a)<3&&
                 dist(point(H,...aim),point(prior.H,...aim))<=limit){
                zoomOrigin=prior.H;zoomLimit=limit;moving=false;
              }
            }
          }
        }
        prior={H,now};
      }
      if(moving){
        audit.rejectedMotion++;
        interrupt();
        return H;
      }
    }
    if(trackOnly)return H;
    const bridge=!archived&&missedFull;
    if(!archived){missedPreview=missedFull=false;lastFull=now;lastPose=H;}
    const g=shot.getContext('2d',{willReadFrequently:true});
    const current=warp(g.getImageData(0,0,shot.width,shot.height),im,H,raw);
    frames++;
    if(smeared(current.values,raw.data)||(!base&&(!edges.H||archived))){
      // Never let a streak become handwriting, a cut line or a reference
      // for later alignment. An unconfirmed preview is not exportable.
      if(frames===1)out.data.set(raw.data);
      if(!archived)interrupt();
      else for(const b of blocks||[])b.earlyRun=0;
      if(!archived){reason='steady';moving=true;audit.rejectedMotion++;}
      return H;
    }
    const first=!base;
    if(first){base=current;blocks=regions(current);}
    let white=0,samples=0,warm=0;
    for(let i=0;i<current.values.length;i+=257)if(raw.data[4*i+3]){
      samples++;if(current.values[i]>=253)white++;
      if(raw.data[i*4]-raw.data[i*4+2]>50)warm++;
    }
    const whitePaper=white>samples*.53,problems={covered:0,distance:0,light:0,focus:0,align:0,seam:0,steady:0};
    const focus=withoutRulings(current,raw.data);
    const streaks=localStreaks(focus.grid||focus.values,raw.data);
    const oldTarget=target;
    const candidates=[],diffuse=[],shades=[];
    let sharp=0;
    for(const b of blocks){
      const {x,y,w,h}=b;
      b[run]??=0;
      if(zoomOrigin&&[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].some(([u,v])=>
        !(dist(point(H,u/W,v/D),point(zoomOrigin,u/W,v/D))<=zoomLimit))){
        b.run=b.blank=b.edgeRun=0;b.softSeq=-1;b.issue='steady';b.seen=false;b.soft=null;
        continue;
      }
      const seen=visible(raw.data,x,y,w,h);
      if(!archived){b.seen=!!seen;b.issue=seen?'steady':'outside';b.soft=null;}
      if(!seen){b[run]=0;if(!archived){b.blank=0;b.edgeRun=0;}continue;}
      const q=quality(focus,b.rect);
      const density=sampling(H,shot.width/im.width,shot.height/im.height,b);
      if(!archived)b.density=density;
      const shade=!archived&&!b.ink&&!b.done&&!b.probe&&marginShade(current.values,b,q);
      if(!shade&&!archived)b.edgeRun=0;
      const ruled=shade||!b.ink&&(ruling(focus.values,b.rect,q)||
        straightBands(current.values,b.rect,focus===current?q:quality(current,b.rect),raw.data));
      const broad=!ruled&&q.features<12&&q.light>=226&&broadTrace(focus.values,b.rect);
      const pale=broad||!ruled&&q.features<12&&q.light>=249&&paleTrace(focus.values,b.rect);
      const ink=pale||(!ruled&&!q.flat&&q.features>=12&&hasStroke(focus.values,b.rect));
      let fail,pencil=false,dim=false;
      if(first&&ink&&q.shaded&&q.light>=105&&q.light<135&&!densePrint(focus,b.rect,q))b.hadShade=true;
      if(warm<samples*.35&&obstructed(raw.data,b.rect))fail='covered';
      else if(((q.light<123||q.shaded)&&!(ink&&densePrint(focus,b.rect,q))&&
          !(dim=ink&&b.ink&&b.retry&&!b.done&&!archived&&shadedPrint(focus,b.rect,q)))||
          (!whitePaper&&(q.glare||q.clipped>.9)))fail='light';
      else if(density<.71)fail='distance';
      else if(pale)fail='focus';
      else if(ink&&(!q.focused||q.detail<.61||q.score<.70)&&!fineEdges(focus,b.rect,q)&&
          !(pencil=finePencil(focus,b.rect,q)))fail='focus';
      else if(ink&&q.score<.98){
        const spot=softWord(focus,b.rect);
        if(spot){fail='focus';if(!archived)b.soft=spot;}
      }
      if(shade){
        // Count distinct full-resolution observations, never a timer or
        // a preview, with actual in-focus writing on the same exposure.
        if(fail)b.edgeRun=0;
        else{shades.push(b);continue;}
      }
      if(!archived&&fail!=='covered'&&fail!=='light')b.observed=true;
      const streak=streaks.find(([u,v,r])=>r?
        u>=x-13&&u<x+w+13&&v>=y-9&&v<y+h+9:
        u>=x-56&&u<x+w+56&&v>=y-17&&v<y+h+17);
      if(streak&&ink){
        fail='focus';
        if(streak[2]&&!b.done&&!archived){b.probe=streak[2];b.probeDensity=density;}
        if(!archived)b.soft=[streak[0]/W,streak[1]/D];
      }
      // A closer camera can lose the context of a sharp overview. Check
      // the suspect word again at the same page coordinates even when
      // the surroundings are cropped or the autofocus has changed.
      const closer=b.probe&&density>b.probeDensity*1.1;
      if(b.probe&&!fail){
        const r=b.probe;
        if(!visible(raw.data,...r))fail='align';
        else{
          const probe=quality(focus,r);
          // A long smear can extend into the whitespace between two
          // letters. Allow a small halo to establish stroke presence,
          // keeping the actual detail estimate inside the original area.
          const halo=[r[0]-5,r[1]-5,r[2]+10,r[3]+10];
          if(!ink||probe.axes<7||!hasStroke(focus.values,r)&&
             !(probe.features>=20&&probe.detail>.78&&visible(raw.data,...halo)&&hasStroke(focus.values,halo)))fail='align';
          else if(probe.detail<.68&&!finePencil(focus,r,probe))fail='focus';
          else if(closer&&!keepsWord(base.values,current.values,raw.data,r,
            ...(strokeOffset(base.values,current.values,b)||[0,0])))fail='align';
        }
        if(fail&&!archived)b.soft=[(r[0]+19)/W,(r[1]+15)/D];
      }
      // A crease or passing shadow in the first view can set b.ink.
      // Permit a new paper observation only for *unfinished* regions.
      // Do not infer paper from glare or overwrite confidently seen ink.
      const recheck=!ink&&b.ink;
      if(recheck&&!fail&&(b.done||archived||b.strong||q.clipped>.20||
          hasStroke(focus.values,b.rect)))fail='align';
      if(!archived&&(!recheck||fail))b.blank=0;
      const evidence=ink&&fail!=='light'&&fail!=='covered'&&fail!=='distance';
      const emerging=ink&&b.done&&!b.ink;
      // Preserve the evidence that a sharply focused stroke existed.
      // One passing crease or unregistered frame cannot erase the page.
      if(evidence){
        // Keep a veto after a two-axis stroke, even if a later view loses contrast.
        if(!b.shaped&&(q.axes>=q.features*.08||q.focused)&&
           hasStroke(focus.values,b.rect,true)&&!(fail==='focus'&&crossingFold(focus,b.rect,q,raw.data)))b.shaped=true;
        if(!b.ink&&!b.done){b.run=0;b.earlyRun=0;b.ink=true;}
        if(!fail&&!pencil){sharp++;if(!archived&&b.shaped)b.strong=true;}
      }
      // The previous green paper stays in storage. Two registered sightings
      // of the same low-contrast word suspend completion until it is clear.
      if(emerging&&!archived&&previous&&fail==='focus'&&
          q.features>=26&&q.axes>=Math.max(7,q.features*.08)){
        if(b.softSeq===sequence&&strokeOffset(previous.values,current.values,b,.82))b.late=true;
        b.softSeq=sequence+1;
      }
      if(b.late&&!ink){if(!archived)b.issue=fail||'align';continue;}
      if(fail){
        if(broad&&fail==='focus')diffuse.push(b);
        if(!archived&&fail==='focus'){audit.rejectedFocus++;if(ink&&!b.done)b.retry=true;}
        if(!b.done)problems[fail]++;
        if(!archived)b.issue=fail;
        b[run]=0;continue;
      }
      // Even after the light improves, preserve the faint shapes of the
      // initial shadow. A covered letter may straddle two cut lines.
      if(!b.done&&b.hadShade&&ink&&!first){
        const off=strokeOffset(base.values,current.values,b)||matchSoftPrint(base.values,current.values,b)||[0,0];
        const [u,v,l,m]=b.rect;
        if(!shadowInk(base.values,current.values,[u-8,v-8,l+16,m+16],...off)){
          b.issue='align';b[run]=0;continue;
        }
      }
      if(emerging&&archived)continue;
      // Score real detail after warping. A close shot may win even on
      // already green text, but zoom alone may not rescue poor focus.
      const score=ink?q.detail+.11*Math.log2(Math.min(2,density)):.05;
      if(ink&&b.done&&b.ink&&!b.late&&q.detail<b.detail-.035)continue;
      let repeat=!!(ink&&!archived&&previous&&b.lastSharp===sequence);
      // A pose alone cannot link two observations across a tracking
      // gap. Match the actual strokes and reject a missing letter.
      if(bridge&&repeat){
        const shift=strokeOffset(previous.values,current.values,b,.82);
        repeat=!!(shift&&matchesInk(previous.values,current.values,b,...shift));
      }
      if(bridge&&!repeat)b.run=0;
      candidates.push({b,pencil,ink,dim,score,detail:q.detail,recheck,emerging,repeat,closer});
    }
    // A broad trace can meet the next cut on apparently blank paper.
    // Do not pin either half of a soft word to a provisional alignment.
    // Keep that horizontal band and touching rows open for the next sharp view.
    if(diffuse.length){
      for(let i=candidates.length-1;i>=0;i--){
        const {b}=candidates[i];
        if(!diffuse.some(d=>d.y<=b.y+b.h&&b.y<=d.y+d.h))continue;
        if(candidates[i].ink&&!candidates[i].pencil)sharp--;
        b[run]=0;
        if(!archived&&!b.done)b.issue='focus';
        candidates.splice(i,1);
      }
    }
    // A bad frame cannot confirm even blank regions merely by being bright.
    // Prefer a coherent full exposure when it improves the whole document.
    // White paper has no focus of its own. Only accept it when the
    // registered image shows sharp writing, never on a lone bright edge.
    const focusedPage=sharp>0&&sharp*3>=sharp+problems.focus;
    for(const b of shades){
      b.observed=true;b.issue='paper';b.run=0;
      if(!focusedPage||sharp<2){b.edgeRun=0;continue;}
      b.edgeRun=(b.edgeRun||0)+1;
      if(b.edgeRun<3)continue;
      b.run=1;
      candidates.push({b,ink:false,score:.05,detail:0});
    }
    const shadowed=candidates.some(c=>c.dim);
    const whole=!bridge&&!shadowed&&candidates.length===blocks.length&&sharp>0&&!blocks.some(b=>b.late)&&
      candidates.every(({b,score,detail,recheck,emerging})=>!recheck&&
        (!emerging||previous&&b.lastSharp===sequence)&&
        (!b.done||score>=b.best-.02&&detail>=b.detail-.02))&&
      candidates.some(({b,score,ink})=>ink&&score>b.best+.022)&&progress<N&&
      // An otherwise sharp sheet can still hide a whole word. If the
      // latest exposure cannot account for existing writing, only try
      // checked local joins.
      candidates.every(({b})=>!b.done||!b.ink||
        strokeOffset(composite,current.values,b,.78));
    let upgraded=false,write;
    const copy=(b,dx,dy)=>{
      write??=illumination(current,raw.data);
      // Preserve only the narrow exterior strip missing in this view.
      // Resetting the displacement on the whole block tears the first word.
      const left=Math.max(b.x,-dx),right=Math.min(b.x+b.w,W-dx);
      for(let j=Math.max(b.y,-dy);j<Math.min(b.y+b.h,D-dy);j++)
        write(left,right-left,j,out.data,raw.data,dx,dy,composite);
      if(b.done)for(let j=b.y/pitch;j<(b.y+b.h)/pitch;j++)
        mask.fill(1,j*NX+b.x/pitch,j*NX+(b.x+b.w)/pitch);
      for(let j=b.y/pitch;j<(b.y+b.h)/pitch;j++)
        owner.fill(frames,j*NX+b.x/pitch,j*NX+(b.x+b.w)/pitch);
    };
    if(first)copy({x:0,y:0,w:W,h:D},0,0);
    const promote=whole&&blocks.every(b=>b.done||b[run]>0);
    // Do not lock in a disconnected island of writing beyond a rejected
    // join. It could pin the other side to a different displacement and
    // make a subsequent good image impossible to insert.
    const conflicts=[];
    let freshLeft;
    for(const {b,pencil,ink,dim,score,detail,recheck,emerging,repeat,closer} of candidates){
      const {x,y,w,h}=b;
      if(ink&&!archived)b.lastSharp=sequence+1;
      if(!sharp||((!ink||pencil)&&!focusedPage)){
        if(!archived){b.blank=0;b.issue='context';}
        b[run]=0;continue;
      }
      if(recheck){
        // No contrast means no independent focus estimate. Three clean
        // views with sharp text nearby can disprove a transient dark edge.
        const nearby=candidates.some(c=>c.ink&&Math.abs(c.b.x-x)<W*.31&&Math.abs(c.b.y-y)<D*.24);
        // A sparse page may have no writing anywhere near a margin.
        // Require a sharp full view and at most one-axis evidence in the past.
        const margin=(x===0||x+w===W||y===0||y+h===D);
        const full=!b.shaped&&edges.H&&sharp>=3&&candidates.length===blocks.length;
        if(b.shaped||(!nearby&&!full)){
          b.blank=0;b.issue=b.shaped?'align':margin?'overview':'context';continue;
        }
        b.blank=(b.blank||0)+1;
        if(b.blank<3){b.issue='paper';continue;}
        b[run]=1;
      }
      if(emerging&&!repeat)continue;
      if(dim){
        // A first shadow observation earns no vote on its own. Require
        // another qualifying full exposure of exactly the same strokes.
        if(!repeat||!strokeOffset(previous.values,current.values,b,.82)){
          b.run=0;continue;
        }
        b.run=1;
      }
      // A sharp half can pin a different displacement on its neighbour.
      // Let the next exposure try both together once, then allow either
      // side to progress independently. No extra vote is manufactured.
      if((b.hadShade||shadowed&&b.retry)&&!b.done&&ink&&!b.waitedForJoin&&
          blocks.some(n=>n.y===y&&n.x===x+w&&n.ink&&!n.done&&n.retry&&
          !candidates.some(c=>c.b===n&&c.repeat))){
        b.waitedForJoin=true;b.issue='steady';continue;
      }
      if(whole&&!promote){
        if(!b.done){b[run]++;problems.steady++;}
        continue;
      }
      // A veto in the assembled page can concern ink previously rated
      // green. Its old score cannot block repair forever. Require two
      // matching fresh views, preserved ink and the normal join check.
      const flagged=b.late&&b.ink;
      if(flagged){
        if(!repeat||!strokeOffset(previous.values,current.values,b,.82)){
          if(!archived)b.issue=repeat?'align':'steady';
          continue;
        }
      // A closer camera alone cannot displace crisp printed letters.
      // Compare edge detail in page space before applying the zoom bonus.
      }else if(!whole&&b.done&&(!ink||b.ink&&
        (score<b.best+.014||detail<b.detail+(b.detail>.875 ? .04 : .01))))continue;
      let dx=0,dy=0;
      if(!whole&&ink&&!first){
        let shift=strokeOffset(base.values,current.values,b);
        if(!shift&&b.done){
          // The first exposure can remain blurry long after a better
          // patch was saved. Match that patch in fixed page coordinates.
          shift=strokeOffset(composite,current.values,b);
        }
        if(!shift&&(!b.done||!b.ink))shift=matchSoftPrint(base.values,current.values,b);
        if(shift)[dx,dy]=shift;
        else{
          // The first exposure may contain no usable lettering. Require
          // a second independently registered view of this same location.
          // Compare fresh strokes, never add the inter-frame displacement
          // to the page pose. Never replace different confirmed writing.
          const fresh=repeat&&(!b.done||emerging||flagged)&&
            strokeOffset(previous.values,current.values,b,.82);
          if(!fresh){
            if(!archived)audit.rejectedJoin++;
            if(!b.done)problems.align++;
            if(!archived)b.issue='align';
            b[run]=0;continue;
          }
          b[run]=1;
        }
        // Confirm against the output only once the patch is eligible.
      }
      // Only consecutive qualifying observations permit a new green region.
      if(!b.done&&++b[run]<2){problems.steady++;continue;}
      if(!whole&&!first){
        const blocked=ink&&conflicts.some(c=>
          c.y===y&&c.x+c.w===x||c.y+c.h===y&&x<c.x+c.w&&c.x<x+w);
        const refine=!blocked&&!b.done&&b.retry&&repeat&&
          !!strokeOffset(previous.values,current.values,b,.82);
        let joined=!blocked&&joinOffset(composite,current.values,raw.data,mask,b,dx,dy,recheck&&b.blank>=3,refine);
        if(!joined&&refine&&shadowed&&ink&&score>.78){
          // Check the cut again on the locally corrected paper tone
          // as it would actually be saved. Both images still have to
          // agree on the strokes crossing every outer edge.
          joinPreview??=new Uint8Array(W*D);
          joinRow??=new Uint8ClampedArray(4*W);
          write??=illumination(current,raw.data);
          const x0=Math.max(0,x-32),x1=Math.min(W,x+w+32),y1=Math.min(D,y+h+32);
          for(let j=Math.max(0,y-32);j<y1;j++)
            write(x0,x1-x0,0,joinRow,raw.data,0,j,joinPreview.subarray(j*W));
          joined=joinOffset(composite,joinPreview,raw.data,mask,b,dx,dy,false,true);
        }
        // A small word can cross a cut. The left half was just
        // sampled with a local shift and the right half may disagree by
        // one pixel. Try one common shift over the entire word, keeping
        // all four outer joins. Only revisit two new halves, independently
        // confirmed and preserving the visible strokes in both.
        // The dim centre of a phone shadow can meet a brighter half
        // of the same word. Require the complete pair to preserve its
        // original strokes and a shared one-pixel fit to its perimeter.
        let pairable=refine&&ink&&(closer&&!dim||shadowed&&b.retry);
        let recopy;
        const neighbour=freshLeft?.block;
        if(!joined&&pairable&&neighbour?.y===y&&neighbour.x+neighbour.w===x&&
            (dim&&freshLeft.shadow||closer&&freshLeft.close&&
              Math.abs(freshLeft.probe[0]-b.probe[0])<b.probe[2]&&
              Math.abs(freshLeft.probe[1]-b.probe[1])<b.probe[3])){
          const pair={x:neighbour.x,y,w:neighbour.w+w,h};
          const shift=joinOffset(composite,current.values,raw.data,mask,pair,0,0);
          if(shift&&Math.abs(shift[0])<=1&&Math.abs(shift[1])<=1&&
              Math.abs(shift[0]-dx)<=1&&Math.abs(shift[1]-dy)<=1&&
              Math.abs(shift[0]-freshLeft.dx)<=1&&Math.abs(shift[1]-freshLeft.dy)<=1&&
              pair.x+shift[0]>=0&&x+w+shift[0]<=W&&y+shift[1]>=0&&y+h+shift[1]<=D&&
              visible(raw.data,pair.x+shift[0],y+shift[1],pair.w,h)&&
              (!b.probe||keepsWord(base.values,current.values,raw.data,b.probe,...shift))&&
              (!freshLeft.probe||keepsWord(base.values,current.values,raw.data,freshLeft.probe,...shift))&&
              (!dim||shadowInk(base.values,current.values,[pair.x,y,pair.w,h],...shift)&&
                keepsWord(base.values,current.values,raw.data,[pair.x,y,pair.w,h],...shift))&&
              retainsBlurredInk(composite,current.values,raw.data,b,...shift)&&
              retainsBlurredInk(composite,current.values,raw.data,neighbour,...shift)){
            recopy=neighbour;
            joined=shift;pairable=false;
          }
        }
        if(!joined){
          if(!b.done&&ink)conflicts.push(b);
          if(!archived)audit.rejectedJoin++;
          if(!b.done)problems.seam++;
          if(!archived)b.issue='seam';
          continue;
        }
        [dx,dy]=joined;
        // The small focus probe can miss an occluded letter in an
        // adjacent word within this same block. Check the original
        // strokes across its extent, then compare both fresh views.
        if(closer&&b.retry){
          const fit=repeat&&strokeOffset(previous.values,current.values,b,.82);
          if(!fit||!keepsWord(base.values,current.values,raw.data,b.rect,dx,dy)||
             !matchesInk(previous.values,current.values,b,...fit)){
            b.issue='align';audit.rejectedJoin++;continue;
          }
        }
        if(dim&&(!keepsWord(base.values,current.values,raw.data,b.rect,dx,dy)||
              !shadowInk(base.values,current.values,b.rect,dx,dy))||
           closer&&!keepsWord(base.values,current.values,raw.data,b.probe,dx,dy)||
           flagged&&!retainsBlurredInk(composite,current.values,raw.data,b,dx,dy)){
          b.issue='align';audit.rejectedJoin++;continue;
        }
        const left=Math.max(0,x+dx),top=Math.max(0,y+dy);
        if(!visible(raw.data,left,top,Math.min(W,x+w+dx)-left,Math.min(D,y+h+dy)-top)){
          if(!archived)b.issue='context';
          continue;
        }
        if(recopy)copy(recopy,dx,dy);
        freshLeft=pairable&&retainsBlurredInk(composite,current.values,raw.data,b,dx,dy)?
          {block:b,probe:b.probe,dx,dy,shadow:shadowed&&!dim,close:closer&&!dim}:null;
      }
      if(!archived&&b.done&&ink&&(flagged||emerging||detail>b.detail+.014))repairs++;
      b.done=true;b.late=false;b.ink=ink;b.best=score;b.detail=detail;b.probe=null;
      if(!first){copy(b,dx,dy);if(ink)upgraded=true;}
    }
    if(!archived&&previous&&conflicts.length){
      // Try one blocked region at a time. On a continued conflict rotate
      // between regions. Never bypass registration or focus by waiting.
      const seed=conflicts[sequence%conflicts.length];
      const group=!shadowed&&repairGroup(seed,blocks,candidates,previous.values,current.values,raw.data,mask,composite);
      if(group){
        for(const {b,score,detail} of group){
          b.done=true;b.best=score;b.detail=detail;b.issue='steady';b.probe=null;
          copy(b,0,0);
        }
        upgraded=true;repairs++;
      }
    }
    if(promote&&upgraded){
      base=current;
    }
    if(!archived){previous=current;sequence++;}
    if(upgraded)improvements++;
    // Inspect the actual output after writing, including seams. An old
    // green appearance must not override a localized failure in storage.
    if((upgraded||progress<N)&&blocks.every(b=>b.done&&!b.late)){
      audit.outputChecks++;
      const finalFocus=withoutRulings({values:composite,width:W,height:D},out.data);
      for(const [u,v,r] of localStreaks(finalFocus.grid||finalFocus.values,out.data)){
        const b=blocks.find(b=>u>=b.x&&u<b.x+b.w&&v>=b.y&&v<b.y+b.h);
        if(b&&b.ink){
          // This exposure failed the final check. It cannot count as
          // evidence towards its own repair, even on a sharp block.
          b.late=true;b.lastSharp=-1;b.issue='focus';b.soft=[u/W,v/D];
          if(r)b.probe=r;
        }
      }
    }
    if(oldTarget?.done&&!oldTarget.late)audit.targetFixed++;
    count=0;
    let writing=0,saved=0;
    for(const b of blocks){
      if(b.late)writing++;
      if(b.ink){writing++;if(b.done)saved++;}
      for(let j=b.y/pitch;j<(b.y+b.h)/pitch;j++)
        mask.fill(+(b.done&&!b.late),j*NX+b.x/pitch,j*NX+(b.x+b.w)/pitch);
      for(let j=b.y/pitch;j<(b.y+b.h)/pitch;j++)
        uncertain.fill(+!!(b.observed&&(!b.done||b.late)),j*NX+b.x/pitch,j*NX+(b.x+b.w)/pitch);
      if(b.done)count+=b.w*b.h/(pitch*pitch);
    }
    // Show exact area of the same accepted regions as the overlay.
    // The evolving number of detected text regions must not move this
    // backwards. Track unreadable writing separately for the review.
    progress=saved?count:0;
    pendingText=writing-saved;
    chooseTarget();
    if(!progress){mask.fill(0);count=0;}
    if(!archived){
      reason='ok';
      for(const k in problems)if(problems[k]>(problems[reason]||0))reason=k;
    }
    return H;
  }
  return {merge,discontinuity,mask,owner,uncertain,audit,get measured(){return measured;},get registered(){return registered;},
    get improvements(){return improvements;},get frames(){return frames;},get count(){return count;},
    get complete(){return progress===N&&!pendingText;},
    get progress(){return progress;},get reason(){return reason;},
    get targetReason(){return target?.probe&&target.issue==='focus'?'detail':target?.issue||reason;},get targetDensity(){return target?.density;},
    get repairs(){return repairs;},
    get target(){return aim?.slice()||null;},
    get confirming(){return !!(target?.seen&&target.issue==='steady'&&target.run===1);},
    get moving(){return moving;},get pendingText(){return pendingText;},
    get sources(){return new Set(owner).size;},release(){ctx.putImageData(out,0,0);}};
}

// The small map shows stored evidence. A moving exposure gets a live
// yellow warning, never a green tint inferred from an earlier exposure.
// No pose means no projection. Neither view changes the output image.
export function paint(pixels,map,mask,H,edges,tintOnly=false,uncertain=null,warning=false){
  const {width:w,height:h,data}=pixels,m=map.data;
  const inv=H&&inverse(H);
  for(let i=0;i<N;i++){
    const p=i*4;
    m[p]=mask[i]?36:255;m[p+1]=mask[i]?225:uncertain?.[i]?219:125;m[p+2]=mask[i]?141:30;m[p+3]=255;
  }
  if(!inv){if(tintOnly)data.fill(0);return;}
  let warm=0;
  if(tintOnly)for(let i=0;i<data.length;i+=4*43)if(data[i]-data[i+2]>50)warm++;
  const [a,b,c,d,e,f,g,j,k]=inv;
  const [t,r,B,l]=edges.lines;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
    if(tintOnly){
      data[i+3]=0;
      if(warm*43<w*h*.35&&data[i]-data[i+2]>50&&data[i]-data[i+1]>23)continue;
    }
    const den=g*x+j*y+k,u=(a*x+b*y+c)/den,v=(d*x+e*y+f)/den;
    if(!(u>.004&&v>.003&&u<.996&&v<.997))continue;
    if((t&&y<t[0]*x+t[1]+1)||(B&&y>B[0]*x+B[1]-1)||
       (l&&x<l[0]*y+l[1]+1)||(r&&x>r[0]*y+r[1]-1))continue;
    const index=(u*NX|0)+(v*NY|0)*NX,saved=!warning&&mask[index],seen=warning||uncertain?.[index];
    if(tintOnly){
      data[i]=saved?0:255;data[i+1]=saved?224:seen?222:112;data[i+2]=saved?103:0;data[i+3]=saved?90:seen?126:89;
      continue;
    }
    if(!saved){
      data[i]=data[i]*.62+97;data[i+1]=data[i+1]*.62+(seen?83:47);data[i+2]*=.62;
      continue;
    }
    data[i]*=.54;data[i+1]=data[i+1]*.54+111;data[i+2]=data[i+2]*.54+55;
  }
}

// Stroke only the four projected sheet edges. Let the canvas clip off-screen
// segments so a close-up never produces a fake frame around the viewport.
export function outline(ctx,H,complete=false,warning=false){
  if(!H)return;
  const quad=corners(H);
  ctx.save();
  ctx.strokeStyle=warning?'#ffde00':complete?'#00ce79':'#ff8300';
  ctx.lineWidth=3.4;ctx.lineJoin='round';ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(...quad[0]);
  for(let i=1;i<4;i++)ctx.lineTo(...quad[i]);
  ctx.closePath();ctx.stroke();ctx.restore();
}
