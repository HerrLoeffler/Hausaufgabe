import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {strict as assert} from 'node:assert';

const bases = {
  'secure-student.js': '982069dc5d922077759284ec4c1029b24504522c60664767727b8b1a2c90063a',
  'secure-deadline-guard.js': '83b6f0871d4577186deae242ecad04a79bd0ece5ba55ce660a3de9d38babbd69'
};

export function buildSecure(secureDir, out) {
  function source(file) {
    const bytes = readFileSync(join(secureDir,file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),bases[file], 'Recheck active staging source ' + file);
    return bytes.toString();
  }
  let student = source('secure-student.js');
  const changes = [
    ['image.alt = question.image.alt ||', 'image.alt = originalAltText(question) ||'],
    ['mountMathAnswerTools(section);\n  return section;',
     'mountMathAnswerTools(section);\n  finishNativeStudentLayout(section,question);\n  if (question.image?.src) void mountOriginalView(section,question);\n  return section;'],
    ['formatMathText(question.text || "Aufgabe")','formatMathText(learnerPrompt(question) || "Aufgabe")'],
    ['if (question.type === "visual") mountVisualQuestion(section, question);',
     'if (question.type === "visual") { mountVisualQuestion(section, question); mountWorkingNote(section, question); }'],
    ['} else if (question.type === "text") {\n    const input = document.createElement("textarea");',
     '} else if (question.type === "text" && !mountAnswerFields(section, question)) {\n    const input = document.createElement("textarea");'],
    ['if (question.type === "visual") return collectVisualAnswer(section);',
     'if (question.type === "text") { const answer = answerFieldsValue(section); if (answer !== undefined) return answer; }\n  if (question.type === "visual") return collectVisualAnswer(section);'],
    ['function answerIsComplete(question, value) {',
     'function answerIsComplete(question, value) {\n  const complete = answerFieldsComplete(question, value); if (complete !== undefined) return complete;'],
    ['const field = (section.querySelector("textarea.secureEssayInput") || section.querySelector("textarea,input,select"));',
     'if (question.type === "text" && restoreAnswerFields(section, value)) { mountMathAnswerTools(section); continue; }\n      const field = (section.querySelector("textarea.secureEssayInput") || section.querySelector("textarea,input,select"));']
  ];
  for (const [needle, patch] of changes) {
    assert.equal(student.split(needle).length,2,needle);
    student = student.replace(needle,patch);
  }
  student = "import {mountOriginalView, originalAltText, learnerPrompt, finishNativeStudentLayout, mountWorkingNote, mountAnswerFields, answerFieldsValue, answerFieldsComplete, restoreAnswerFields} from './paper-check.mjs';\n" + student;
  let guard = source('secure-deadline-guard.js');
  const needle = '  const type = section?.dataset.type || "";';
  assert.equal(guard.split(needle).length,2);
  guard = "import {answerFieldsValue} from './paper-check.mjs';\nimport {collectVisualAnswer} from './visual-tasks.mjs';\n" + guard.replace(needle, needle +
    '\n  if (type === "text") { const answer = answerFieldsValue(section); if (answer !== undefined) return answer; }' +
    '\n  if (type === "visual") return collectVisualAnswer(section);');
  mkdirSync(out,{recursive:true});
  writeFileSync(join(out,'secure-student.js'),student);
  writeFileSync(join(out,'secure-deadline-guard.js'),guard);
}
