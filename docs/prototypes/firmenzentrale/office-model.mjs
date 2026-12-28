export const esc = value => String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch])
export const keys = {task:'Aufgabe',note:'Notiz',decision:'Entscheidung',goal:'Ziel',contact:'Kontakt',cost:'Kostenbeleg'}
export const states = {review:'Prüfen',focus:'Für mich',open:'Offen',waiting:'Wartet',done:'Erledigt',archive:'Archiv'}
export const receipts = {waiting_user:'Rückfrage',answered:'Fertig',saved:'Gespeichert',waiting_connection:'Wartet auf Codex',routing:'In Zuordnung',running:'In Arbeit',needs_attention:'Prüfen',unknown:'Start unklar',cancelled:'Gestoppt',queued:'In der Warteschlange',starting:'Wird gestartet'}
export const orderText = row => receipts[row.state==='running' && row.workerStatus ? row.workerStatus : row.state] || 'Stand offen'
export const areaNames={web:'Web & Tests',classroom:'Schulen & Klassen',native:'Apps & Secure',games:'Lernspiele',learning:'Pädagogik',design:'Design',customers:'Kunden',strategy:'Firma & Finanzen',governance:'Recht & Datenschutz',operations:'Technik & Betrieb',central:'Firmenzentrale'}
export const labels={heute:'Heute',aufgaben:'Meine Aufgaben',auftraege:'Aufträge',vorgaenge:'Vorgänge',gedaechtnis:'Firmengedächtnis',bereiche:'Bereiche',quellen:'Quellen & Betrieb'}
export const isoDay=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
export const dateOf=v=>v?new Date(String(v).length===10?v+'T12:00:00':v):new Date(NaN)
const shift=(date,n)=>new Date(date.getFullYear(),date.getMonth(),date.getDate()+n,12)
const dayFmt=new Intl.DateTimeFormat('de-DE',{day:'numeric',month:'short',year:'numeric'})
const minuteFmt=new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit'})
export function when(value,now=new Date()){
 const d=dateOf(value)
 if(!Number.isFinite(+d))return 'Datum offen'
 const key=isoDay(d)
 return key===isoDay(now)?'Heute':key===isoDay(shift(now,-1))?'Gestern':key===isoDay(shift(now,1))?'Morgen':dayFmt.format(d)
}
export const clock=value=>Number.isFinite(+dateOf(value))?minuteFmt.format(dateOf(value)):'–'
export const full=value=>Number.isFinite(+dateOf(value))?dayFmt.format(dateOf(value))+(String(value).length>10?', '+clock(value)+' Uhr':''):'Datum offen'
export const recent=(v,days=14,now=new Date())=>dateOf(v)>=new Date(isoDay(shift(now,1-days))+'T00:00:00')
export const active=x=>!['done','archive'].includes(x.state)
export const started=x=>['saved','waiting_connection','routing','running'].includes(x.state)
export const pending=x=>['waiting_user','unknown','needs_attention'].includes(x.state)
export function daily(data,now=new Date()){
 const today=isoDay(now),personal=[],waiting=[],changed=[],oldQuestions=[]
 for(const x of data.orders)if(pending(x)&&(!x.dismissed)){
  personal.push({...x,rank:x.state==='waiting_user'?0:1,reason:x.question?.text||x.error||'Auftrag prüfen',type:'order'})
 }
 for(const x of data.orders)if(x.due&&x.due<=today&&!pending(x)&&x.state!=='cancelled'&&(!x.reviewedAt||isoDay(dateOf(x.reviewedAt))<x.due))personal.push({...x,rank:2,reason:'Wiedervorlage zum Auftrag',type:'order'})
 for(const x of [...data.cases,...data.records]){
  if((x.questions||[]).some(q=>!recent(q.at,14,now)))oldQuestions.push(x)
  if(!active(x))continue
  const q=(x.questions||[]).find(q=>recent(q.at,14,now))
  const due=x.due&&x.due<=today
  if(x.state==='waiting')waiting.push(x)
  if(x.unread&&recent(x.at,14,now)&&!x.unlisted&&x.sourceKind!=='todo')changed.push(x)
  if(x.incident||q||due||x.state==='focus'){
   personal.push({...x,type:x.kind?'record':'case',rank:x.incident?0:q?1:due?2:3,
    reason:x.incident||q?.text||x.next||x.text||x.summary||'Aufgabe ansehen'})
  }
 }
 personal.sort((a,b)=>a.rank-b.rank||(a.due||'9999').localeCompare(b.due||'9999'))
 return {personal,waiting,changed,oldQuestions,remaining:data.orders.filter(started),
  results:data.orders.filter(x=>x.state==='answered'&&x.unread&&recent(x.updatedAt,14,now))}
}
export function filtered(rows,q='',domain=''){
 const terms=q.trim().toLocaleLowerCase('de').split(/\s+/).filter(Boolean).map(t=>t.replace(/^#/,''))
 return rows.filter(x=>{
  if(domain&&domain!==(x.domain||x.domainId))return false
  if(!terms.length)return true
  if(/^#\d+$/.test(q.trim()))return x.numbers?.includes(Number(q.trim().slice(1)))||false
  const raw=[x.title,x.ref,x.text,x.next,x.summary,x.responsible,x.resultPreview,x.numbers?.join(' '),areaNames[x.domain||x.domainId],keys[x.kind]].filter(Boolean).join(' ').toLocaleLowerCase('de')
  return terms.every(t=>raw.includes(t))
 })
}
export function link(url,label){
 try{
  const u=new URL(url)
  if(u.username||u.password||u.port)return ''
  if(u.protocol==='https:'&&u.hostname==='github.com'&&u.pathname.startsWith('/HerrLoeffler/Hausaufgabe/')||
    u.protocol==='codex:'&&u.host==='threads'&&/^\/[0-9a-f-]{36}$/i.test(u.pathname)&&!u.search&&!u.hash)
   return `<a class="source" href="${esc(u.href)}" rel="noopener noreferrer">${esc(label)} ↗</a>`
 }catch{}
 return ''
}
export function renderReport(input){
 const safe=value=>esc(value).replace(/\*\*([^*\n]{1,240})\*\*/g,'<strong>$1</strong>')
 return String(input||'').split('\n').map(s=>{
  if(/^#{1,5}\s/.test(s))return `<h3>${safe(s.replace(/^#+\s+/,''))}</h3>`
  if(/^[-*] /.test(s))return `<div class="point">${safe(s.slice(2))}</div>`
  return s?`<div>${safe(s)}</div>`:'<div class="break"></div>'
 }).join('')
}

// Suggest only a unique explicit reference. No intent model or external lookup.
export function orderAttachment(text,cases=[]){
 const raw=String(text||'')
 const keys=raw.match(/(?:#\d+|\bPR\s+\d+|\bGC-[A-Z0-9]+(?:-[A-Z0-9]+)+)\b/gi)||[]
 if(keys.length){
  let match=null
  for(const key of new Set(keys.map(k=>k.toUpperCase()))){
   const rows=cases.filter(x=>!x.unlisted&&active(x)&&(key.startsWith('GC-')?x.ref===key:x.numbers?.includes(Number(key.match(/\d+/)[0]))))
   if(rows.length!==1||match&&rows[0].id!==match.id)return null
   match=rows[0]
  }
  return match
 }
 if(/(?:\bwas (?:muss|soll|habe) ich (?:heute|noch|zu tun)|\bmeine (?:offenen |heutigen )?aufgaben\b|\b(?:tagesplan|tagesbericht|tagesüberblick|tagesprioritäten)\b|\bwas steht (?:heute|noch) an\b)/i.test(raw))
  return {id:'today',title:'Tagesstand mit Aufgaben, Rückfragen und aktuellen Vorgängen'}
 return null
}
