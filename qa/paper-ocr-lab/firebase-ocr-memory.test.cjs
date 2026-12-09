'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {isMemoryAction, rememberInScan} = require('../../assessment-functions/lib/scan-ocr-memory');

function fixture() {
  const rows = new Map();
  const hash = 'a'.repeat(64);
  const ref = id => ({id});
  const read = value => ({data: () => value, exists: value !== undefined});
  const scan = {
    root: {collection: () => ({ doc: ref, orderBy: () => ({limit: () => ({query:true})}), limit: () => ({query:true}) })},
    state: {confirmedRevision:'revision1',pages:['page1']},
    data: {confirmed:true,revision:'revision1',captureId:'page1',pageHash:hash,area:{x:.3,y:.1,width:.03,height:.08},issue:'punctuation',glyph:',',shape:'0'.repeat(575)+'1'},
    capture: () => ref('capture1'),
    version: () => ref('confirmation1'),
    actor: 'fictional-owner',
    timestamp: () => 123,
    identifier: value => value,
    tx: {
      get: async target => {
        if (target.query) return {size:rows.size,docs:[...rows.values()].map(read)};
        if (target.id === 'capture1') return read({correctedHash:hash});
        if (target.id === 'confirmation1') return read({pageOrder:['page1']});
        return read(rows.get(target.id));
      },
      create(ref, row) { assert.ok(!rows.has(ref.id)); rows.set(ref.id,row); },
      delete(ref) { rows.delete(ref.id); },
    },
  };
  return {scan, rows};
}

test('round trip preserves confirmed glyph and case revision without copying the PDF or text', async () => {
  const {scan,rows}=fixture();
  assert.ok(isMemoryAction('ocrObserve') && !isMemoryAction('confirm'));
  const save = await rememberInScan({...scan,action:'ocrObserve'});
  assert.deepEqual(await rememberInScan({...scan,action:'ocrObserve'}),save);
  assert.equal(rows.size,1);
  const loaded = await rememberInScan({...scan,action:'ocrExamples'});
  assert.equal(loaded.observations[0].glyph,',');
  assert.equal(loaded.observations[0].revision,'revision1');
  assert.ok(!Object.hasOwn(loaded.observations[0], 'ownerId'));
  await rememberInScan({...scan,action:'ocrForget',data:{observationId:save.observationId}});
  assert.equal(rows.size,0);
});

test('a mismatched raster, old revision, and oversized training crop are rejected', async () => {
  const {scan}=fixture();
  const save = data => rememberInScan({...scan,action:'ocrObserve',data:{...scan.data,...data}});
  await assert.rejects(save({pageHash:'b'.repeat(64)}), {code:'aborted'});
  await assert.rejects(save({revision:'older'}), {code:'failed-precondition'});
  await assert.rejects(save({confirmed:false}), {code:'failed-precondition'});
  await assert.rejects(save({captureId:'unrelated'}), {code:'permission-denied'});
  await assert.rejects(save({area:{x:.1,y:.1,width:.4,height:.3}}), {code:'invalid-argument'});
});
