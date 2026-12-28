// Extract original, unannotated page rectangles. Only the public worksheet
// importer assigns sourceSha256, task extents and field rectangles.
export async function originalCrops(sheet,{flexible=false,wholeTasks=false}={}) {
  const fail=()=>{throw Error('Das Originalblatt und die Antwortfelder passen nicht sicher zusammen.')};
  if(sheet?.version!==1 || !/^[a-f0-9]{64}$/.test(sheet.sourceSha256) || !Array.isArray(sheet.pages) || !sheet.pages.length)fail();
  const result=[];
  for(const p of sheet.pages){
    if(!/^data:image\/png;base64,/.test(p.image)||!Array.isArray(p.tasks)||!Array.isArray(p.fields))fail();
    const page=new Image();page.src=p.image;await page.decode();
    if(page.naturalWidth!==p.width||page.naturalHeight!==p.height)fail();
    const tasks=p.tasks.length||!flexible?p.tasks:[{x:0,y:0,w:p.width,h:p.height,task:'S'+p.page}];
    if(tasks.length+result.length>100)fail();
    for(const task of tasks){
      const f=p.fields.filter(row=>row.task===task.task);
      const u=p.width/1860, pad=Math.round(7*u);
      const left=task.x-pad,top=task.y-pad,right=task.x+task.w+pad,bottom=task.y+task.h+pad;
      const middle=Math.round((left+right)/2);
      const cut=(suffix,x,y,endX,endY,rows,includesHeading=false)=>{
        const id=String(task.task)+suffix;
        const w=endX-x,h=endY-y;
        if((!rows.length&&!flexible)||w<=0||h<=0||x<0||y<0||endX>p.width||endY>p.height||result.some(item=>item.id===id))fail();
        const scale=Math.min(1,1400/Math.max(w,h));
        const width=Math.round(w*scale),height=Math.round(h*scale);
        const fields=rows.map(r=>{
          if(r.x<x||r.y<y||r.x+r.w>endX||r.y+r.h>endY||r.w<=0||r.h<=0)fail();
          const sx=v=>Math.round((v-x)*width/w),sy=v=>Math.round((v-y)*height/h);
          return {x:sx(r.x),y:sy(r.y),w:sx(r.x+r.w)-sx(r.x),h:sy(r.y+r.h)-sy(r.y)};
        });
        const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
        const ctx=canvas.getContext('2d',{alpha:false});
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(page,x,y,w,h,0,0,width,height);
        let imageDataUrl;
        for(const quality of [.95,.9,.84,.77,.7]){
          imageDataUrl=canvas.toDataURL('image/jpeg',quality);
          if(imageDataUrl.length<375000)break;
        }
        canvas.width=canvas.height=0;
        if(!imageDataUrl.startsWith('data:image/jpeg;base64,')||imageDataUrl.length>=375000)fail();
        result.push({id,width,height,imageDataUrl,fields,includesHeading,page:p.page,
          rect:{x,y,w,h},labels:rows.map(r=>r.role==='cell'?'Tabelle '+r.table+', Zeile '+r.row+', Spalte '+r.column:
            r.role==='label'?'Beschriftung':r.role==='grid'?'Rechenweg':r.role==='writing'?'Text':'Antwort')});
      };
      if(wholeTasks||flexible&&!(f.length===18&&new Set(f.map(r=>r.table)).size===3&&f.every(r=>r.role==='cell'))){
        // No guessed subtask boundaries. Every page without frames is retained.
        cut('',Math.max(0,left),Math.max(0,top),Math.min(p.width,right),Math.min(p.height,bottom),f,true);
        continue;
      }
      // Repeated tables, paired charts and paired blanks are separate editor
      // questions. Keep only the pixels belonging to each original subpart.
      const tables=[...new Set(f.map(r=>r.table))];
      if(tables.length===3&&f.length===18&&f.every(r=>r.role==='cell')){
        const parts=tables.map(t=>f.filter(r=>r.table===t));
        if(parts.some(rows=>rows.length!==6))fail();
        const edges=[top,...parts.slice(0,-1).map(rows=>Math.max(...rows.map(r=>r.y+r.h))+Math.round(17*u)),bottom];
        parts.forEach((rows,i)=>cut('abc'[i],left,edges[i],right,edges[i+1],rows,i===0));
      }else if(f.length===6&&f.some(r=>r.role==='label')&&f.filter(r=>r.role==='writing').length===2){
        const y=f.find(r=>r.role==='label').y-Math.round(54*u);
        cut('a',left,y,middle,bottom,f.filter(r=>r.x<middle));
        cut('b',middle,y,right,bottom,f.filter(r=>r.x>=middle));
      }else if(f.length===4&&f.every(r=>r.role==='line')&&f[0].y===f[1].y&&f[2].y===f[3].y){
        const y=f[0].y-Math.round(15*u),midY=Math.round((f[0].y+f[0].h+f[2].y)/2);
        f.forEach((r,i)=>cut('abcd'[i],i%2?middle:left,i<2?y:midY,i%2?right:middle,i<2?midY:bottom,[r]));
      }else cut('',left,top,right,bottom,f,true);
    }
  }
  if(result.reduce((sum,c)=>sum+c.fields.length,0)!==sheet.pages.reduce((sum,p)=>sum+p.fields.length,0))fail();
  return result;
}
