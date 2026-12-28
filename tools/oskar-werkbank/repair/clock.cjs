'use strict';
// Inserted into workshop-ai.cjs by patch.py. Only new authored gallery cards.
// Never infer a day, meridiem, time zone or direction from the teacher's private wish.
function clockMinutes(label) {
  if(typeof label!=='string'||label.length>72)return null;
  const s=label.trim().toLowerCase().replace(/\s+/gu,' ').replaceAll('’',"'");
  const numeric=/^(\d{1,2}):([0-5]\d)(?: uhr)?$/.exec(s);
  if(numeric&&Number(numeric[1])<24)return {minute:Number(numeric[1])*60+Number(numeric[2]),mode:'24'};
  const hours='one two three four five six seven eight nine ten eleven twelve'.split(' ');
  const match=/^(?:(five|ten|quarter|twenty|twenty[- ]five|half) (past|to) )?([a-z]+)( o'clock)?$/.exec(s);
  if(!match||Boolean(match[1])===Boolean(match[4])||(match[1]==='half'&&match[2]==='to'))return null;
  const h=hours.indexOf(match[3])+1;
  if(!h)return null;
  const m=match[1]?({five:5,ten:10,quarter:15,twenty:20,'twenty-five':25,half:30})[match[1].replace(' ','-')]:0;
  const minute=h*60+(match[2]==='to'?-m:m);
  return minute>720?null:{minute,mode:'12'};
}

function normalizeGallery(phase,body) {
  const changes=[];
  if(phase!=='wish'||!Array.isArray(body?.options)||body.options.length>8)return changes;
  body.options.forEach((card,i)=>{
    if(card?.family!=='order'||typeof card.prompt!=='string'||card.prompt.length>240||
       !Array.isArray(card.labels)||card.labels.length!==4)return;
    const prompt=card.prompt.toLowerCase().replace(/\s+/gu,' ');
    if(/nacht|zeitzone|morgen|gestern|folgetag|nächsten tag|am nächsten|mittag|noon|midnight|next day|overnight|\d:\d|[ap]\.?m\.|nicht |kein |never |not /u.test(prompt))return;
    const ascending=/früh(?:esten|est[emr]?)? .{0,14}spät|früheste.{0,14}zuerst|aufsteigend|earliest (?:to latest|first)|earlier to later/u.test(prompt);
    const descending=/spät(?:esten|est[emr]?)? .{0,14}früh|späteste.{0,14}zuerst|absteigend|latest (?:to earliest|first)|later to earlier/u.test(prompt);
    if(ascending===descending)return;
    const times=Array.from(card.labels,clockMinutes);
    if(times.some(v=>!v)||new Set(times.map(v=>v.mode)).size!==1||new Set(times.map(v=>v.minute)).size!==4)return;
    const positions=[0,1,2,3].sort((a,b)=>(ascending?1:-1)*(times[a].minute-times[b].minute));
    if(positions.every((p,j)=>p===j))return;
    card.labels=positions.map(p=>card.labels[p]);
    changes.push({index:i+1,positions});
  });
  return changes;
}
