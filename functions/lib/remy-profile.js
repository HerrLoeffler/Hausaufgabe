"use strict";

// Gen 2 sets FUNCTION_TARGET per deployed handler. Never take the model or
// reasoning level from an incoming job, prompt or callable parameter.
const active = ["processAiTestJob", "generateTest", "prepareQuickRemy"].includes(process.env.FUNCTION_TARGET);
const model = active ? "gpt-6.3-astra" : "gpt-5.6-luna";
function configure(request) {
  if (!active || request.model !== model) return request;
  return { ...request, reasoning: { ...request.reasoning, effort: "max" } };
}

// One receipt per provider response, including a rejected draft or image.
// Do not log prompts, outputs, provider IDs, account data or media.
function recordTokens(request, response) {
  if (!active || !response?.usage) return;
  const usage = response.usage;
  const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  console.info(JSON.stringify({
    event: "remy_token_usage_v1",
    model: request.model,
    effort: request.reasoning?.effort || null,
    input: count(usage.input_tokens),
    cached: count(usage.input_tokens_details?.cached_tokens),
    ...(Number.isSafeInteger(usage.input_tokens_details?.cache_write_tokens)
      ? { written: count(usage.input_tokens_details.cache_write_tokens) } : {}),
    output: count(usage.output_tokens),
    reasoning: count(usage.output_tokens_details?.reasoning_tokens)
  }));
}
// Keep the initial background draft on one connection. Streaming lets the
// server send headers immediately. No partial content reaches the parser.
function responseOptions(schemaName, target = process.env.FUNCTION_TARGET) {
  if (target === "processAiTestJob" && schemaName === "testify_test_v2") {
    return { timeout: 1800000, maxRetries: 0 };
  }
  return { timeout: 180000, maxRetries: 2 };
}

async function createStructuredResponse(client, params, schemaName, deadline, target = process.env.FUNCTION_TARGET) {
  const options = responseOptions(schemaName, target);
  if (target !== "processAiTestJob" || schemaName !== "testify_test_v2") {
    return client.responses.create(params, options);
  }
  const start = Date.now();
  // Share the job deadline across blocks, leaving a short window to save errors.
  const remaining = Math.min(options.timeout, deadline - start - 15000);
  if (!(remaining > 0)) throw Object.assign(new Error("Draft deadline reached"), { code: "deadline-exceeded" });
  const signal = globalThis.AbortSignal.timeout(remaining);
  let connected = false;
  try {
    const stream = client.responses.stream(params, { ...options, timeout: remaining, signal });
    stream.on("response.created", () => { connected = true; });
    const final = await stream.finalResponse();
    if (!["completed", "failed", "incomplete"].includes(final.status)) {
      throw new Error("Draft stream ended before terminal event");
    }
    console.info(JSON.stringify({ event: "remy_draft_duration", durationMs: Date.now() - start, connected, status: final.status }));
    return final;
  } catch (error) {
    const reason = error?.cause?.cause?.code || error?.cause?.code || error?.code;
    const failure = signal.aborted ? "deadline" : ["UND_ERR_HEADERS_TIMEOUT", "UND_ERR_BODY_TIMEOUT", "ECONNRESET", "ETIMEDOUT"].includes(reason) ? reason : "other";
    console.warn(JSON.stringify({ event: "remy_draft_interrupted", durationMs: Date.now() - start, connected, failure }));
    if (signal.aborted) throw Object.assign(new Error("Draft deadline reached"), { code: "deadline-exceeded" });
    throw error;
  }
}
module.exports = { model, configure, recordTokens, responseOptions, createStructuredResponse };
