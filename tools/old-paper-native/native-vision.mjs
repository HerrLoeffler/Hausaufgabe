import {guessNativeArt} from './native-art.mjs';

// A local, deliberately narrow visual hint for *side views* of a bicycle.
// Look for two circles with diagonal frame members connecting the hubs.
// Detection only selects an independent drawing. Never emit a crop, hash of
// an image, confidence percentage, target answer or description of pupils.
export function twoWheels(gray,w,h){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<48||h<32||w>448||h>420||gray.length!==w*h)return false;
  const edge=new Uint8Array(w*h),coords=[];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const k=x+y*w;
    const dx=gray[k+1]-gray[k-1],dy=gray[k+w]-gray[k-w],length=Math.hypot(dx,dy);
    if(length<60)continue;
    edge[k]=1;
    coords.push([x,y,dx/length,dy/length]);
  }
  if(coords.length<110||coords.length>w*h*.32)return false;
  const reach=(x,y,n=1)=>{
    x=Math.round(x);y=Math.round(y);
    for(let i=Math.max(0,y-n);i<=Math.min(h-1,y+n);i++)
      for(let j=Math.max(0,x-n);j<=Math.min(w-1,x+n);j++)if(edge[i*w+j])return true;
    return false;
  };
  const max=Math.min(68,Math.floor(w/4.3),Math.floor(h/2.5));
  const votes=new Uint16Array(w*h);
  const testCircle=(x,y,r)=>{
    let hit=0;
    for(let j=0;j<40;j++){
      const a=j*Math.PI/20;
      if(reach(x+r*Math.cos(a),y+r*Math.sin(a)))hit++;
    }
    return hit;
  };
  for(let r=9;r<=max;r++){
    votes.fill(0);
    for(const [x,y,dx,dy] of coords){
      const vx=Math.round(dx*r),vy=Math.round(dy*r);
      if(x+vx>r-2&&x+vx<w-r+2&&y+vy>r-2&&y+vy<h-r+2)votes[x+vx+(y+vy)*w]++;
      if(x-vx>r-2&&x-vx<w-r+2&&y-vy>r-2&&y-vy<h-r+2)votes[x-vx+(y-vy)*w]++;
    }
    const candidates=[];
    for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){
      const k=x+y*w;
      if(votes[k]<2)continue;
      let rank=0;
      for(let row=k-w;row<=k+w;row+=w)rank+=votes[row-1]+votes[row]+votes[row+1];
      if(rank<Math.max(14,r*.85))continue;
      candidates.push({x,y,rank});
    }
    const circles=[];
    for(const p of candidates.sort((a,b)=>b.rank-a.rank).slice(0,55)){
      if(circles.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<r*.7))continue;
      if(testCircle(p.x,p.y,r)>=32)circles.push(p);
    }
    for(const a of circles)for(const b of circles){
      const d=(b.x-a.x)/r;
      if(d<2.35||d>4.9||Math.abs(b.y-a.y)>.28*r||a.y<1.32*r)continue;
      if(!reach(a.x,a.y,Math.round(r*.19))||!reach(b.x,b.y,Math.round(r*.19)))continue;
      // Plain rings, two zeroes, car wheels, rulers and a word between them
      // should not decide the picture. Require an elevated and joined frame.
      let upper=0,mid=0;
      for(let j=2;j<=8;j++){
        const x=a.x+(b.x-a.x)*j/10;
        let above=false,link=false;
        for(let y=Math.max(1,Math.floor(a.y-r*2.7));y<=a.y+r*.12;y++){
          if(!edge[Math.floor(y)*w+Math.round(x)])continue;
          if(y<a.y-1.10*r)above=true;
          if(j>=3&&j<=7&&y>=a.y-r*1.1)link=true;
        }
        if(above)upper++;if(link)mid++;
      }
      if(upper>=3&&mid>=3)return true;
    }
  }
  return false;
}

export async function suggestNativeDrawings(sheet,tasks,signal){
  const decoded=new Map();
  try{
    for(const [i,t] of tasks.entries()){
      signal.throwIfAborted();
      t.motif=guessNativeArt(t.text);
      t.colour=['teal','blue','plum','red'][i%4];
      if(t.motif||!t.top||t.type==='visual')continue;
      const p=sheet.pages.find(p=>p.page===t.page);
      if(!p)continue;
      const next=tasks[i+1];
      const bottom=next?.page===t.page?next.top:.95;
      if(bottom-t.top<.055||bottom<=t.top)continue;
      try{
        let img=decoded.get(p.page);
        if(!img){
          img=new Image();img.src=p.image;await img.decode();decoded.set(p.page,img);
          if(img.naturalWidth!==p.width||img.naturalHeight!==p.height)continue;
        }
        signal.throwIfAborted();
        const canvas=document.createElement('canvas'),y=Math.round(t.top*p.height);
        const area=Math.round((bottom-t.top)*p.height);
        const scale=Math.min(440/p.width,400/area);
        const w=canvas.width=Math.round(p.width*scale),h=canvas.height=Math.round(area*scale);
        const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
        ctx.drawImage(img,0,y,p.width,area,0,0,w,h);
        const bytes=ctx.getImageData(0,0,w,h).data;canvas.width=canvas.height=0;
        const gray=new Uint8Array(w*h);
        for(let k=0;k<gray.length;k++)gray[k]=(bytes[k*4]+2*bytes[k*4+1]+bytes[k*4+2])/4;
        if(twoWheels(gray,w,h)){
          t.motif='bike';t.visualGuess=true;t.neutral=true;t.caution='Bildvorschlag prüfen';
        }
      }catch{signal.throwIfAborted();}
    }
  }finally{for(const img of decoded.values())img.removeAttribute('src');}
}
