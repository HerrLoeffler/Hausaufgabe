import {readPaperElements} from './pdf-elements.mjs';
import {isPagePhoto} from './photo-page.mjs';

// Positions are always in pixels of the immutable rendered page. Neither the
// optional solution nor its annotations are inputs to this module.
const repairedElements=new WeakMap();
export const embeddedForSheet=sheet=>repairedElements.get(sheet);
export const layoutInside=(a,b)=>a.x>=b.x&&a.y>=b.y&&a.x+a.w<=b.x+b.w&&a.y+a.h<=b.y+b.h;
const layoutOverlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*
  Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
export const layoutClash=(a,b)=>layoutOverlap(a,b)>.25*Math.min(a.w*a.h,b.w*b.h);
export const layoutOrder=(a,b)=>a.y-b.y||a.x-b.x||a.h-b.h||a.w-b.w;
// Anchor each row once. A pairwise "almost equal y" comparison can be
// non-transitive and change tab order on every edit.
export function orderPaperFields(fields){
  fields.sort((a,b)=>a.task-b.task||layoutOrder(a,b));
  for(let i=0;i<fields.length;){
    const first=fields[i];
    let j=i+1;
    while(j<fields.length&&fields[j].task===first.task&&
       fields[j].y-first.y<.2*Math.min(first.h,fields[j].h))j++;
    if(j-i>1)fields.splice(i,j-i,...fields.slice(i,j).sort((a,b)=>a.x-b.x||layoutOrder(a,b)));
    i=j;
  }
}
const identityLabel=/^(?:(?:vor[- ]?(?:und )?)?name|nachname|klasse|datum|schule|note|punkte|unterschrift|bewertung|erreichte punkte|date|class)\s*[:._]*$/iu;

function layoutHeadings(items,page){
  const marks=[];
  for(const item of items.filter(i=>i.kind==='text'&&i.x<page.width*.22).sort(layoutOrder)){
    const match=/^\s*(?:(?:aufgabe|teilaufgabe|frage|nr\.?)\s*(\d{1,2})\b|(\d{1,2})\s*[.)](?=\s|$|[A-ZÄÖÜ]))/iu.exec(item.text);
    if(!match)continue;
    const value=Number(match[1]||match[2]);
    // A numbered list of sublabels within one detected task is not a
    // reliable page partition. Prefer actual frames when they cover it.
    if(!value||marks.length&&(value!==marks.at(-1).value+1||item.y-marks.at(-1).y<page.width*.065))continue;
    if(!marks.length||Math.abs(item.x-marks[0].x)<page.width*.06)marks.push({...item,value});
  }
  return marks;
}

function layoutSegments(page,marks,first){
  const {width:w,height:h}=page;
  const frames=page.tasks.map(t=>({...t})).sort(layoutOrder);
  const uncovered=marks.some(m=>!frames.some(f=>layoutInside(m,f)));
  if(frames.length&&!uncovered && !(frames.length===1 && frames[0].h>=h*.98 && marks.length>1)){
    return frames.map((f,i)=>({...f,task:first+i+1}));
  }
  // With missing or mixed frames, partition at numbered headings. Keep
  // every pixel above, between and below them, including shared material.
  const cuts=[0,...marks.slice(1).map(m=>{
    const surrounding=frames.find(f=>layoutInside(m,f)&&f.y>0&&m.y-f.y<w*.055);
    return surrounding ? Math.max(0,Math.floor(surrounding.y-w*.009)) : Math.round(m.y-Math.min(m.h*.65,w*.018));
  }),h];
  return cuts.slice(1).map((end,i)=>({x:0,y:cuts[i],w,h:end-cuts[i],task:first+i+1}));
}
function layoutLines(src,u){
  const {width,height,data}=src;
  const min=Math.round(34*u),maxGap=Math.max(2,Math.round(7*u)),maxDot=Math.ceil(u*3.5);
  const lines=[];
  const printed=i=>data[i]<221&&data[i+1]<221&&data[i+2]<221&&
    Math.max(data[i],data[i+1],data[i+2])-Math.min(data[i],data[i+1],data[i+2])<=52;
  function collect(x,end,y,dotted=false){
    if(end-x<min||end-x>width*.94)return;
    for(let i=lines.length-1;i>=Math.max(0,lines.length-50);i--){
      const l=lines[i];
      if(l.end===y-1 && Math.abs(l.x-x)<2*u && Math.abs(l.w-(end-x))<3*u){l.end=y;return;}
    }
    if(lines.length<4000)lines.push({x,w:end-x,y,end:y,dotted});
  }
  for(let y=1;y<height-1;y++){
    let x=0,base=4*y*width,dots=[];
    const flush=()=>{if(dots.length>=10)collect(dots[0],dots.at(-1)+1,y,true);dots=[];};
    while(x<width){
      if(!printed(base+4*x)){x++;continue;}
      const start=x;
      do{x++;}while(x<width&&printed(base+4*x));
      if(x-start<=maxDot){
        const prev=dots.at(-1),delta=start-prev;
        if(prev!==undefined&&(delta>maxGap||delta<u*1.1||
            dots.length>=2&&Math.abs(delta-(prev-dots.at(-2)))>Math.max(1.05,u*.8)))flush();
        dots.push(start);
      }else{
        flush();
        if(x-start>=min)collect(start,x,y);
      }
    }
    flush();
  }
  const thin=lines.filter(l=>l.end-l.y<=Math.ceil(2.5*u)),joined=[];
  for(const l of thin){
    const prior=joined.at(-1);
    if(l.dotted&&prior?.dotted&&Math.abs(prior.y-l.y)<=u&&l.x>=prior.x+prior.w&&l.x-prior.x-prior.w<12*u){
      prior.w=l.x+l.w-prior.x;prior.end=Math.max(prior.end,l.end);
    }else joined.push(l);
  }
  return joined;
}
function layoutInk(src,box,colourOnly=false){
  const {width,height,data}=src;
  // Sample the interior only. A dark printed rule must not reject itself.
  const pad=Math.max(1,Math.round(width/620));
  const top=Math.max(0,box.y+pad),bottom=Math.min(height,box.y+box.h-pad);
  const left=Math.max(0,box.x+pad),right=Math.min(width,box.x+box.w-pad);
  let dark=0,total=0;
  const step=Math.max(1,Math.floor(Math.sqrt(box.w*box.h/20000)));
  for(let y=top;y<bottom;y+=step)for(let x=left;x<right;x+=step){
    const i=4*(y*width+x);
    const r=data[i],g=data[i+1],b=data[i+2];
    if(colourOnly ? Math.max(r,g,b)-Math.min(r,g,b)>68&&Math.min(r,g,b)<160 : Math.min(r,g,b)<172)dark++;
    total++;
  }
  return dark/Math.max(1,total);
}
function crossesWall(src,l,u){
  const {width,height,data}=src;
  for(const edge of [l.x,l.x+l.w-1]){
    for(let x=Math.max(0,edge-Math.round(2*u));x<Math.min(width,edge+2*u);x++){
      for(const sign of [-1,1]){
        let hits=0;
        for(let n=3;n<=11;n++){
          const y=Math.round(l.y+sign*u*n);
          if(y>=0&&y<height&&data[4*(y*width+x)+1]<226)hits++;
        }
        if(hits>=8)return true;
      }
    }
  }
  return false;
}

