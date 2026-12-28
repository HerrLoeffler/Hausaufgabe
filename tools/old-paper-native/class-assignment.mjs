// Bind the assignment to its entry point. Never replace an unavailable
// request with the first published quiz or the first available class.
export function showAssignment({make,context,quizzes,classes,formDialog,select,submit,assign,done},quizId,classId){
  const at=context();
  if(!at.uid||!at.school)return;
  const {d,f}=formDialog('Test einer Klasse zuweisen');
  const same=()=>{
    const now=context();
    return d.isConnected&&at.uid===now.uid&&at.school===now.school&&
      at.generation===now.generation&&at.schoolChange===now.schoolChange;
  };
  const eligible=q=>!!q.id&&q.ownerId===at.uid&&q.published===true&&!q.ended&&!q.rightsHold&&!q.isDeleted;
  const tests=quizzes().filter(q=>eligible(q)&&(quizId==null||q.id===quizId)).map(q=>({...q}));
  const groups=classes().filter(c=>c.id&&(classId==null||c.id===classId)).map(c=>({...c}));
  function explain(text){
    f.append(make('p',text,{role:'status'}));
  }
  if(!tests.length||quizId!=null&&tests.length!==1){
    explain(quizId!=null?'Dieser Test ist für die Zuweisung nicht verfügbar. Öffne „Meine Tests“ und prüfe, ob du ihn veröffentlichen kannst.':
      'Veröffentliche zuerst einen Test. Anschließend kannst du ihn hier einer Klasse zuweisen.');
    return;
  }
  if(!groups.length||classId!=null&&groups.length!==1){
    explain('Die ausgewählte Klasse ist nicht verfügbar. Bitte öffne die Klassenübersicht erneut.');return;
  }
  const opts=(pinned,label,items)=>pinned!=null?items:[['',label],...items];
  const testBox=select(f,'Veröffentlichter Test',opts(quizId,'Test auswählen …',tests.map(q=>[q.id,q.title||q.id])));
  const groupBox=select(f,'Klasse',opts(classId,'Klasse auswählen …',groups.map(c=>[c.id,c.name+' · '+c.year])));
  testBox.value=quizId??'';groupBox.value=classId??'';
  const summary=make('p','',{role:'status'});f.append(summary);
  const picked=()=>{
    const test=tests.find(q=>q.id===testBox.value),group=groups.find(c=>c.id===groupBox.value);
    return {test,group};
  };
  submit(f,'Dieser Klasse zuweisen',async()=>{
    const {test,group}=picked();
    if(!test||!group)throw Error('Bitte Test und Klasse auswählen.');
    const current=quizzes().filter(q=>q.id===test.id&&eligible(q));
    const live=classes().filter(c=>c.id===group.id);
    if(!same()||current.length!==1||live.length!==1||current[0].title!==test.title||
       live[0].name!==group.name||live[0].year!==group.year||live[0].studentCount!==group.studentCount||
       (quizId!=null&&quizId!==test.id)||(classId!=null&&classId!==group.id))
      throw Error('Die Auswahl hat sich geändert. Bitte öffne die Zuweisung erneut.');
    testBox.disabled=true;groupBox.disabled=true;
    try{await assign(test.id,group.id);}
    catch(error){testBox.disabled=false;groupBox.disabled=false;throw error;}
    if(!same())return;
    d.close();await done();
  });
  const button=f.querySelector('button[type=submit]');
  const change=()=>{
    const {test,group}=picked();
    button.disabled=!(test&&group);
    summary.textContent=!test?'Wähle einen veröffentlichten Test.':!group?'Wähle die Klasse für „'+(test.title||test.id)+'“.':
      (group.studentCount||0)+' Schüler:innen erhalten diesen Test in ihrer persönlichen Übersicht. Der Gastzugang zu dieser Testrunde wird gesperrt.';
  };
  testBox.addEventListener('change',change);groupBox.addEventListener('change',change);change();
}
