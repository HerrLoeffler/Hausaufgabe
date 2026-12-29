// Only the public task data and the learner's own input belong in this module.
const css = `
.gc-probe {--ink:#16323c;--sea:#09675e;--mist:#e8f6f1;--edge:#b4c9c7;display:grid;min-width:0;gap:14px;color:var(--ink);line-height:1.45;overflow-wrap:anywhere}
.gc-probe * {box-sizing:border-box;min-width:0}
.gc-probe .gp-row,.gc-probe .gp-sentence {display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.gc-probe .gp-sentence {font-size:1.08rem}
.gc-probe .gp-grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:12px}
.gc-probe .gp-box {display:grid;align-content:start;gap:10px;padding:14px;border:1px solid var(--edge);background:#fff;border-radius:14px}
.gc-probe .gp-subject {color:#553b80;background:#f3eefc;border-radius:7px;padding:5px 8px;font-weight:650}
.gc-probe .gp-verb {color:var(--sea);background:var(--mist);border-radius:7px;padding:5px 8px;font-weight:700}
.gc-probe .gp-note {color:#46616b;font-size:.92em}
.gc-probe button,.gc-probe input {font:inherit;color:var(--ink);font-weight:550;min-height:44px;background:white;border-radius:10px;border:1px solid #728e93;box-shadow:none;padding:8px 11px;max-width:100%;margin:0}
.gc-probe label {display:grid;gap:5px;font-weight:600}
.gc-probe input {width:100%;font-weight:450}
.gc-probe input[type=range] {padding:0;accent-color:var(--sea);cursor:pointer}
.gc-probe button {cursor:pointer;white-space:normal;line-height:1.25;touch-action:manipulation}
.gc-probe button:hover:not(:disabled) {border-color:var(--sea);outline:1px solid var(--sea)}
.gc-probe button[aria-pressed=true],.gc-probe .gp-next {background:var(--sea);border-color:var(--sea);color:white}
.gc-probe button[aria-pressed=true]:before {content:'✓ ';font-size:.92em}
.gc-probe button:disabled {background:#ebf0f1;border-color:#bac8cb;color:#546a75;cursor:default}
.gc-probe :is(button,input):focus-visible {outline:3px solid #0758ad;outline-offset:3px}
.gc-probe .gp-value {font-weight:700;font-size:1.25em;line-height:1.4;font-variant-numeric:tabular-nums}
.gc-probe .gp-choices {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,66px),1fr));gap:7px}
.gc-probe .gp-choices button {padding:6px;min-height:55px;font-weight:700}
.gc-probe .gp-lamps {display:flex;flex-wrap:wrap;gap:8px}
.gc-probe .gp-lamps > * {display:flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;border-radius:50%;border:1px solid #738d91;font-weight:650;padding:5px}
.gc-probe .gp-lamps > .gp-on {background:#ffe3a2;color:#553b0c;border:2px solid #936818}
.gc-probe .gp-even > * {flex:1}
.gc-probe .gp-spread {display:flex;justify-content:space-between;font-size:.87em;color:#46616b;gap:5px}
`;

function node(tag,text,cls) {
  const x = document.createElement(tag);
  if(text !== null) x.textContent = text;
  if(cls) x.className = cls;
  return x;
}
function block(cls,...children) {
  const x=node('div',null,cls);
  x.append(...children);
  return x;
}
const row=(...children)=>block('gp-row',...children);
const box=(...children)=>block('gp-box',...children);
const grid=(...children)=>block('gp-grid',...children);
const even=(...children)=>block('gp-row gp-even',...children);
const note=x=>node('span',x,'gp-note');
const strong=x=>node('strong',x);
const value=x=>node('span',x,'gp-value');
const pressed=(button,active)=>button.setAttribute('aria-pressed',String(active));
function button(label,fn,cls) {
  const b=node('button',label,cls);
  b.type='button';
  b.addEventListener('click',fn);
  return b;
}
function field(name,initial,update) {
  const label=node('label',name);
  const x=node('input',null);
  x.value=initial;
  x.maxLength=60;
  x.spellcheck=false;
  x.autocomplete='off';
  x.addEventListener('input',()=>update(x.value));
  label.append(x);
  return {label,x};
}
function slider(label,min,max,start,change) {
  const x=node('input',null);
  Object.assign(x,{type:'range',min,max,step:1,value:start});
  x.setAttribute('aria-label',label);
  x.addEventListener('input',()=>change(Number(x.value)));
  return x;
}
function mount(render) {
  return (element,data,onChange,initial=null)=>{
    const root=block('gc-probe');
    element.replaceChildren(node('style',css),root);
    render(root,data,a=>onChange(structuredClone(a)),initial && structuredClone(initial));
  };
}

