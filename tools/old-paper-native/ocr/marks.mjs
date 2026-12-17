// Expects Tesseract TSV, optionally with a page record, and a matching full-page luminance buffer.
// The vertical and horizontal axes both start at the upper left.
function slashEvidence(gray,stride,x,y,w,h){
  if(!gray || h<8 || w<0.7*h || x<0 || y<0 || x+w>stride || (y+h)*stride>gray.length) return false;
  const samples=[];
  for(let j=Math.floor(h*.12);j<h*.82;j++){
    let i=0;
    while(i<w && gray[(y+j)*stride+x+i]>=150)i++;
    const start=i;
    while(i<w && gray[(y+j)*stride+x+i]<150)i++;
    if(i>start && i-start<.28*h) samples.push([j,(start+i-1)/2]);
  }
  if(samples.length < .55*h) return false;
  const n=samples.length, mx=samples.reduce((s,[x])=>s+x,0)/n,my=samples.reduce((s,[,y])=>s+y,0)/n;
  const slope=samples.reduce((s,[x,y])=>s+(x-mx)*(y-my),0)/samples.reduce((s,[x])=>s+(x-mx)**2,0);
  return slope<-.14 && slope>-.67 && samples.every(([x,y])=>Math.abs(y-my-slope*(x-mx))<Math.max(1.5,h*.055));
}
export function readPage(page,tsv,gray,width,height){
  const lines=[];
  let line;
  for(const row of tsv.split(/\r?\n/)){
    const c=row.split('\t'),[level,,,,,,x,y,w,h,conf]=c.slice(0,11).map(Number);
    if(level===1){width=w;height=h;continue}
    if(level===4){
      if(!Number.isSafeInteger(width)||width<=0||!Number.isSafeInteger(height)||height<=0||gray&&gray.length!==width*height)throw Error('Ungültige Seitenmaße');
      line={x:x/width,y:y/height,w:w/width,h:h/height,text:'',confidence:1};lines.push(line);
    }
    if(level!==5||!line)continue;
    const token=c.slice(11).join(' ').trim();
    if(!token)continue;
    line.confidence=Math.min(line.confidence,conf/100);
    line.text+=(line.text?' ':'')+token;
    if(/^[_–—-]*[1Iil/|]?\d{1,3}(?:[.,]5)?$/.test(token)&&slashEvidence(gray,width,x,y,w,h)){
      const raw=token.replace(/^[_–—-]*/,'');
      const value=raw.replace(/^[1Iil/|](?=\d)/,'');
      if(!line.text.slice(0,-token.length).trim())line.slashValue=Number(value.replace(',','.'));
    }
  }
  return {page,lines:lines.filter(l=>l.text).sort((a,b)=>a.y-b.y||a.x-b.x)};
}
const taskStart=/^(?:Aufgabe\s+(\d+)\b(?!\s*(?:[:–-]\s*je\b|[–-]\s*\d))|(\d+)[.)](?:\s|$))/i;
const amount='(\\d{1,3}(?:[.,]5)?)';
const rxEach=new RegExp('\\bje\\s*'+amount+'\\s*P(?:unkt[e]?)?\\b','i');
const asNumber=s=>Number(s.replace(',','.'));
function pointsAt(line){
  const match=line.text.match(/(?:^|\s)[_–—-]*\s*[/]\s*(\d{1,3}(?:[.,]5)?)\s*(?:P(?:unkte?)?\.?)?\s*$/i);
  if(match)return asNumber(match[1]);
  if(line.slashValue!=null)return line.slashValue;
  const end=line.text.match(/(?:^|\s|\[|\()(\d{1,3}(?:[.,]5)?)\s*(?:P(?:unkte?)?\.?)\s*[\])]?\s*$/i);
  if(end&&!rxEach.test(line.text)) return asNumber(end[1]);
  return null;
}
export function analyze(pages){
  const tasks=[],declared=[];
  let task;
  for(const {page,lines} of pages){
    for(const l of lines){
      const m=l.text.match(taskStart);
      if(m&&l.x<.42){
        task={id:m[1]||m[2],page,heading:l.text,y:l.y,h:l.h,parts:[],evidence:[],points:null};
        tasks.push(task);
      }
      const pts=pointsAt(l);
      if(!task){
        if(pts>0)declared.push(pts);
        const t=l.text.match(/\b(\d{1,3}(?:[.,]5)?)\s*Punkte\b/i);
        if(t)declared.push(asNumber(t[1]));
        continue;
      }
      const part=l.text.match(/^([a-z])\)/i)?.[1];
      if(part)task.parts.push({key:part,page,y:l.y,h:l.h});
      if(!(pts>0))continue;
      const sameRow=p=>p.page===page && Math.abs(p.y-l.y)<Math.max(p.h,l.h)*.75;
      const sub=task.parts.find(sameRow);
      if(!sameRow(task)&&!sub)continue;
      task.evidence.push({value:pts,part:sub?.key??null,page,x:l.x,y:l.y,text:l.text,method:l.slashValue!=null?'slash-geometry':'explicit'});
    }
  }
  for(const t of tasks){
    const each=t.heading.match(rxEach);
    const pieces=t.evidence.filter(e=>e.part);
    const candidates=t.evidence.filter(e=>!e.part).map(e=>e.value);
    const unique=t.parts.every(({key},i)=>key===String.fromCharCode(i+97));
    if(t.parts.length&&unique){
      if(each)candidates.push(asNumber(each[1])*t.parts.length);
      if(t.parts.every(p=>pieces.filter(e=>e.part===p.key).length===1))candidates.push(pieces.reduce((n,e)=>n+e.value,0));
    }
    t.points=new Set(candidates).size===1?candidates[0]:null;
    t.conflict=new Set(candidates).size>1||tasks.filter(other=>other.id===t.id).length>1;
    if(t.conflict)t.points=null;
  }
  const totalPoints=tasks.length&&tasks.every(t=>t.points!=null)?tasks.reduce((n,t)=>n+t.points,0):null;
  return {pages,tasks,totalPoints,declared:[...new Set(declared)]};
}
export function reconcile(paper,solution=null){
  const ids=new Set([...paper.tasks,...(solution?.tasks??[])].map(t=>t.id));
  const tasks=[...ids].map(id=>{
    const a=paper.tasks.find(t=>t.id===id),b=solution?.tasks.find(t=>t.id===id);
    const conflict=Boolean(a?.conflict||b?.conflict||a?.points!=null&&b?.points!=null&&a.points!==b.points);
    const status=conflict?'conflict':a?.points!=null&&a.points===b?.points?'matched':'review';
    return {id,page:a?.page??null,points:conflict||!a?null:(a.points??b?.points??null),status};
  });
  const totalPoints=tasks.length&&tasks.every(t=>t.points!=null)?tasks.reduce((n,t)=>n+t.points,0):null;
  const declared=[...new Set([...paper.declared,...(solution?.declared??[])])];
  return {paper,solution,tasks,totalPoints,declared,totalMatches:totalPoints!=null&&declared.length===1&&declared[0]===totalPoints,needsReview:true};
}
