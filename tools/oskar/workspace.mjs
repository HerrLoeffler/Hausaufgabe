// Included in the existing lab-entry.mjs. No additional page, Firebase app or sign-in.
const oskarProject = 'gradecrew-staging-2026';
const oskarBinding = '__OSKAR_BINDING__';
const oskarScope = '__OSKAR_SCOPE__';

async function oskarConnect(uid) {
  const [{getApp},{getAuth},{getFunctions,httpsCallable}] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/12.4.0/firebase-functions.js')
  ]);
  const app = getApp();
  if (app.options.projectId !== oskarProject) throw Error('project');
  const auth = getAuth(app);
  const review = httpsCallable(getFunctions(app,'europe-west1'),'remyMehrfeld30Review',{timeout:85000});
  return async msg => {
    if (auth.currentUser?.uid !== uid) throw Error('account');
    const {data} = await review({...msg, action:'trainingStudio'});
    if (auth.currentUser?.uid !== uid) throw Error('account');
    return data;
  };
}

function oskarProof(receipt) {
  return typeof receipt?.model === 'string' && receipt.model.length > 0 &&
    /^[a-f0-9]{64}$/.test(receipt.requestHash) && /^[a-f0-9]{64}$/.test(receipt.responseHash) &&
    Number.isSafeInteger(receipt.input) && receipt.input > 0 &&
    Number.isSafeInteger(receipt.output) && receipt.output > 0 &&
    Number.isSafeInteger(receipt.cost) && receipt.cost >= 0;
}

function oskarBlock({state:s,allowance:a}) {
  if (s.pending || a?.reserved) return s.pending?.uncertain
    ? 'Abrechnung ungeklärt. Der Versuch bleibt gesperrt.'
    : 'Ein Auftrag ist offen. Stand aktualisieren, sobald er abgeschlossen ist.';
  if (s.oskar.last?.status === 'rejected') return 'Der letzte Entwurf hat die Prüfung nicht bestanden. Kein automatischer Neuversuch.';
  if (s.rev !== 0 || s.discovery || s.lastRead || s.sources?.length || s.oskar.last || a?.starts || a?.spent)
    return 'Es gibt bereits einen Laborstand. Der erste KI-Auftrag wird nicht wiederholt.';
  if (a?.enabled !== true || a.starts !== 0 || a.reserved !== 0 || a.spent !== 0 || !(a.maxStarts > 0))
    return 'Für dieses Konto ist kein erster KI-Start freigegeben.';
  if (a.oskarRoute==='limit') return 'Das verfügbare KI-Budget reicht für diese Runde nicht aus.';
  if (a.oskarRoute==='recorded') return 'Es gibt bereits einen KI-Auftrag. Bitte den bisherigen Stand prüfen.';
  if (a.oskarRoute==='version') return 'Der gespeicherte Laborstand gehört zu einer anderen Version.';
  if (a.oskarRoute!=='ready') return 'GPT-6.3 Astra ist für diesen Auftrag noch nicht eingerichtet. Es wurde keine Anfrage gestartet.';
  return '';
}

