'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createHash } = require('node:crypto');
const path = require('node:path');
const serviceRoot = process.env.OCR_COMPOSED_CALLABLE_ROOT;
const hash = input => createHash('sha256').update(input).digest('hex');
const projectId = 'gradecrew-staging-2026';

test('composed scan callable saves, reloads and removes a teacher-bound mark', {
  skip: serviceRoot ? false : 'Set OCR_COMPOSED_CALLABLE_ROOT to the unzipped, composed archive.',
}, async () => {
  process.env.GRADECREW_SCAN_SYNTHETIC_QUIZZES = 'FIXTURE';
  const { executeScan } = require(path.join(serviceRoot, 'lib/scan-service.js'));
  const ids = { quizId: 'FIXTURE', attemptId: 'attempt1', questionId: 'q1' };
  const teacher = 'teacher1';
  const root = 'scanEvidence/' + hash(JSON.stringify(Object.values(ids)));
  const revision = 'revision1', captureId = 'capture1', pageHash = hash('fictional raster');
  const records = new Map([
    ['quizzes/FIXTURE', { ownerId: teacher }],
    ['quizzes/FIXTURE/attempts/attempt1', { ...ids, status: 'submitted' }],
    ['assessmentPrivate/FIXTURE_attempt1', { teacherReviewSnapshot: { questions: [{ id: 'q1', scanMode: 'correct' }] } }],
    ['users/teacher1', { role: 'teacher', status: 'active' }],
    [root, { pages: [captureId], confirmedRevision: revision }],
    [root + '/captures/' + captureId, { correctedHash: pageHash }],
    [root + '/confirmations/' + revision, { pageOrder: [captureId], text: 'IM GARTEN' }],
  ]);
  const ref = key => ({
    key,
    collection: name => ({
      doc: id => ref(key + '/' + name + '/' + id),
      limit: () => ({ prefix: key + '/' + name + '/' }),
      orderBy: () => ({ limit: () => ({ prefix: key + '/' + name + '/' }) }),
    }),
  });
  const doc = value => ({ exists: value !== undefined, data: () => value });
  const tx = {
    get: async target => {
      if (!target.prefix) return doc(records.get(target.key));
      const docs = [...records].filter(([key]) => key.startsWith(target.prefix)).map(([,value]) => doc(value));
      return {docs, size:docs.length};
    },
    create: (ref, value) => { assert.ok(!records.has(ref.key)); records.set(ref.key, value); },
    delete: ref => records.delete(ref.key),
  };
  const run = (action, data = {}, uid = teacher) => executeScan({
    auth: uid ? { uid } : undefined,
    data: { action, ...ids, ...data },
  }, { db: { doc: ref, runTransaction: fn => fn(tx) }, projectId, timestamp: () => 1 });
  const sample = { captureId, revision, pageHash, confirmed: true, glyph: ',', issue: 'punctuation',
    area: { x: .1, y: .2, width: .02, height: .05 } };
  await assert.rejects(run('ocrObserve', sample, null), { code: 'unauthenticated' });
  await assert.rejects(run('ocrObserve', sample, 'otherTeacher'), { code: 'permission-denied' });
  await assert.rejects(run('ocrObserve', { ...sample, quizId: 'OTHER' }), { code: 'permission-denied' });
  const saved = await run('ocrObserve', sample);
  const loaded = await run('ocrExamples');
  assert.equal(loaded.observations[0].id, saved.observationId);
  assert.equal(loaded.observations[0].glyph, ',');
  assert.equal(records.get(root + '/confirmations/' + revision).text, 'IM GARTEN');
  await run('ocrForget', saved);
  assert.deepEqual((await run('ocrExamples')).observations, []);
});
