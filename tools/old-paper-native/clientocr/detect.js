function findPointMarks(source,t) {
 const W=source.canvas.width, H=source.canvas.height;
 const x=Math.ceil(t.x+0.78*t.w),y=Math.ceil(t.y+.01*W), w=Math.floor(t.x+t.w-x-.009*W),h=Math.floor(t.y+t.h-y-.009*W);
 if (w<12||h<8||x<0||y<0||x+w>W||y+h>H)return [];
 const d=source.getImageData(x,y,w,h).data;
 const m=new Uint8Array(w*h);
 for(let i=0;i<m.length;i++) if (d[i*4]+2*d[i*4+1]+d[i*4+2]<4*146)m[i]=1;
 const r=[],q=new Int32Array(w*h);
 for(let i=0;i<m.length;i++){
  if (!m[i])continue;
  m[i]=0; q[0]=i;
  let left=w,right=0,top=h,bottom=0,n=1;
  for(let j=0;j<n;j++){
   let p=q[j],a=p%w,b=(p/w)|0;
   left=Math.min(left,a);right=Math.max(right,a);top=Math.min(top,b);bottom=Math.max(bottom,b);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++) {
    if ((!dx&&!dy)||a+dx<0||a+dx>=w)continue;
    const k=p+dy*w+dx;
    if(m[k]){q[n++]=k;m[k]=0;}
   }
  }
  if(n>=5)r.push({x:left+x,y:top+y,w:right-left+1,h:bottom-top+1,n});
  if(r.length>2500)return [];
 }
 const marks=[];
 for (const line of r.filter(b=>b.w>=W*.012&&b.w<=W*.098&&b.h*5<b.w)) {
  const slash=r.find(b=>b.x>=line.x+line.w&&b.x<line.x+line.w+W*.015&&b.h>W*.006&&b.h<W*.04&&b.w<.71*b.h&&Math.abs(line.y-(b.y+b.h))<b.h*.48);
  if(!slash)continue;
  const chars=r.filter(b=>b.x>=slash.x+slash.w&&b.x<slash.x+5*slash.h&&b.y>=slash.y-.3*slash.h&&b.y+b.h<=slash.y+1.4*slash.h).sort((a,b)=>a.x-b.x);
  if(!chars.length || chars[0].x>slash.x+slash.w+slash.h || chars.length>5||chars[0].h<slash.h*.55)continue;
  const xx=chars[0].x,yy=Math.min(...chars.map(b=>b.y));
  marks.push({x:xx,y:yy,w:Math.max(...chars.map(b=>b.x+b.w))-xx,h:Math.max(...chars.map(b=>b.y+b.h))-yy});
 }
 return marks;
}
