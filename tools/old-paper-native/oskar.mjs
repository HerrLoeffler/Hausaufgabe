// Navigation only. Oskar's controller reads the signed-in user's status and
// owns the separate confirmation for new work. Never pass an editor payload.
export function mountOskarLinks(host, canUse) {
  if (!host) return;
  host.querySelector('[data-gc-oskar-links]')?.remove();
  const doc = host.ownerDocument;
  const allowed = () => {
    try {
      return doc.location.origin === 'https://gradecrew-staging-2026.web.app' &&
        typeof canUse === 'function' && canUse() === true;
    } catch { return false; }
  };
  if (!allowed()) return;
  const menu = doc.createElement('details');
  menu.dataset.gcOskarLinks = '';
  menu.style.cssText = 'min-width:0;max-width:100%';
  const trigger = doc.createElement('summary');
  trigger.textContent = 'Oskar';
  trigger.className = 'button secondary';
  trigger.style.cursor = 'pointer';
  const body = doc.createElement('div');
  body.style.cssText = 'display:grid;gap:8px;max-width:20rem;padding-block:8px;white-space:normal';
  const tip = doc.createElement('small');
  tip.textContent = 'Das Labor öffnet sich in einem neuen Tab. Deine Probe und die Lösungen bleiben hier.';
  body.append(tip);
  for (const [hash, name] of [['bauen','Aufgabe mit Oskar bauen'], ['modelle','Modelle ansehen']]) {
    const link = doc.createElement('a');
    link.className = 'button secondary';
    link.textContent = name;
    link.href = '/remy-labor/studio/#' + hash;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.referrerPolicy = 'no-referrer';
    body.append(link);
  }
  function guard(event) {
    if (!allowed()) { event.preventDefault(); menu.remove(); }
    else if (event.target.closest('a')) menu.open = false;
  }
  for (const type of ['click','auxclick','contextmenu']) menu.addEventListener(type, guard, true);
  menu.append(trigger, body);
  host.append(menu);
  return menu;
}
