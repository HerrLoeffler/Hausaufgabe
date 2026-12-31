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
module.exports = { model, configure, recordTokens };