function plural(root,{words,start},send,initial) {
  let a=initial || {pick:null,subject:'',form:''};
  const noun=words.slice(start,start+2).join(' ');
  function predict() {
    const next=button('Mit dem Plural vergleichen',()=>{send(a);compare(true)},'gp-next');
    const line=block('gp-sentence');
    const wordButtons=[];
    words.forEach((word,index)=>{
      if(index===start) return line.append(node('span',noun,'gp-subject'));
      if(index===start+1) return;
      const b=button(word,()=>{
        a.pick=index;
        wordButtons.forEach(x=>pressed(x,x===b));
        next.disabled=false;
      });
      pressed(b,index===a.pick);
      wordButtons.push(b);
      line.append(b);
    });
    next.disabled=!Number.isInteger(a.pick);
    root.replaceChildren(box(strong('1 · Deine Vorhersage'),line),row(next));
  }
  function compare(focus) {
    const changed=block('gp-sentence'), original=block('gp-sentence');
    const subject=field('Subjekt mit Artikel',a.subject,text=>{a.subject=text;update()});
    const form=field('Verb im Plural',a.form,text=>{a.form=text;update()});
    function fill(line,newSentence) {
      line.replaceChildren();
      words.forEach((w,i)=>{
        if(i===start+1) return;
        const text=i===start ? (newSentence?a.subject||'…':noun) :
          i===a.pick ? (newSentence?a.form||'…':w) : w;
        line.append(node('span',text,i===start?'gp-subject':i===a.pick?'gp-verb':''));
      });
      line.append('.');
    }
    function update(){fill(changed,true); send(a)}
    fill(original,false); fill(changed,true);
    const back=button('Wort neu wählen',()=>{
      a={pick:null,subject:'',form:''};
      send(null);predict();root.querySelector('button').focus();
    });
    root.replaceChildren(box(strong('1 · Deine Vorhersage'),original),
      box(strong('2 · Dein Vergleich'),grid(subject.label,form.label),changed,
        note('Die Markierung zeigt deine Wahl. Die Großschreibung wird hier nicht bewertet.')),row(back));
    if(focus) subject.x.focus();
  }
  if(Number.isInteger(a.pick)) compare(false); else predict();
}

function temperature(root,d,send,initial) {
  let a=initial || {first:null,mid:null,end:null};
  const signed=n=>n>0?'+'+n:String(n).replace('-','−');
  const changes=d.changes.map(c=>signed(c)+' °C');
  const steps=grid();
  const options=changes.map((change,i)=>button(change,()=>{
    if(a.first===i)return;
    a={first:i,mid:null,end:null};
    send(a);draw();
  }));
  function stage(key,step,delta) {
    const display=value('');
    const from = step===1 ? d.start : a.mid;
    const bar=slider('Temperatur nach Schritt '+step,-18,18,a[key]??from??0,n=>set(n));
    const set=n=>{
      a[key]=n;bar.value=String(n);
      // A new starting value is visual context, never a submitted answer.
      if(key==='mid' && a.end===null) steps.querySelectorAll('input')[1].value=String(n);
      show();send(a);
    };
    const show=()=>{
      display.textContent=a[key]===null?'Noch offen':signed(a[key])+' °C';
      bar.setAttribute('aria-valuetext',display.textContent);
    };
    show();
    const down=button('−1 °C',()=>set(Math.max(-18,Number(bar.value)-1)));
    const up=button('+1 °C',()=>set(Math.min(18,Number(bar.value)+1)));
    return box(strong('Schritt '+step+' · '+delta),display,bar,
      block('gp-spread','−18','0','+18'),even(down,up));
  }
  function draw(){
    options.forEach((b,i)=>pressed(b,i===a.first));
    if(Number.isInteger(a.first)) steps.replaceChildren(stage('mid',1,changes[a.first]),stage('end',2,changes[1-a.first]));
  }
  root.append(value('Start bei '+signed(d.start)+' °C'),box(strong('Welche Änderung zuerst?'),even(...options)),steps);
  draw();
}

