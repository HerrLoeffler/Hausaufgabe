'use strict';

const {createHash} = require('node:crypto');

const kinds = new Set([
  'faint', 'margin', 'strike', 'correction', 'gap', 'order', 'umlaut', 'spacing', 'direction', 'punctuation',
]);
const glyphs = new Set(Array.from('.,!?…:;–-„“”‚‘’()«»'));
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const isHash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

function fail(code, message) {
  throw Object.assign(new Error(message), {code});
}

function observation(data, page) {
  const values = ['x', 'y', 'width', 'height'].map(key => data.area?.[key]);
  const [x, y, width, height] = values;
  if (!kinds.has(data.issue) || !values.every(Number.isFinite) || x < 0 || y < 0 ||
      width <= 0 || height <= 0 || x + width > 1 || y + height > 1) {
    fail('invalid-argument', 'Bitte einen gültigen Ausschnitt auf der Scanseite bestätigen.');
  }
  const glyph = data.glyph ?? null;
  if (glyph !== null && !glyphs.has(glyph)) fail('invalid-argument', 'Das Satzzeichen ist ungültig.');
  const shape = data.shape ?? null;
  if (shape !== null && (!glyph || width > 0.18 || height > 0.18 ||
      typeof shape !== 'string' || !/^[01]{576}$/.test(shape) || !shape.includes('1'))) {
    fail('invalid-argument', 'Lernbeispiele dürfen nur ein einzeln bestätigtes Satzzeichen enthalten.');
  }
  if (!isHash(page?.correctedHash) || data.pageHash !== page.correctedHash) {
    fail('aborted', 'Die Scanansicht hat sich geändert. Bitte den Ausschnitt erneut markieren.');
  }
  return {version: 1, area: {x, y, width, height}, pageHash: page.correctedHash, issue: data.issue, glyph, shape};
}

function isMemoryAction(action) {
  return ['ocrObserve', 'ocrForget', 'ocrExamples'].includes(action);
}

async function rememberInScan({
  action, tx, root, state, data, capture, version, actor, timestamp, identifier,
}) {
  const observations = root.collection('ocrObservations');
  if (action === 'ocrExamples') {
    const current = await tx.get(observations.orderBy('confirmedAt', 'desc').limit(100));
    return {
      observations: current.docs.map(doc => {
        const {id, area, pageHash, captureId, revision, issue, glyph, shape} = doc.data();
        return {id, area, pageHash, captureId, revision, issue, glyph, ...(shape ? {shape} : {})};
      }),
    };
  }
  if (action === 'ocrForget') {
    const id = identifier(data.observationId);
    if (!isHash(id)) fail('invalid-argument', 'Der Lesebefund ist ungültig.');
    tx.delete(observations.doc(id));
    return {deleted: true};
  }
  if (data.confirmed !== true || !state?.confirmedRevision || data.revision !== state.confirmedRevision) {
    fail('failed-precondition', 'Bitte die aktuelle Abschrift und den Lesebefund bestätigen.');
  }
  const captureId = identifier(data.captureId);
  if (!state.pages.includes(captureId)) fail('permission-denied', 'Diese Seite gehört nicht zur aktuellen Arbeit.');
  const [source, confirmation] = await Promise.all([
    tx.get(capture(captureId)), tx.get(version(state.confirmedRevision)),
  ]);
  if (!confirmation.data()?.pageOrder?.includes(captureId)) {
    fail('failed-precondition', 'Die Seite gehört nicht zur bestätigten Fassung.');
  }
  const item = observation(data, source.data());
  const id = sha([captureId, state.confirmedRevision, item]);
  const ref = observations.doc(id);
  if (!(await tx.get(ref)).exists) {
    const count = await tx.get(observations.limit(100));
    if (count.size >= 100) fail('resource-exhausted', 'Für diese Arbeit sind bereits 100 Lesebefunde gespeichert.');
    tx.create(ref, {...item, id, revision: state.confirmedRevision, captureId, ownerId: actor, confirmedAt: timestamp()});
  }
  return {observationId: id};
}

module.exports = {isMemoryAction, rememberInScan};