function scanGaps(page,src,frames,lines,items,widgets,first){
  const {width:w,height:h}=page,u=w/620;
  if(frames.length===1&&frames[0].y===0&&frames[0].h===h)return frames;
  const out=[];
  let start=0;
  for(const frame of [...frames,{y:h}]){
    if(frame.y<start)return frames;
    const gap={x:0,y:start,w,h:frame.y-start};
    if(gap.h>75*u){
      // Short bands at the top commonly contain only the name, date and
      // the grade box. Do not promote their aligned rules to a task.
      const usable={...gap,y:Math.max(start,h*.13)};
      usable.h=Math.min(frame.y,h*.955)-usable.y;
      const material=items.some(i=>i.kind==='image'&&layoutInside(i,usable)&&i.w*i.h>w*w*.003)||
        widgets.some(f=>layoutInside(f,usable))||
        lines.some(l=>l.w>70*u&&l.y>usable.y&&l.y>start+29*u&&l.y<usable.y+usable.h-5*u&&
          !(start===0&&l.y<h*.185&&lines.some(b=>b!==l&&b.w>60*u&&Math.abs(b.y-l.y)<3*u&&
             (b.x>l.x+l.w+4*u||l.x>b.x+b.w+4*u)))&&
          !crossesWall(src,l,u)&&layoutInk(src,{x:l.x,y:l.y-Math.round(18*u),w:l.w,h:Math.round(17*u)})<.008);
      if(material)out.push(gap);
    }
    if(frame.y<h)out.push(frame);
    start=frame.y+frame.h;
  }
  return out.map((t,i)=>({...t,task:first+i+1}));
}
function splitScanBlocks(src,fields,first){
  // Split only across a large blank band followed by new printed material.
  // Consecutive writing lines or an isolated picture stay on the same task.
  const {width:w,height:h,data}=src,cuts=[0];
  const sorted=[...fields].sort(layoutOrder);
  let previous=0;
  for(const field of sorted){
    if(previous&&field.y-previous>w*.13&&cuts.length<100){
      const start=previous+Math.ceil(w*.01);
      for(let y=start;y<field.y-w*.016;y+=2){
        let hits=0;
        for(let x=Math.round(w*.035);x<w*.965;x+=2)if(data[(y*w+x)*4+1]<167)hits++;
        if(hits<w*.008)continue;
        if(y-start>w*.065)cuts.push(Math.round(y-w*.026));
        break;
      }
    }
    previous=Math.max(previous,field.y+field.h);
  }
  if(cuts.length===1)return null;
  const tasks=cuts.map((y,i)=>({x:0,y,w,h:(cuts[i+1]??h)-y,task:first+i+1}));
  const ids=fields.map(f=>tasks.find(t=>layoutInside(f,t))?.task);
  if(ids.some(id=>!id))return null;
  fields.forEach((f,i)=>{f.task=ids[i];});
  return tasks;
}

