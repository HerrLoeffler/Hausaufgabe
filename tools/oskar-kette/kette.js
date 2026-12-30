// Combined only inside the same disposable no-network sandbox as the module tests.
function run(input) {
  const {row,mode,gates}=input, rev=row.revision, next=rev+'-v2';
  const draft={revision:rev,prompt:row.prompt,data:row.data};
  const edit={op:'edit',base:rev,revision:next,prompt:row.prompt+' Prüfe deine Eingabe.',data:row.data};
  const events=[edit];
  if(mode==='undo') events.push({op:'undo',base:next});
  const current=M.versionen({draft,events});
  const source={...current,id:row.id,action:row.action,rubric:row.checks,assets:[]};
  const restored=JSON.parse(JSON.stringify(source));
  if(mode==='loss') restored.action='dropdown';
  const same=M.uebergabe({source,restored});
  const student=M.schueler({...restored,seed:row.seed,solution:row.answer,
    data:{...restored.data,teacher:{solution:row.answer},correct:true}});
  const revision=student.revision;
  const sent={revision,op:'submit',seq:3,answer:row.answer};
  const submission=M.abgabe({revision,events:[
    {...sent,op:'save',seq:1,answer:null},
    {...sent,revision:mode==='stale'?rev:revision},
    {...sent,op:'save',seq:2,answer:false},
    {...sent,seq:4,revision:rev+'-wrong',answer:0}
  ]});
  const grade=M.bewertung({revision,submitted:submission.submitted?revision:null,
    checks:mode==='fault'?{...restored.rubric,alternative:0}:restored.rubric});
  const candidate={action:restored.action,skill:row.id,evidence:'Begründung'};
  const novelty=M.neuheit({candidate,known:mode==='duplicate'?[{...candidate,theme:'Anders'}]:[]});
  const issue=(!same || grade==='block' || novelty==='variant')?'case':null;
  const route=M.reparatur({revision,issue,manual:grade==='manual'&&!issue,pending:false,
    history:mode==='fault'?[{revision:'r0',issue,passed:false},{revision:'r1',issue,passed:false}]:[]});
  const evidence=['blind','resume','undo'].map(gate=>({gate,revision,passed:true,receipt:'synthetic-'+gate}));
  if(route!=='review') evidence[0].passed=false;
  evidence.push({gate:'human',revision:'alt',passed:true,receipt:'stale'});
  const missing=M.freigabe({revision,evidence});
  return {student,submission,grade,route,novelty,same,missing};
}