function installOskar({document:doc,getScope}) {
  const win = doc.defaultView;
  const byId = id => doc.getElementById(id);
  const view = byId('adminView'), panel = byId('adminPanelOverview'), admin = byId('adminTopBtn');
  const noop = {refresh(){},destroy(){}};
  if (!view || !panel || !admin || win?.location.origin !== 'https://'+oskarProject+'.web.app') return noop;
  const shown = el => !el.hidden && !el.classList.contains('hidden');
  const identity = () => {
    const s = getScope();
    return s?.uid && shown(admin) && shown(view) && shown(panel) && panel.getAttribute('aria-hidden') !== 'true'
      ? JSON.stringify([s.uid,s.epoch]) : '';
  };
  let active,dead = false;
  function refresh() {
    const key = identity();
    if (dead || key === active?.key) return;
    active?.dispose();
    active = null;
    if (key) {
      active = create(key,getScope().uid);
      active.load();
    }
  }
  function create(key,uid) {
    const valid = () => !dead && key === identity() && active?.element === element;
    function add(parent,tag,text='',cls='') {
      const el = doc.createElement(tag);
      if (text) el.textContent = text;
      if (cls) el.className = cls;
      parent.append(el);
      return el;
    }
    function button(parent,title,fn,primary=false) {
      const el = add(parent,'button',title,primary?'button primary':'button secondary');
      el.type='button';
      el.onclick=fn;
      return el;
    }
    const element = doc.createElement('section');
    element.className='card';
    element.id='oskarWorkspace';
    element.setAttribute('aria-labelledby','oskarTitle');
    element.style.cssText='display:grid;min-width:0;gap:12px;margin-bottom:16px;overflow-wrap:anywhere';
    panel.prepend(element);
    const header=add(element,'div');
    header.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap';
    const title=add(header,'div');
    add(title,'span','Aufgabenentwicklung','eyebrow');
    add(title,'h2','Oskars Kreativlabor').id='oskarTitle';
    const read=button(header,'Stand prüfen',load);
    const status=add(element,'div');
    status.setAttribute('role','status');
    const body=add(element,'div');
    body.style.cssText='display:grid;gap:12px;min-width:0';
    let api,busy=false,dialog,port,lock;
    const setBusy = flag => {
      busy=flag;
      read.disabled=flag;
      body.inert=flag;
      element.setAttribute('aria-busy',String(flag));
    };
    async function call(msg) {
      if (!valid()) throw Error('account');
      const data=await api(msg);
      if (!valid()) throw Error('account');
      return data;
    }
    async function access() {
      api=await oskarConnect(uid);
      const role=await call({op:'access'});
      if (role?.role !== 'admin') throw Error('role');
      if (role.binding !== oskarBinding) throw Error('version');
    }
    async function snapshot() {
      const data=await call({op:'state'});
      if (data?.role !== 'admin' || !data.state?.oskar) throw Error('version');
      return data;
    }
    function failure(e,write) {
      if (!valid()) return;
      body.replaceChildren();
      status.textContent = e.message === 'version' ? 'Der KI-Dienst gehört zu einer anderen Laborversion. Start gesperrt.'
        : e.message === 'role' || e.code === 'functions/permission-denied' ? 'Kein bestätigter Administrationszugang.'
        : write ? 'Keine bestätigte Rückmeldung. Nur den Stand prüfen. Es wird kein zweiter Auftrag gesendet.'
        : 'KI-Dienst derzeit nicht erreichbar. Mit „Stand prüfen“ erneut abfragen.';
    }
    async function load() {
      if (busy || !valid()) return;
      setBusy(true);
      body.replaceChildren();
      status.textContent='Laborstand wird gelesen …';
      try {
        await access();
        const data=await snapshot();
        const digest=await win.crypto.subtle.digest('SHA-256',new TextEncoder().encode(oskarBinding+':'+uid));
        lock='gc.oskar.'+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
        if (valid()) render(data);
      } catch(e) { failure(e,false); }
      finally { if (valid()) setBusy(false); }
    }
    async function write(data,op,fields={}) {
      if (!valid() || busy || dialog) return;
      const first=op==='generateTen';
      setBusy(true);
      status.textContent=first?'Oskar entwirft und prüft Ideen …':'Auswahl wird gespeichert …';
      try {
        await access();
        const fresh=await snapshot();
        if (data.state.rev !== fresh.state.rev || fresh.state.pending || fresh.allowance?.reserved ||
            (first && (oskarBlock(fresh) || win.localStorage.getItem(lock)))) return render(fresh);
        const requestId=win.crypto.randomUUID();
        // Keep only an opaque attempt id across reloads. Firestore also checks revision and operation id.
        if (first) win.localStorage.setItem(lock,requestId);
        const reply=await call({op,rev:fresh.state.rev,requestId,...fields});
        if (reply?.role !== 'admin' || !reply.state?.oskar) return render(await snapshot());
        if (first && reply.state.discovery && reply.state.discovery.id !== requestId) throw Error('other');
        render(reply);
      } catch(e) { failure(e,true); }
      finally { if (valid()) setBusy(false); }
    }
    function render(data) {
      body.replaceChildren();
      const {state:s}=data, d=s.discovery, last=s.oskar.last;
      const blocked=oskarBlock(data);
      const locked=!!(s.pending || data.allowance?.reserved);
      const deck=d?.origin==='Remy' && d.plans?.length>0 && d.plans.length<=10 && oskarProof(d.receipt) &&
        (last?.op!=='generateTen' || (last.status==='done' && last.receipt?.responseHash===d.receipt.responseHash));
      status.textContent=locked || last?.status==='rejected' ? blocked : deck
        ? d.plans.length+' von 10 KI-Ideen sind spielbar. '+(s.oskar.approved?.length||0)+' Methoden für Remy freigegeben.'
        : blocked || 'GPT-6.3 Astra ist eingerichtet. Ein KI-Aufruf für zehn Ideen aus verschiedenen Fächern. Oskar verwendet dafür erfundene Aufgaben.';
      if (!blocked) {
        if (win.localStorage.getItem(lock)) status.textContent='Erster Versuch vorgemerkt. Die Antwort ist noch ungeklärt. Kein neuer Start.';
        else button(body,'10 Ideen mit KI erstellen',()=>write(data,'generateTen',{brief:'',confirm:true,oskarScope}),true);
      }
      const r=last?.receipt || (deck && d.receipt);
      if (r) {
        const proof=add(body,'details');
        add(proof,'summary',oskarProof(r)?'Antwortbeleg · '+r.model:'Kein vollständiger Antwortbeleg');
        if (oskarProof(r)) {
          const time=new Date(last?.at);
          const via=r.requestHash===oskarScope && r.team?.delegated===true?'Oskar mit zusätzlichem KI-Agenten':'KI-Dienst';
          add(proof,'p',via+' · '+r.input+' Eingabetokens · '+r.output+' Ausgabetokens'+
            (Number.isFinite(+time)?' · '+time.toLocaleString('de-DE',{timeZone:'Europe/Berlin'}):''));
          add(proof,'small','Auftrag '+r.requestHash.slice(0,12)+' · Antwort '+r.responseHash.slice(0,12));
        }
      }
      if (locked) return;
      if (d || s.oskar.total || s.oskar.studies?.length || s.oskar.night?.top?.length) {
        button(body,'Im Kreativlabor weiterarbeiten',openStudio,true);
      }
      if (!deck) return;
      const list=add(body,'div');
      list.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:10px';
      d.plans.forEach((idea,index)=>{
        const item=add(list,'details');
        item.style.cssText='border:1px solid #d6e0e9;border-radius:12px;padding:12px;min-width:0';
        const selected=d.selected===index && d.batch?.length;
        add(item,'summary',(index+1)+'. '+idea.title+(selected?' · '+d.batch.length+' Varianten':d.skipped?.[index]?' · zurückgestellt':''));
        add(item,'p',idea.scene);
        add(item,'p',idea.reason||idea.note);
        if (d.batch?.length) return; // Closing or replacing a series needs the full editor.
        const row=add(item,'div');
        row.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
        for(const count of [10,20]) button(row,count+' Varianten',()=>write(data,'tryIdeas',{id:d.id,index,count}));
        const reason=add(row,'select');
        reason.setAttribute('aria-label','Grund zum Verwerfen von Idee '+(index+1));
        for(const vote of ['Verwerfen …','Zu einfach','Zu ähnlich','Unklar','Fachfehler','Lösung sichtbar','Bedienung']) add(reason,'option',vote);
        reason.onchange=()=>{ if(reason.selectedIndex>0) write(data,'skipIdea',{id:d.id,index,vote:reason.value}); };
      });
    }
    // The existing server-rendered editor receives only allow-listed operations over its own port.
    function closeStudio(reload=true) {
      port?.close();
      port=null;
      dialog?.remove();
      dialog=null;
      if (reload && valid()) load();
    }
    async function openStudio() {
      if (!valid() || busy || dialog) return;
      setBusy(true);
      try {
        await access();
        const reply=await call({op:'open'});
        if (reply?.role!=='admin' || typeof reply.html!=='string' || !reply.html.includes('studio-connect-v1')) throw Error('version');
        const modal=dialog=add(doc.body,'dialog');
        modal.setAttribute('aria-label','Oskars Kreativlabor');
        modal.style.cssText='padding:0;border:0;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;margin:0;background:#142644';
        button(modal,'‹ Zur Administration',()=>closeStudio()).style.margin='6px 12px';
        modal.oncancel=e=>{e.preventDefault();closeStudio();};
        const frame=add(modal,'iframe');
        frame.title='Oskars Kreativlabor';
        frame.style.cssText='display:block;width:100%;height:calc(100% - 58px);border:0;background:white';
        frame.setAttribute('sandbox','allow-scripts allow-downloads allow-modals allow-popups allow-popups-to-escape-sandbox');
        frame.onload=()=>{
          if (!valid() || dialog!==modal || port) return;
          const channel=new win.MessageChannel();
          const source=port=channel.port1;
          const allowed=new Set(['state','generate','design','remy','repeat','judge','promote','package','refresh','inspire','explore','patch','cycle','stopCycle','trial','feedback','skipIdea','tryIdeas','morning','confirmFit','release','revise','withdraw','investigate','generateTen','learnTen']);
          const connected=()=>valid() && dialog===modal && port===source;
          source.onmessage=async({data})=>{
            const {msg,ticket}=data||{};
            if (!connected() || typeof ticket!=='string' || !allowed.has(msg?.op)) return;
            try {
              const payload=await call(msg);
              if (connected()) source.postMessage({ticket,payload});
            } catch {
              if (connected()) source.postMessage({ticket,error:'Antwort unklar. Bitte nur den Stand prüfen.'});
            }
          };
          frame.contentWindow.postMessage('studio-connect-v1','*',[channel.port2]);
        };
        frame.srcdoc=reply.html;
        modal.showModal();
      } catch(e) { closeStudio(false);failure(e,false); }
      finally { if (valid()) setBusy(false); }
    }
    return {key,element,load,dispose(){closeStudio(false);element.remove();}};
  }
  const observer=new win.MutationObserver(refresh);
  for (const el of [admin,view,panel,doc.body,byId('studentView')].filter(Boolean))
    observer.observe(el,{attributes:true,attributeFilter:['class','hidden','aria-hidden']});
  const update=()=>{ if (active) active.load(); else refresh(); };
  const top=byId('refreshAdminBtn');
  top?.addEventListener('click',update);
  refresh();
  return {refresh,destroy(){dead=true;observer.disconnect();top?.removeEventListener('click',update);active?.dispose();active=null;}};
}
