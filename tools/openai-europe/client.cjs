'use strict';
// Isolated integration candidate. A release must supply reviewed project-specific
// approvals and bind a separate secret. The SDK's global defaults are never used.
const baseURL = 'https://eu.api.openai.com/v1';
const deny = () => { throw new Error('GradeCrew: EU-Freigabe oder zulässiger KI-Aufruf fehlt.'); };
function checkKeys(object, allowed) {
  if (!object || typeof object !== 'object' || Array.isArray(object) ||
      Object.keys(object).some(key => !allowed.includes(key))) deny();
}

function checkBody(path, body, policy) {
  if (path === '/audio/speech') {
    checkKeys(body, ['model', 'input', 'voice', 'instructions', 'response_format', 'speed']);
    if (!policy.speech?.includes(body.model) || typeof body.input !== 'string' ||
        typeof body.voice !== 'string' || body.response_format !== 'mp3') deny();
    return;
  }
  if (path !== '/responses') deny();
  checkKeys(body, ['model', 'input', 'store', 'max_output_tokens', 'reasoning', 'text', 'service_tier']);
  if (!policy.text.includes(body.model) || body.store !== false ||
      !Array.isArray(body.input) || !body.input.length ||
      ![undefined, 'default'].includes(body.service_tier)) deny();
  for (const msg of body.input) {
    checkKeys(msg, ['role', 'content']);
    if (!['system', 'user'].includes(msg.role)) deny();
    if (typeof msg.content === 'string') continue;
    if (!Array.isArray(msg.content) || !msg.content.length) deny();
    for (const part of msg.content) {
      if (part?.type === 'input_text' && typeof part.text === 'string') {
        checkKeys(part, ['type', 'text']);
      } else {
        checkKeys(part, ['type', 'image_url', 'detail']);
        if (part.type !== 'input_image' || msg.role !== 'user' ||
            !policy.images?.includes(body.model) || typeof part.image_url !== 'string' ||
            !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(part.image_url)) deny();
      }
    }
  }
}

function createEuropeClient({ OpenAI, apiKey, approval, transport = globalThis.fetch }) {
  const p = structuredClone(approval);
  if (!p || p.region !== 'Europe' || p.zdr !== true ||
      typeof p.project !== 'string' || !/^proj_[A-Za-z0-9_-]+$/.test(p.project) ||
      typeof apiKey !== 'string' || !apiKey.trim() ||
      !Array.isArray(p.text) || ![p.text, p.images ?? [], p.speech ?? []].every(
        list => Array.isArray(list) && list.every(m => typeof m === 'string' && m.length))) deny();

  // Validate the final serialized request. Reject redirection even on a retry.
  const sdk = new OpenAI({
    apiKey, baseURL, project: p.project, organization: null, adminAPIKey: null,
    maxRetries: 0, logLevel: 'off',
    fetch: async (url, init) => {
      const headers = new Headers(init.headers);
      if (init.method !== 'POST' || ![baseURL+'/responses', baseURL+'/audio/speech'].includes(String(url)) ||
          headers.get('openai-project') !== p.project || headers.has('openai-organization') ||
          headers.get('authorization') !== 'Bearer '+apiKey || typeof init.body !== 'string') deny();
      checkBody(String(url).slice(baseURL.length), JSON.parse(init.body), p);
      return transport(url, {...init, redirect: 'error'});
    }
  });
  // Expose only the two operations used in this pilot. No caller-supplied
  // headers, transports, regional overrides, tools or persistence options.
  const create = (path, resource) => (body, options = {}) => {
    checkKeys(options, ['timeout', 'maxRetries']);
    const copy = structuredClone(body);
    checkBody(path, copy, p);
    return resource.create(copy, {timeout: options.timeout ?? 120000, maxRetries: 0});
  };
  const client = {
    responses: Object.freeze({create: create('/responses', sdk.responses)}),
    audio: Object.freeze({speech: Object.freeze({create: create('/audio/speech', sdk.audio.speech)})}),
    withOptions(options) {
      checkKeys(options, ['baseURL']);
      if (options.baseURL !== baseURL) deny();
      return client;
    }
  };
  return Object.freeze(client);
}
module.exports = { createEuropeClient };
