// Private draft only. Do not edit recipes of attempts already in progress.
import {create} from './desk.mjs';
export function variants(){
  return Array.from({length:20},(_,i)=>{
    const at=i%3+1,repeat=Math.floor(i/3)%at;
    const order=Array.from({length:5},(_,k)=>(i+k*(1+i%4))%5);
    const gap=4+i%6;
    const large=gap+(i%4===0?-1:3),small=gap-1-i%3;
    const sizes=[13,14,15,large,small],votes=[5+i%4,8-i%3,6+i%5,0,i%3];
    votes[repeat]=gap+i%2;
    votes[3]=[0,gap,gap-1,1][i%4];
    if(i%2) {
      [sizes[3],sizes[4]]=[small,large];
      [votes[3],votes[4]]=[votes[4],votes[3]];
    }
    const intoIds=xs=>xs.map((_,j)=>xs[order.indexOf(j)]);
    return create({sizes:intoIds(sizes),votes:intoIds(votes),order,at,repeat,
      target:votes[0]+votes[1]+votes[2]+gap,withdraw:Math.floor(i/2)%3});
  });
}
export function draft(initial){
  const history=[create(initial)];
  return {
    read:()=>structuredClone(history.at(-1)),
    edit(change){
      const last=history.at(-1);
      if(change==='Rückgängig'){
        if(history.length>1)history.pop();
      }else if(change==='Andere Zahlen'){
        const votes=last.votes.slice(),id=last.order[3];
        votes[id]=(votes[id]+1)%(last.sizes[id]+1);
        history.push(create({...last,votes}));
      }else{
        const allowed=['votes','sizes','at','repeat','target','withdraw','order'];
        if(!change||typeof change!=='object'||!Object.keys(change).length||Object.keys(change).some(k=>!allowed.includes(k)))
          throw new RangeError('Hier gibt es nur Zähllisten. Welche Gruppengröße, Stimmenzahl oder Meldung soll sich ändern?');
        history.push(create({...last,...change}));
      }
      return structuredClone(history.at(-1));
    }
  };
}
