// Form hints derived from visible marks on a scanned page. These are transient
// editor inputs. A rectangle alone is never evidence for a correct answer.
export function nativeInkWords(tsv,page){
  const words=[];
  for(const row of tsv.slice(0,1000000).split(/\r?\n/u)){
    const parts=row.split('\t');
    if(parts[0]!=='5')continue;
    const [x,y,w,h,confidence]=parts.slice(6,11).map(Number);
    const text=parts.slice(11).join(' ').trim();
    if(!text||![x,y,w,h].every(Number.isInteger)||!Number.isFinite(confidence)||confidence<0||x<0||y<0||
       w<=0||h<=0||x+w>page.width||y+h>page.height)continue;
    words.push({kind:'text',x,y,w,h,text,confidence});
  }
  return words;
}

const centreY=b=>b.y+b.h/2;
const centreX=b=>b.x+b.w/2;
function cellInk(mask,W,x1,y1,x2,y2){
  let x=x2,y=y2,r=x1,b=y1,n=0;
  for(let j=y1;j<y2;j++)for(let i=x1,p=j*W+x1;i<x2;i++,p++){
    if(!mask[p])continue;
    n++;x=Math.min(x,i);y=Math.min(y,j);r=Math.max(r,i);b=Math.max(b,j);
  }
  return n?{x,y,w:r-x+1,h:b-y+1,n}:null;
}
function scanStrokes(mask,W,H){
  // Combine consecutive rows of a straight stroke. Very dense artwork or
  // noise should leave the teacher with the untouched transcript.
  const strokes=[],minimum=Math.max(9,Math.ceil(W*.0085)),slack=Math.max(1,Math.round(W*.0017));
  let prev=[];
  for(let y=0;y<H;y++){
    const row=[];
    for(let i=0;i<W;i++){
      if(!mask[y*W+i])continue;
      const x=i;
      while(i<W&&mask[y*W+i])i++;
      if(i-x<minimum)continue;
      const line=prev.find(l=>Math.abs(l.x-x)<=slack&&Math.abs(l.x+l.w-i)<=slack);
      if(line){line.h++;row.push(line);}
      else{
        const s={x,y,w:i-x,h:1};
        strokes.push(s);row.push(s);
        if(strokes.length>8500)return [];
      }
    }
    prev=row;
  }
  return strokes.filter(l=>l.h<=Math.max(3,.005*W));
}
function markedSides(mask,W,a,b){
  const slack=Math.max(1,Math.round(W*.0017));
  const vertical=x=>{
    let count=0;
    for(let j=a.y;j<b.y;j++){
      const end=j*W+Math.min(x+slack,W-1);
      for(let p=j*W+Math.max(0,x-slack);p<=end;p++)if(mask[p]){count++;break;}
    }
    return count>=(b.y-a.y)*.86;
  };
  return vertical(a.x)&&vertical(a.x+a.w-1);
}
function openBoxes(strokes,mask,W,words){
  const eps=Math.max(2,Math.round(.002*W)),short=strokes.filter(l=>l.w<=.026*W);
  const added=[],remove=new Set();
  for(let i=0;i<short.length;i++){
    const a=short[i];
    for(let j=i+1;j<short.length;j++){
      const b=short[j],h=b.y+b.h-a.y;
      if(h>1.25*a.w)break;
      if(h<.78*a.w||Math.abs(b.x-a.x)>eps||Math.abs(b.w-a.w)>eps)continue;
      const right=a.x+a.w,cy=a.y+h/2;
      if(!markedSides(mask,W,a,b))continue;
      const inner=cellInk(mask,W,a.x+Math.ceil(a.w*.2),a.y+Math.ceil(h*.2),right-Math.ceil(a.w*.2),a.y+h-Math.ceil(h*.2));
      if(inner)continue; // A tick, a cross or other text is never a blank square.
      if(added.length>=160)return words;
      const inside=[],after=[];
      for(const token of words){
        if(Math.abs(centreY(token)-cy)>.55*h)continue;
        if(token.x>=right-.12*h&&token.x<right+2.25*h&&token.h>h*.55)after.push(token);
        if(token.x>=a.x-eps*2&&token.x+token.w<=right+eps*2)inside.push(token);
      }
      if(!after.length||words.some(t=>t.x<right&&t.x+t.w>a.x&&Math.abs(centreY(t)-cy)<h*.6&&!inside.includes(t)))continue;
      if(inside.some(t=>t.text.length>4||/\d/u.test(t.text)))continue;
      // Preserve meaningful letters and joined tokens. Only replace common
      // readings of a hollow box confirmed by four straight sides.
      if(inside.some(t=>!/^[\[\]IilUODoE|□☐]+$/u.test(t.text)))continue;
      inside.forEach(t=>remove.add(t));
      const near=after.sort((l,r)=>l.x-r.x)[0];
      added.push({kind:'text',x:a.x,y:near.y,w:a.w,h:near.h,text:'☐',confidence:45});
      break;
    }
  }
  return words.filter(t=>!remove.has(t)).concat(added);
}
function scanBlanks(strokes,mask,W,H,words){
  // Only restore short lines interrupting a line of print. Full writing
  // guides, underlined words and cell borders have a different geometry.
  const added=[],padding=Math.max(2,Math.round(.002*W));
  for(const s of strokes){
    if(s.w<.031*W||s.w>.40*W||s.y<.024*W||s.y+s.h+padding>=H)continue;
    const x1=s.x+padding,x2=s.x+s.w-padding;
    if(cellInk(mask,W,x1,Math.max(0,s.y-Math.round(.012*W)),x2,s.y-padding)||
       cellInk(mask,W,x1,s.y+s.h+1,x2,s.y+s.h+padding+1))continue;
    let near,dist=Infinity,overlap=false;
    for(const t of words){
      const offset=s.y-centreY(t);
      if(t.h<.006*W||t.h>.033*W||offset<.12*t.h||offset>1.29*t.h)continue;
      const gap=Math.max(s.x-t.x-t.w,t.x-s.x-s.w);
      if(gap<-padding){overlap=true;break;}
      if(gap<dist&&gap<.28*W){dist=gap;near=t;}
    }
    if(!near||overlap)continue;
    if(added.length>=160)return words;
    added.push({kind:'text',x:s.x,y:near.y,w:s.w,h:near.h,text:'___',confidence:45});
  }
  return words.concat(added);
}