function limit(root,d,send,initial) {
  const a=initial || [{value:0,rule:''},{value:0,rule:''}];
  const labels=['A','B'];
  root.append(grid(...labels.map((l,i)=>box(strong('Regel '+l),value('ab '+d.limits[i]+' Punkten')))));
  root.append(grid(...a.map((answer,i)=>{
    const display=value('');
    const bar=slider('Punktzahl für Beispiel '+(i+1),0,d.max,answer.value,n=>{answer.value=n;show();send(a)});
    function show(){display.textContent=answer.value+' Punkte'}
    show();
    const choices=labels.map(l=>button(l,()=>{
      answer.rule=answer.rule===l?'':l;
      mark();send(a);
    }));
    choices.forEach((b,k)=>b.setAttribute('aria-label','Beispiel '+(i+1)+' · Nur Regel '+labels[k]));
    function mark(){choices.forEach((b,i)=>pressed(b,labels[i]===answer.rule))}
    mark();
    return box(strong('Beispiel '+(i+1)),display,bar,block('gp-spread','0',String(d.max)),note('Nur diese Regel passt'),even(...choices));
  })));
}

function cards(root,d,send,initial) {
  const a=initial || {row:Array(d.count).fill(0),subtotal:null};
  const tally=note('');
  const buttons=a.row.map((_,i)=>button('',()=>{a.row[i]=1-a.row[i];paint();send(a)}));
  function paint() {
    buttons.forEach((b,i)=>{
      const label=(a.row[i]?d.high:d.low)+' €';
      b.textContent=label;
      b.setAttribute('aria-label','Karte '+(i+1)+', '+label+' wechseln');
      pressed(b,Boolean(a.row[i]));
    });
    const high=a.row.filter(Boolean).length;
    tally.textContent=(d.count-high)+' günstig · '+high+' teuer';
  }
  paint();
  const sum=field('Wert der teureren Karten zusammen in €',a.subtotal??'',s=>{
    a.subtotal=/^\d{1,3}$/.test(s)?Number(s):null;
    sum.x.setCustomValidity(!s||a.subtotal!==null?'':'Bitte eine ganze Zahl eingeben.');
    send(a);
  });
  sum.x.inputMode='numeric';sum.x.maxLength=3;
  root.append(box(value(d.count+' Karten · Ziel '+d.total+' €'),note('Antippen wechselt zwischen '+d.low+' € und '+d.high+' €.'),
    block('gp-choices',...buttons),tally),sum.label);
}

function switches(root,d,send,initial) {
  const a=initial || {lit:[],twice:[]};
  const lamps=Array.from({length:6},(_,i)=>i+1);
  const start=lamps.map(i=>{
    const lit=d.start.includes(i);
    const lamp=node('span',(lit?'● ':'')+i,lit?'gp-on':'');
    lamp.setAttribute('aria-label','Lampe '+i+(lit?' leuchtet':' ist aus'));
    return lamp;
  });
  root.append(box(strong('Start · ● leuchtet'),block('gp-lamps',...start),
    grid(...d.buttons.map((set,i)=>note('Taste '+(i?'B':'A')+' schaltet '+set.join(', ')))),
    note('Jeder Druck wechselt bei den genannten Lampen zwischen an und aus.')));
  for(const [key,title] of [['lit','Am Ende an'],['twice','Zweimal umgeschaltet']]){
    root.append(box(strong(title),block('gp-lamps',...lamps.map(i=>{
      const b=button(String(i),()=>{
        if(a[key].includes(i)) a[key]=a[key].filter(n=>n!==i);
        else a[key].push(i);
        pressed(b,a[key].includes(i)); send(a);
      });
      b.setAttribute('aria-label',title+' · Lampe '+i);
      pressed(b,a[key].includes(i));
      return b;
    }))));
  }
}
export const mounts={plural:mount(plural),temperatur:mount(temperature),gegenbeispiel:mount(limit),
  wertkarten:mount(cards),schaltplan:mount(switches)};
