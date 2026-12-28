// A document is created before its questions are written. A click on preview
// during that window must await the same receipt even after the id changes.
export function shareEditorSave(read){
  let pending=null;
  return function save(write){
    const {actor,epoch,active,quiz:original}=read();
    if(!actor||!original||!active)return Promise.resolve(false);
    if(pending)return pending.current()?pending.promise:Promise.resolve(false);
    let quiz=original;
    const current=()=>{
      const now=read();
      return !!now.active&&now.actor===actor&&now.epoch===epoch&&now.quiz===quiz;
    };
    const flight={current};
    // Install the promise before starting even synchronous UI callbacks.
    flight.promise=Promise.resolve().then(async()=>{
      if(!current())return false;
      const success=await write({current,adopt(next){quiz=next;}});
      // Editing is still possible while a write is in flight. Never open
      // or publish a stale revision in response to a second click.
      return !!success&&current()&&!read().dirty;
    }).finally(()=>{if(pending===flight)pending=null;});
    pending=flight;
    return flight.promise;
  };
}
