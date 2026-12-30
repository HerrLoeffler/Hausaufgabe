// Einbindung im selben Ursprung. Diese Datei gibt weder eine Note noch eine
// Veröffentlichung frei. Kein Schlüssel, keine Schülerantwort im Browserlink.
import {evaluate,firstLoss} from './pruefkette.mjs'
const path = '/oskar-system/'
const key = 'oskar:editor-transfer'
const blocked = 'Für diese Fassung fehlt der Nachweis einer unveränderten Übernahme in den GradeCrew-Editor.'
const inactive = 'Die private Übergabe braucht den angemeldeten GradeCrew-Editor.'
function requireValue(ok) { if (!ok) throw Error(blocked) }

// app.js ruft dies in openAdmin() und beim Abmelden bzw. Profilwechsel auf.
// Die Sichtbarkeit des Links ersetzt keine serverseitige Zugriffskontrolle.
export function mountLabor({ profile, user, currentUser, root = document }) {
  root.getElementById('oskarProzessLink')?.remove()
  const host = root.querySelector('#adminPanelOverview .adminOverviewToolbar')
  if (!host || profile?.role !== 'admin' || profile.status !== 'active' ||
      !user?.uid || user.uid !== currentUser?.uid) return false
  const link = root.createElement('a')
  link.id = 'oskarProzessLink'
  link.className = 'button secondary'
  link.textContent = 'Aufgabenlabor öffnen'
  link.href = path
  host.before(link)
  return true
}

function ordered(value) {
  if (Array.isArray(value)) return value.map(ordered)
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.keys(value).sort().map(k => [k, ordered(value[k])]))
  requireValue(value === null || ['string', 'boolean'].includes(typeof value) || Number.isFinite(value))
  return value
}
const encode = value => JSON.stringify(ordered(value))

// Ein zusätzlicher Fingerabdruck koppelt die bereits geprüfte Laborrevision
// an Eingabe UND erwartetes natives Ergebnis einschließlich der Lösungen.
export async function entwurfsId({revision, dto, native}) {
  const bytes = new TextEncoder().encode(encode({revision, dto, native}))
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return Array.from(hash, n => n.toString(16).padStart(2, '0')).join('')
}

// Serverseitige Auswahl. Alle drei Eingaben stammen aus dem geschützten
// Sitzungs-, Entwurfs- und Prüfbestand. Keine aus einem Browser-Request.
// Die laufende Revision muss einen unabhängigen, nativen Prüfbeleg haben.
export async function privateVorlage(actor, current, proof) {
  requireValue(actor?.role === 'admin' && actor.status === 'active' && actor.uid &&
    actor.uid === current?.owner && proof?.status === 'verlustfrei' &&
    current.revision === proof.revision && proof.origin === 'editor-roundtrip' &&
    proof.owner === actor.uid && proof.independent === true &&
    /^[a-zA-Z0-9._-]{1,128}$/.test(current.revision) && typeof current.revision === 'string')
  // Bestehende Fehlbefunde derselben Fassung haben Vorrang.
  requireValue(proof.id === 'create' && evaluate({revision:current.revision,
    evidence:[...(current.evidence ?? []),proof]}).rows.find(row=>row.id === 'create')?.status === 'pass')
  const item = structuredClone({ uid: actor.uid, revision: current.revision,
    dto: current.dto, native: proof.native, fingerprint: proof.fingerprint })
  requireValue(item.fingerprint === await entwurfsId(item))
  return item
}

// Vor dem Wechsel nochmals im installierten Editor konvertieren. Schon eine
// abweichende Punktzahl, ein Ersatzformat oder ein editorGap sperrt die Übergabe.
export function bruecke({read, convert, session, storage, navigate, now, uuid}) {
  let selected, busy = false
  async function checked() {
    const uid = await session()
    const item = structuredClone(await read())
    requireValue(uid && item?.uid === uid && typeof item.revision === 'string' &&
      /^[a-zA-Z0-9._-]{1,128}$/.test(item.revision) &&
      item.fingerprint === await entwurfsId(item))
    const result = convert(structuredClone(item.dto))
    requireValue(result && !Object.hasOwn(result, 'editorGap') &&
      typeof result.title === 'string' && result.title.trim() &&
      Boolean(result.question) !== Boolean(result.questions) &&
      firstLoss(result,item.native).status==='intact' && await session() === uid)
    return item
  }
  return {
    async status() {
      selected = null
      try {
        const item = await checked()
        selected = item
        return {bereit:true, grund:'Nur als neuer privater Entwurf.', revision:item.revision, titel:item.native.title}
      } catch {
        return {bereit:false, grund:blocked}
      }
    },
    async open(revision) {
      requireValue(!busy && selected && selected.revision === revision)
      busy = true
      try {
        const current = await checked()
        requireValue(selected && current.uid === selected.uid && current.fingerprint === selected.fingerprint)
        const at = now(), previous = storage.getItem(key)
        if (previous !== null) {
          const old = JSON.parse(previous)
          requireValue(Number.isSafeInteger(old?.at) && at - old.at > 60000)
        }
        const ticket = uuid()
        requireValue(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(ticket))
        const data = JSON.stringify({uid:current.uid, at, ticket, dto:current.dto})
        storage.setItem(key, data)
        try {
          requireValue(storage.getItem(key) === data)
          navigate('/workspace.html?family=oskar&ticket=' + ticket)
          selected = null
        } catch (error) {
          if (storage.getItem(key) === data) storage.removeItem(key)
          throw error
        }
      } catch {
        throw Error(blocked)
      } finally { busy = false }
    }
  }
}

let active
export async function remyStatus() {
  active = null
  if (!(globalThis.location?.pathname === path || globalThis.location?.pathname === path+'index.html'))
    return {bereit:false, grund:inactive}
  try {
    const [{ device }, { toEditor }] = await Promise.all([
      import('/gc-device.mjs'), import('/remy-labor/studio/oskar-kern.mjs')
    ])
    async function read(route, body) {
      const response = await fetch('/gc/'+route, {method:'POST', mode:'same-origin', credentials:'same-origin',
        redirect:'error', cache:'no-store', signal:AbortSignal.timeout(8000),
        headers:{'Content-Type':'application/json','X-GradeCrew':'1','X-GC-Device':device()},
        body:JSON.stringify(body)})
      requireValue(response.ok)
      const result = await response.json()
      requireValue(!result.error && result.data)
      return result.data
    }
    const candidate = bruecke({read:()=>read('oskar-system',{op:'privateVorlage'}),
      session:async()=> (await read('session',{})).uid, storage:sessionStorage,
      convert:toEditor, navigate:url=>location.assign(url), now:Date.now, uuid:()=>crypto.randomUUID()})
    const state = await candidate.status()
    if (state.bereit) active = candidate
    return state
  } catch { return {bereit:false, grund:inactive} }
}
export async function zuRemy(revision) {
  if (!active) throw Error(inactive)
  return active.open(revision)
}
