import {trial} from './core.mjs';

// Private host adapter for one learner, assignment and attempt. The caller
// scopes storage by authorized identity. compareAndSet must be atomic.
// No state is committed in memory until storage has acknowledged the revision.
export async function openAttempt(recipe,storage){
  const fixed=structuredClone(recipe);
  let current=trial(fixed,await storage.read());
  let pending=false;
  return {
    snapshot:()=>current.view(),
    async submit(revision,action){
      if(pending) throw new RangeError('Eine Eingabe wird schon gespeichert.');
      const next=trial(fixed,current.record());
      const snapshot=next.act(revision,action);
      pending=true;
      try{
        const accepted=await storage.compareAndSet(revision,next.record());
        if(accepted!==true) throw new RangeError('Speicherstand geändert. Bitte neu öffnen.');
        current=next;
        return snapshot;
      } finally {pending=false}
    }
  };
}
