"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");

function run(target, effort) {
  const script = `
    const { TEXT_MODEL, IMAGE_MODEL, AUDIO_MODEL } = require("./lib/constants");
    const { requestStructured } = require("./lib/structured-response");
    const { recordTokens } = require("./lib/remy-profile");
    const request = { model: TEXT_MODEL, store: false, input: "private", reasoning: { effort: process.argv[1] } };
    let calls = 0;
    requestStructured(async params => {
      console.log(JSON.stringify([params.model, params.reasoning.effort, params.store, IMAGE_MODEL, AUDIO_MODEL]));
      return { id:"private", output_text: ++calls === 1 ? "" : '{"content":"private"}',
        usage:{ input_tokens:40, input_tokens_details:{cached_tokens:30, cache_write_tokens:6}, output_tokens:25, output_tokens_details:{reasoning_tokens:20} } };
    }, request).then(() => recordTokens({model:IMAGE_MODEL},{usage:{input_tokens:4,output_tokens:5}, data:"private"}));
  `;
  const result = execFileSync(process.execPath, ["-e", script, effort], {
    cwd: path.dirname(require.resolve("..")), env: { ...process.env, FUNCTION_TARGET: target }, encoding: "utf8"
  });
  assert.doesNotMatch(result, /private/);
  return result.trim().split("\n").map(line => JSON.parse(line));
}

for (const target of ["generateTest", "prepareQuickRemy", "processAiTestJob"]) {
  test(target + " uses Astra Max for generation, image review and bounded retry", () => {
    for (const effort of ["medium", "low"]) {
      const expected = ["gpt-6.3-astra", "max", false, "gpt-image-2", "gpt-4o-mini-tts"];
      const receipt = { event: "remy_token_usage_v1", model: expected[0], effort: "max", input: 40, output: 25, cached: 30, written: 6, reasoning: 20 };
      assert.deepEqual(run(target, effort), [expected, receipt, expected, receipt,
        { event: receipt.event, model: expected[3], effort: null, input: 4, cached: 0, output: 5, reasoning: 0 }]);
    }
  });
}
test("other handlers and unbound modules keep their own model, effort and logging", () => {
  for (const target of ["", "generateQuestion", "reviseWholeTest", "crewAssistant", "generateQuestionImage", "generateTestOther"]) {
    const expected = ["gpt-5.6-luna", "low", false, "gpt-image-2", "gpt-4o-mini-tts"];
    assert.deepEqual(run(target, "low"), [expected, expected]);
  }
});

test("allow one long draft request only in the 30-minute background worker", () => {
  const { responseOptions } = require("../lib/remy-profile");
  const regular = { timeout: 180000, maxRetries: 2 };
  assert.deepEqual(responseOptions("testify_test_v2", "processAiTestJob"), { timeout: 1800000, maxRetries: 0 });
  for (const target of ["generateTest", "prepareQuickRemy", "regenerateQuestion", ""]) {
    assert.deepEqual(responseOptions("testify_test_v2", target), regular);
  }
  for (const name of ["testify_quality_review_v3", "testify_question_v1", "testify_test_repair_v2"]) {
    assert.deepEqual(responseOptions(name, "processAiTestJob"), regular);
  }
});