export function repairPage(page,src,{items=[],widgets=[]}={},first=0){
  const {width,height}=page,u=width/620;
  if(width!==src.width||height!==src.height||src.data.length!==4*width*height)throw Error('Das Seitenbild passt nicht zum Original.');
  const headings=layoutHeadings(items,page);
  const lines=layoutLines(src,u);
  let tasks=layoutSegments(page,headings,first);
  if(!headings.length&&page.tasks.length)tasks=scanGaps(page,src,tasks,lines,items,widgets,first);
  const unframed=!headings.length&&tasks.length===1&&tasks[0].h===height;
  const fields=[];
  const labels=items.filter(i=>i.kind==='text'&&identityLabel.test(i.text.trim()));
  const firstHeading=headings[0]?.y;
  const identity=box=>labels.some(i=>i.x+i.w<=box.x+8*u&&box.x-i.x-i.w<98*u&&
    i.y+i.h>=box.y-3*u&&i.y<=box.y+box.h+3*u);
  const put=f=>{
    if(![f.x,f.y,f.w,f.h].every(Number.isInteger)||f.w<1||f.h<1||identity(f))return;
    const task=tasks.find(t=>layoutInside(f,t));
    if(!task||fields.some(r=>layoutClash(r,f)))return;
    fields.push({...f,task:task.task});
  };
  for(const {x,y,w,h,kind} of widgets)put({x,y,w,h,kind,role:'box'});
  for(const f of page.fields){
    if(unframed&&f.role==='line'&&f.y+f.h<height*.13)continue;
    if(f.role!=='cell'&&f.role!=='grid'&&layoutInk(src,f,true)>.25)continue;
    put(f);
  }
  for(const line of lines){
    const {x,y,w}=line;
    if(y<(firstHeading??height*(tasks[0].y===0 ? .13 : .075))||y>height*.962||crossesWall(src,line,u))continue;
    if(headings.some(m=>Math.abs(m.y+m.h-y)<5*u && x<=m.x+2*u && x+w>=m.x+m.w))continue;
    const task=tasks.find(t=>x>=t.x+3*u && x+w<=t.x+t.w-3*u && y>t.y+21*u && y<t.y+t.h-4*u);
    if(!task)continue;
    const f={x,y:y-Math.round(18*u),w,h:Math.round(19*u),role:'line',kind:'input'};
    if(fields.some(r=>layoutClash(r,f))||items.some(i=>i.kind==='image'&&layoutClash(i,f)))continue;
    if(layoutInk(src,{...f,h:Math.round(17*u)})>.008)continue;
    // The top edges of glyphs can form a dotted run. A printed rule has
    // white space immediately below it. A word continues in the next rows.
    if(line.dotted && layoutInk(src,{x,y:line.end+1,w,h:Math.round(7*u)})>.012)continue;
    put(f);
  }
  if(unframed&&fields.length>1)tasks=splitScanBlocks(src,fields,first)??tasks;
  orderPaperFields(fields);
  const byTask=new Map();
  for(const f of fields){
    const n=(byTask.get(f.task)||0)+1;
    byTask.set(f.task,n);
    f.id='p'+page.page+'-t'+f.task+'-f'+n;
    f.label='Aufgabe '+f.task+' · '+(f.role==='cell'?'Tabelle '+f.table+' · Zeile '+f.row+' · Spalte '+f.column:'Feld '+n);
  }
  return {...page,tasks,fields};
}

export async function repairSheet(file,sheet,signal,read=readPaperElements){
  if(typeof document==='undefined'||!sheet.pages.every(p=>p.image?.startsWith('data:image/png;base64,')))return sheet;
  signal?.throwIfAborted();
  const elements=isPagePhoto(file)?{pages:[]}:await read(file,sheet,signal).catch(()=>null);
  if(elements?.enteredText)throw Error('Bitte verwende das leere Aufgabenblatt. Dieses PDF enthält bereits ausgefüllte Textfelder.');
  const pages=[];
  let previous=0;
  for(const p of sheet.pages){
    signal?.throwIfAborted();
    const image=new Image(),canvas=document.createElement('canvas');
    try{
      image.src=p.image;await image.decode();
      signal?.throwIfAborted();
      if(image.naturalWidth!==p.width||image.naturalHeight!==p.height)throw Error('Das Seitenbild passt nicht zum Original.');
      canvas.width=p.width;canvas.height=p.height;
      const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});ctx.drawImage(image,0,0);
      const source=elements?.pages.find(e=>e.page===p.page);
      const page=repairPage(p,ctx.getImageData(0,0,p.width,p.height),source,previous);
      if(source?.printSize)page.printSize=[...source.printSize];
      pages.push(page);previous+=page.tasks.length;
    }finally{canvas.width=canvas.height=0;image.removeAttribute('src');}
  }
  const layout={...sheet,pages};
  if(elements)repairedElements.set(layout,elements);
  return layout;
}
