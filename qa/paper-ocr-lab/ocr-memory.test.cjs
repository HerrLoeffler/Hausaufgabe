'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {box, hints, match, align, fingerprint} = require('./web/ocr-memory');
const comma = '1'.repeat(60) + '0'.repeat(516);
const point = '0'.repeat(160) + '1'.repeat(60) + '0'.repeat(356);
const sample = (shape, glyph, pageHash, issue = 'punctuation') => ({shape, glyph, pageHash, issue});

test('same-page observations do not let the system grade its own shape', () => {
  const cases = [sample(comma, ',', 'a'), sample(comma, ',', 'b'), sample(point, '.', 'c')];
  assert.equal(match(comma, cases, 'other'), ',');
  assert.equal(match(comma, cases, 'a'), null);
  assert.equal(match(comma, cases.slice(0, 2), 'other'), null);
  assert.equal(match(comma, [...cases, sample(comma, '.', 'x')], 'other'), null);
});

test('a white crop yields no training vector and ink creates a bounded shape', () => {
  const source = pixel => ({
    width: 40, height: 40,
    getContext: () => ({ getImageData: () => ({
      data: Uint8ClampedArray.from({ length: 40*40*4 }, (_, i) =>
        i % 4 === 3 ? 255 : pixel(Math.floor(i / 4)) ? 0 : 255)
    }) })
  });
  assert.equal(fingerprint(source(() => false)), null);
  const mark = fingerprint(source(i => i % 40 >= 15 && i % 40 <= 20 && i >= 400 && i < 1000));
  assert.match(mark, /^[01]{576}$/);
  assert.ok(mark.includes('1') && mark.includes('0'));
});

test('repeated issue tags count independent page hashes', () => {
  const records = [
    { pageHash: 'a', issue: 'faint' }, { pageHash: 'a', issue: 'faint' },
    { pageHash: 'b', issue: 'faint' }, { pageHash: 'c', issue: 'margin' },
  ];
  assert.deepEqual(hints(records), [{label:'Blasse Schrift', pages:2}]);
});

test('alignment keeps omitted lines and original punctuation', () => {
  const at = (text, y) => ({text, box: {x:.1,y,width:.8,height:.05}});
  const paired = align([at('weis,',.1), at('allein',.4)], [at('weiß.',.11)]);
  assert.equal(paired.length,2);
  assert.equal(paired[0].azure.text,'weis,');
  assert.equal(paired[0].google.text,'weiß.');
  assert.equal(paired[1].google,null);
  assert.deepEqual(box({x:.9,y:.8},{x:.7,y:.4}),{x:.7,y:.4,width:.20000000000000007,height:.4});
  assert.equal(box({x:-1,y:0},{x:1,y:1}),null);
});
