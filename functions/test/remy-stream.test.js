"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const OpenAI = require("openai");
const { createStructuredResponse } = require("../lib/remy-profile");
const { requestStructured } = require("../lib/structured-response");
const schema = "testify_test_v2";
const params = { model: "gpt-6.3-astra", store: false, reasoning: { effort: "max" }, input: "synthetic" };
const start = { type: "response.created", sequence_number: 0, response: { object: "response", id: "fake", status: "in_progress", output: [] } };
const done = {
  type: "response.completed", sequence_number: 1,
  response: { object: "response", id: "fake", status: "completed", output: [
    { type: "message", id: "fake-msg", role: "assistant", content: [{ type: "output_text", text: '{"title":"Test"}', annotations: [] }] }
  ], usage: { input_tokens: 80, output_tokens: 12, total_tokens: 92 } }
};

function mock(events, calls) {
  return new OpenAI({ apiKey: "test-placeholder", fetch: async (_url, init) => {
    calls.push(JSON.parse(init.body));
    const sse = events.map(e => "event: " + e.type + "\ndata: " + JSON.stringify(e) + "\n\n").join("");
    return new globalThis.Response(sse, { headers: { "content-type": "text/event-stream" } });
  } });
}
const run = (client, limit = Date.now() + 1800000) => requestStructured(
  p => createStructuredResponse(client, p, schema, limit, "processAiTestJob"), params
);

test("real SDK consumes a simulated stream once and retains output and usage", async () => {
  const calls = [];
  const result = await run(mock([start, done], calls));
  assert.deepEqual(calls, [{ ...params, stream: true }]);
  const {providerRequests, ...tokens} = result.usage;
  assert.equal(providerRequests.length, 1);
  assert.equal(providerRequests[0].responseId, "fake");
  assert.deepEqual(result.data, { title: "Test" });
  assert.deepEqual(tokens, done.response.usage);
});
test("no partial output, automatic retry or new block after deadline", async () => {
  const calls = [];
  const client = mock([start], calls);
  await assert.rejects(run(client), /before terminal/);
  await assert.rejects(run(client, Date.now() + 1000), { code: "deadline-exceeded" });
  assert.equal(calls.length, 1);
});
test("a refusal remains terminal", async () => {
  const calls = [];
  const refusal = { ...done, response: { ...done.response, output: [{ type: "message", id: "fake-msg", content: [{type: "refusal", refusal: "declined"}] }] } };
  await assert.rejects(run(mock([start, refusal], calls)), err => err.details?.reason === "refusal");
  assert.equal(calls.length, 1);
});
test("only the initial background draft streams and it shares the queue deadline", async () => {
  const ordinary = { responses: { create: async (p, o) => { assert.deepEqual(o, {timeout: 180000,maxRetries: 2}); return p; } } };
  assert.equal(await createStructuredResponse(ordinary, params, schema, 0, "generateTest"), params);
  assert.equal(await createStructuredResponse(ordinary, params, "testify_quality_review_v3", 0, "processAiTestJob"), params);
  let options;
  const fake = { responses: {stream: (_p,o) => {
    options=o;
    return { on() {}, async finalResponse() { return { ...done.response, output_text: "{}" }; } };
  }}};
  await run(fake, Date.now()+900000);
  assert.equal(options.maxRetries, 0);
  assert.ok(options.timeout<=885000 && options.timeout>880000);
  assert.ok(options.signal && !options.signal.aborted);
});
