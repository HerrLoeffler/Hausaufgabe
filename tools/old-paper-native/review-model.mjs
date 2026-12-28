import {layoutClash,layoutInside,layoutOrder} from './layout-repair.mjs';

export const validPaperPoints=value=>Number.isFinite(value)&&value>=.5&&value<=100&&Number.isInteger(2*value);
export function layoutPoint(page,rect,x,y){
  const pos=(n,d,size)=>Math.min(size,Math.max(0,Math.round(n*size/d)));
  return {x:pos(x-rect.left,rect.width,page.width),y:pos(y-rect.top,rect.height,page.height)};
}

// Only small geometry records enter history. The same immutable page strings
// are referenced by every preview and never copied on drag or undo.
export function createReview(sheet,initial=[]){
  const source=sheet.pages,history=[],future=[];
  let serial=0;
  let state={
    pages:source.map(p=>({tasks:p.tasks.map(t=>({...t})),fields:p.fields.map(f=>({...f}))})),
    scores:source.flatMap(p=>p.tasks).map((_,i)=>validPaperPoints(initial[i])?initial[i]:null)
  };
  const clean=structuredClone(state);
  const number=()=>{
    let n=0;
    for(const p of state.pages){
      const ids=new Map();
      for(const row of p.tasks){ids.set(row.task,++n);row.task=n;}
      p.fields.forEach(f=>{f.task=ids.get(f.task);});
      p.fields.sort((a,b)=>a.task-b.task||layoutOrder(a,b));
      const count=new Map();
      for(const field of p.fields){
        const index=(count.get(field.task)||0)+1;
        count.set(field.task,index);
        field.label='Aufgabe '+field.task+' · '+(field.role==='cell'?
          'Tabelle '+field.table+' · Zeile '+field.row+' · Spalte '+field.column:'Feld '+index);
      }
    }
  };
  number();
  function change(operation){
    const previous=state;
    state=structuredClone(previous);
    try{operation();number();}catch(e){state=previous;throw e;}
    if(JSON.stringify(previous)===JSON.stringify(state)){state=previous;return;}
    history.push(previous);if(history.length>50)history.shift();
    future.length=0;
  }
  function page(i){
    const p=state.pages[i];
    if(!p)throw Error('Bitte eine Seite wählen.');
    return p;
  }
  const scoreSum=values=>values.every(validPaperPoints)?values.reduce((a,b)=>a+b,0):null;
  function verify(i,id,{x,y,w,h}){
    const p=page(i);
    const box={x,y,w,h};
    if(!Object.values(box).every(Number.isInteger)||w<source[i].width*.012||h<source[i].width*.008)
      throw Error('Ziehe ein etwas größeres Feld auf.');
    const matches=p.tasks.filter(t=>layoutInside(box,t));
    if(matches.length!==1)throw Error('Das Feld muss innerhalb einer Aufgabe liegen. Bei Bedarf die ganze Seite übernehmen.');
    if(p.fields.some(f=>f.id!==id&&layoutClash(f,box)))throw Error('Hier liegt bereits ein Antwortfeld.');
    return {...box,task:matches[0].task};
  }
  function join(i,start,count,whole){
    const p=page(i),rows=p.tasks.slice(start,start+count);
    if(start<0||rows.length!==count)throw Error('Es gibt keine weitere Aufgabe auf dieser Seite.');
    const x=whole?0:Math.min(...rows.map(t=>t.x)),y=whole?0:Math.min(...rows.map(t=>t.y));
    const w=whole?source[i].width:Math.max(...rows.map(t=>t.x+t.w))-x;
    const h=whole?source[i].height:Math.max(...rows.map(t=>t.y+t.h))-y;
    const task=rows[0].task;
    const sum=scoreSum(state.scores.slice(task-1,task-1+count));
    state.scores.splice(task-1,count,validPaperPoints(sum)?sum:null);
    p.tasks.splice(start,count,{x,y,w,h,task});
    for(const f of p.fields)if(rows.some(t=>t.task===f.task))f.task=task;
  }
  return {
    read(){
      const copy=structuredClone(state.pages);
      return {version:1,sourceSha256:sheet.sourceSha256,pages:copy.map((p,i)=>({
        page:source[i].page,width:source[i].width,height:source[i].height,image:source[i].image,
        ...(source[i].printSize?{printSize:[...source[i].printSize]}:{}),...p
      }))};
    },
    scores:()=>[...state.scores],
    total:()=>scoreSum(state.scores),
    score(task,value){
      if(!Number.isInteger(task)||task<1||task>state.scores.length||value!==null&&!validPaperPoints(value))
        throw Error('Bitte 0,5 bis 100 Punkte in halben Schritten eingeben.');
      change(()=>{state.scores[task-1]=value;});
    },
    add(i,box){
      const pos=verify(i,null,box);
      const large=pos.h>source[i].width*.043;
      let id;
      do{id='custom-'+(++serial);}while(state.pages.some(p=>p.fields.some(f=>f.id===id)));
      change(()=>page(i).fields.push({...pos,id,kind:large?'textarea':'input',role:large?'writing':'line'}));
      return id;
    },
    edit(i,id,box){
      const pos=verify(i,id,box);
      change(()=>{
        const f=page(i).fields.find(f=>f.id===id);
        if(!f)throw Error('Dieses Feld fehlt.');
        if(f.task!==pos.task)throw Error('Lege in der anderen Aufgabe ein neues Feld an.');
        Object.assign(f,pos);
      });
    },
    remove(i,id){
      change(()=>{
        const p=page(i),n=p.fields.findIndex(f=>f.id===id);
        if(n<0)throw Error('Dieses Feld fehlt.');
        p.fields.splice(n,1);
      });
    },
    split(i,at){
      change(()=>{
        const p=page(i);
        const row=p.tasks.find(t=>at>t.y&&at<t.y+t.h);
        if(!Number.isInteger(at)||!row||Math.min(at-row.y,row.y+row.h-at)<source[i].width*.033)
          throw Error('Wähle eine freie Zeile zwischen zwei Aufgaben.');
        if(state.scores.length>=100)throw Error('Pro Entwurf sind höchstens 100 Aufgaben möglich.');
        const part=-1;
        for(const f of p.fields.filter(f=>f.task===row.task)){
          if(f.y<at&&f.y+f.h>at)throw Error('Die Trennung darf kein Feld durchschneiden.');
          if(f.y>=at)f.task=part;
        }
        const {x,y,w,h}=row;
        p.tasks.splice(p.tasks.indexOf(row),1,{x,y,w,h:at-y,task:row.task},{x,y:at,w,h:y+h-at,task:part});
        state.scores.splice(row.task-1,1,null,null);
      });
    },
    merge(i,task){change(()=>join(i,page(i).tasks.findIndex(t=>t.task===task),2,false));},
    whole(i){change(()=>join(i,0,page(i).tasks.length,true));},
    get canUndo(){return history.length>0;},
    get canRedo(){return future.length>0;},
    undo(){if(history.length){future.push(state);state=history.pop();}},
    redo(){if(future.length){history.push(state);state=future.pop();}},
    reset(){change(()=>{state=structuredClone(clean);});}
  };
}
