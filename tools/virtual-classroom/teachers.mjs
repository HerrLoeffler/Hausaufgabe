import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createDecisionService, decisionState } from '../../functions/lib/wilma/decision.mjs';
import { decisionQuestionSnapshot } from '../../functions/lib/wilma/decision-state.mjs';
import { contextFixture } from '../school-export-context-fixture.mjs';
import { buildSchoolClassPackage } from '../../school-class-export.mjs';

const require = createRequire(import.meta.url);
const { readTeacherReviewSnapshot } = require('../../assessment-functions/lib/teacher-review-snapshot.js');
const PDFLib = require('../../assets/vendor/pdf-lib-1.17.1.min.js');
const JSZip = require('../../assets/vendor/jszip-3.10.1.min.js');
const hash = text => createHash('sha256').update(text).digest('hex');

// Exercise the actual decision and export cores on isolated copies. Identity,
// persistence and the context endpoint are local fixtures, never live accounts.
export async function checkTeachers({ f, submissions }) {
  assert.equal(submissions.length, 30);
  const { quizId } = f;
  const owner = 'owner', other = 'secondTeacher';
  const copies = structuredClone(submissions).map(s => ({ ...s, id: s.attemptId }));
  const rows = new Map(copies.map(s => [s.id, s]));
  assert.equal(rows.size, 30);
  const ops = new Map();
  const originals = new Map(copies.map(s => {
    const snapshot = f.docs.get('assessmentPrivate/' + quizId + '_' + s.id)?.teacherReviewSnapshot;
    return [s.id, readTeacherReviewSnapshot(snapshot, { quizId, attemptId:s.id, sessionRunId:s.sessionRunId })];
  }));
  const decide = createDecisionService({
    projectId: 'gradecrew-staging-2026', now: () => f.now + 60000,
    transact: async fn => {
      let patch, operation;
      const result = await fn({
        getQuiz: async () => ({ ownerId: owner }),
        getProfile: async () => ({ role:'teacher', status:'active' }),
        getSubmission: async (_, id) => structuredClone(rows.get(id)),
        getQuestions: async (_, id) => structuredClone(originals.get(id)),
        getOperation: async id => ops.get(id),
        writeSubmission: (_, id, values) => { patch = [id, values]; },
        createOperation: (key, value) => { operation = [key, value]; }
      });
      if (operation) { assert.ok(!ops.has(operation[0])); ops.set(...operation); }
      if (patch) Object.assign(rows.get(patch[0]), patch[1]);
      return result;
    }
  });
  const selected = [];
  let count = 0;
  for (const s of copies) {
    const qs = originals.get(s.id);
    const marks = [s.status, s.totalPoints, s.maxPoints, s.percent, s.grade];
    const expectedQuestions = Object.fromEntries(qs.map(q => [q.id, hash(decisionQuestionSnapshot(q))]));
    const work = contextFixture();
    work.ctx.quiz.id = quizId;
    work.ctx.submissions = [s];
    work.questions.splice(0, work.questions.length, ...qs);
    const request = { action:'export', quizId, submissionIds:[s.id] };
    work.ctx.actor = other;
    await assert.rejects(work.run(request), /Nur eigene Tests/);
    assert.equal(work.calls, 0);
    work.ctx.actor = owner;
    await assert.rejects(work.run(request), /noch nicht endgültig bestätigt/);
    // A synthetic teacher confirms the existing marks. This is not an AI evaluation.
    for (const q of qs) {
      const row = s.grading[q.id];
      const data = {
        quizId, submissionId:s.id, questionId:q.id, operationId:'offline_confirm_' + (++count),
        expectedQuestions, expectedState:decisionState(s),
        decision:{status:'confirmed', points:row.awardedPoints ?? row.autoPoints}
      };
      await assert.rejects(decide({ uid:other, data }), {httpStatus:403});
      const result = await decide({ uid:owner, data });
      const replay = await decide({ uid:owner, data });
      assert.equal(replay.replayed, true);
      assert.equal(result.revision, replay.revision);
      assert.equal(ops.size, count);
    }
    assert.deepEqual([s.status, s.totalPoints, s.maxPoints, s.percent, s.grade], marks, 'Bewertung bei Bestätigung verändert');
    const { records } = await work.run(request);
    assert.equal(records.length, 1);
    selected.push(records[0]);
  }
  const pack = await buildSchoolClassPackage(selected, { PDFLib, JSZip, now:() => f.now + 120000 });
  assert.equal(pack.receipt.valid, true);
  assert.equal(pack.receipt.checkedWorks, 30);
  const outer = await JSZip.loadAsync(pack.bytes);
  const summary = JSON.parse(await outer.file('class-results.json').async('string'));
  assert.equal(summary.works.length, 30);
  assert.equal(new Set(summary.works.map(row => row.submissionId)).size, 30);
  for (const item of summary.works) {
    const s = rows.get(item.submissionId);
    for (const key of ['studentName','grade','totalPoints','maxPoints','percent']) assert.ok(item[key] === s[key], key);
    const inner = await JSZip.loadAsync(await outer.file(item.packagePath).async('uint8array'));
    const record = JSON.parse(await inner.file('work.json').async('string'));
    assert.equal(record.submission.id, s.id);
    assert.ok(JSON.stringify(record.submission.answers) === JSON.stringify(s.answers), 'Antworten im Export');
    const pdf = await PDFLib.PDFDocument.load(await inner.file('work.pdf').async('uint8array'));
    assert.ok(pdf.getPageCount() >= 1);
  }
  return { lehrkraefte:2, bestaetigungen:count, wiederholungenOhneDoppelschreiben:count,
    fremdeBewertungenAbgewiesen:count, fremdeExporteAbgewiesen:30,
    unbestaetigteExporteAbgewiesen:30, klassenmappen:1, geoeffnetePDFs:30 };
}