// Recover tiny, isolated table entries which the sparse text pass skipped.
// Require closed borders, one visible cell and two consistent OCR readings.
// Never derive a missing value from the solution or from neighbouring cells.
function readGridDigits(strokes,mask,W,words,readCell){
  if(!readCell)return words;
  const wide=strokes.filter(l=>l.w>.29*W);
  if(wide.length>95)return words;
  const eps=Math.max(2,Math.round(W*.002)),out=words.slice();
  let attempts=0;
  for(let i=0;i<wide.length;i++){
    const a=wide[i],b=wide.slice(i+1).find(r=>r.y>a.y+eps&&Math.abs(r.x-a.x)<=eps&&Math.abs(r.w-a.w)<=eps);
    if(!b||b.y-a.y<.024*W||b.y-a.y>.11*W||!markedSides(mask,W,a,b))continue;
    const cols=[];
    for(let x=a.x;x<a.x+a.w;x++){
      let total=0;
      for(let y=a.y;y<=b.y;y++)total+=mask[y*W+x];
      if(total<(b.y-a.y)*.86)continue;
      if(cols.length&&x-cols.at(-1)<eps*2)cols[cols.length-1]=x;
      else cols.push(x);
    }
    if(cols.length<3||cols.length>7||Math.abs(cols[0]-a.x)>eps*2||
       Math.abs(cols.at(-1)-a.x-a.w)>eps*2||cols.some((x,j)=>j&&x-cols[j-1]<.04*W))continue;
    // We only look for missing *public givens* in a row with an actual
    // answer line. In particular do not interpret a six-grade footer as a task.
    if(!words.some(t=>t.text==='___'&&centreY(t)>a.y&&centreY(t)<b.y&&t.x>a.x&&t.x<a.x+a.w))continue;
    for(let col=0;col<cols.length-1;col++){
      const left=cols[col],right=cols[col+1];
      if(out.some(t=>centreX(t)>left&&centreX(t)<right&&centreY(t)>a.y&&centreY(t)<b.y))continue;
      const area=cellInk(mask,W,left+eps*2,a.y+eps*2,right-eps*2,b.y-eps*2);
      if(!area||area.h<W*.007||area.h>.032*W||area.w>W*.072||area.n<area.h*1.6)continue;
      if(++attempts>14)return out;
      const res=readCell(area);
      if(!res||!/^\d{1,5}(?:[.,]\d{1,3})?$/u.test(res))continue;
      const {x,y,w,h}=area;
      out.push({kind:'text',x,y,w,h,text:res,confidence:45});
    }
  }
  return out;
}
function scanMiddleDots(words,mask,W){
  // Sparse OCR sometimes reads a single mid-height ink dot as a colon
  // or misses it. A genuine colon has two separated components. Preserve
  // division signs and punctuation unless the ink supports just one dot.
  const sorted=words.slice().sort((a,b)=>a.x-b.x),restore=[],replace=new Set();
  let examined=0;
  for(let i=0;i<sorted.length-1;i++){
    const prev=sorted[i];
    if(!/[\d€%]$/u.test(prev.text)||prev.h<.006*W||prev.h>.035*W)continue;
    const start=prev.x+prev.w;
    for(let j=i+1;j<sorted.length;j++){
      const next=sorted[j],gap=next.x-start;
      if(gap>1.8*prev.h)break;
      if(gap<.46*prev.h||!/^[-+]?\d/u.test(next.text)||Math.abs(centreY(next)-centreY(prev))>.28*prev.h)continue;
      examined+=j-i;
      if(examined>40000)return words;
      const inside=sorted.slice(i+1,j).filter(t=>centreX(t)>start&&centreX(t)<next.x&&Math.abs(centreY(t)-centreY(prev))<prev.h*.55);
      if(inside.length>1||inside.length===1&&!/^[.:·]$/u.test(inside[0].text))break;
      const top=Math.max(prev.y,next.y),bottom=Math.min(prev.y+prev.h,next.y+next.h);
      const ink=cellInk(mask,W,start+1,top,next.x-1,bottom);
      if(!ink||ink.h>prev.h*.24||ink.w>prev.h*.28||ink.w<2||ink.h<2||ink.n<.58*ink.w*ink.h||
         Math.abs(centreX(ink)-(start+gap/2))>gap*.2||Math.abs(centreY(ink)-(top+bottom)/2)>prev.h*.19)break;
      inside.forEach(t=>replace.add(t));
      restore.push({kind:'text',x:ink.x,w:ink.w,y:prev.y,h:prev.h,text:'·',confidence:45});
      break;
    }
  }
  return words.filter(t=>!replace.has(t)).concat(restore);
}
export function recoverScanWords(page,data,tsv,readCell,privateOnly=false){
  const {width:W,height:H}=page,words=nativeInkWords(tsv,page);
  if(!Number.isInteger(W)||!Number.isInteger(H)||W<220||H<100||W*H>6000000||
    data.length!==W*H*4||words.length>2200||!words.length)return words;
  const mask=new Uint8Array(W*H);
  for(let i=0,j=0;i<mask.length;i++,j+=4)
    if(data[j+3]>150&&data[j]+2*data[j+1]+data[j+2]<690)mask[i]=1;
  const corrected=scanMiddleDots(words,mask,W);
  if(privateOnly)return corrected;
  const strokes=scanStrokes(mask,W,H);
  if(!strokes.length||strokes.length*words.length>4000000)return corrected;
  const clean=corrected.filter(t=>!(t.h>W*.054&&t.w>W*.054&&/^[=.:−+-]$/u.test(t.text)));
  return readGridDigits(strokes,mask,W,scanBlanks(strokes,mask,W,H,openBoxes(strokes,mask,W,clean)),readCell);
}
