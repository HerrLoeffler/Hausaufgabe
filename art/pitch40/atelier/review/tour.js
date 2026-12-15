// Optional audience participation. The fixed movie always shows the original demonstration.
const stops=[527,695,816,958]; // zero-based, just before the example's first action
let guided=false,nextStop=0,waiting=-1;
function tourState(){
 const b=by('guided');
 b.textContent=guided?'Mitmachfilm beenden':'Mitmachfilm starten';
 b.setAttribute('aria-pressed',String(guided));
 by('tourInfo').textContent=guided?'Der Film pausiert vor jeder Aufgabe und bei Wilma. Deine eigenen Antworten bleiben in dieser Runde.':'Mit vier Pausen zum Ausprobieren und Bewerten. Der Film zeigt danach die Beispielantworten.';
 by('progress').hidden=guided&&waiting!==2;
 by('full').disabled=guided;
 by('loop').disabled=guided;
 by('begin').disabled=guided;
 for(const b of tasks)b.disabled=guided;
 by('now').disabled=guided;
 by('nextTask').textContent=guided&&waiting===2?'Zur Abgabe':page===2?'Zur Abgabe':guided?'Im Film weiter':'Weiter';
}
function endTour(){
 guided=false;nextStop=0;waiting=-1;tourState();
}
function joinFilm(){
 const local=waiting;
 waiting=-1;
 if(local===3||local===2&&!judged)endTour();
 garden.close();loop=-1;by('loop').setAttribute('aria-pressed','false');
 play();
}
function guidedFrame(f){
 if(!guided||waiting>=0||garden.open||video.paused||nextStop>=4)return;
 const at=stops[nextStop];if(f<at)return;
 if(f>=at+28){endTour();return}
 waiting=nextStop++;
 video.pause();showZoom(false);
 if(waiting===3){
  if(!judged){endTour();return}
  grading();
  by('state').textContent='Jetzt entscheidest du als Lehrkraft.';
 }else{
  task(waiting);
  by('state').textContent=waiting===2?'Nach der Abgabe geht es zu Wilma.':'Dein Versuch bleibt erhalten. Der Film zeigt gleich das Beispiel.';
 }
 tourState()
}
const defaultNext=by('nextTask').onclick,defaultResume=by('resume').onclick,defaultLeave=by('leave').onclick;
by('nextTask').onclick=()=>{
 if(!guided||waiting<0)return defaultNext();
 if(waiting===2)return reviewAnswers();
 joinFilm()
};
by('resume').onclick=()=>guided?joinFilm():defaultResume();
by('leave').onclick=()=>{if(guided)endTour();defaultLeave()};
garden.addEventListener('cancel',()=>{if(guided)endTour()});
by('guided').onclick=()=>{
 if(guided){endTour();say('Du kannst den Film ohne Stopps weiterschauen.');return}
 if((judged||taskNames.some((_,i)=>touched(i)))&&!confirm('Für den Mitmachfilm eine neue Runde beginnen? Dadurch werden die bisherigen Antworten dieser Runde zurückgesetzt.'))return;
 work=emptyWork();paint=0;plant=-1;judged=teacher=null;approved=filmCase=false;page=0;by('reason').value='';
 loop=-1;by('loop').setAttribute('aria-pressed','false');
 guided=true;nextStop=0;waiting=-1;
 summary();tourState();showZoom(false);seek(0,true);
 by('viewer').scrollIntoView?.({block:'nearest'});
 play()
};
const standardSubmit=by('submitWork').onclick;
by('submitWork').onclick=()=>{
 if(!guided||waiting!==2)return standardSubmit();
 submitAnswers(true);
 joinFilm()
};
const normalApprove=by('approve').onclick;
by('approve').onclick=()=>{
 normalApprove();
 if(guided){endTour();by('state').textContent='Deine Wertung ist gespeichert, bis du die Seite schließt. Im Film folgt das Beispiel.'}
};
video.addEventListener('ended',()=>{if(guided)endTour()});
tourState();

