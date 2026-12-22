// natively-litellm-proxy — OpenAI-compatible LiteLLM proxy plugin (PR-8).
//
// Runs inside the extension host utilityProcess, so it implements the
// `LlmProvider` capability (electron/services/extensions/types.ts):
//   init(ctx) -> complete(messages, {model, signal}) -> string -> dispose()
//
// LiteLLM proxies expose ${baseUrl}/chat/completions and pass model names
// through to the upstream provider unchanged; an api key in config is sent as
// `authorization: Bearer <key>` when present. The fetch goes through the
// sandboxed global fetch(), which the permission broker proxies to main.
// Only complete() — no streaming (one reply per call, see types.ts).

const DEFAULT_BASE_URL = 'http://127.0.0.1:4000/v1';
const DEFAULT_MODEL = 'gpt-4o-mini';

function readConfig(ctx) {
  const c = (ctx && ctx.config) || {};
  const baseUrl = typeof c.baseUrl === 'string' && c.baseUrl.trim() ? c.baseUrl.trim().replace(/\/+$/, '') : DEFAULT_BASE_URL;
  const apiKey = typeof c.apiKey === 'string' && c.apiKey.trim() ? c.apiKey.trim() : '';
  const models = Array.isArray(c.models) ? c.models.filter((m) => typeof m === 'string' && m.trim()) : [];
  return { baseUrl, apiKey, models };
}

export default class LitellmProxy {
  constructor() {
    this.id = 'litellm-proxy';
    this.name = 'LiteLLM Proxy';
    this.ctx = null;
    this.config = readConfig(null);
  }

  async init(ctx) {
    this.ctx = ctx;
    this.config = readConfig(ctx);
    ctx?.logger?.info('litellm-proxy initialised', { baseUrl: this.config.baseUrl, key: !!this.config.apiKey });
  }

  async complete(messages, opts) {
    if (this.config.models.length === 0 && !opts?.model) {
      throw new Error('[litellm-proxy] no model configured and none supplied by the caller');
    }
    // LiteLLM passes model names straight through to the upstream provider.
    const model = opts?.model ?? this.config.models[0] ?? DEFAULT_MODEL;

    const url = `${this.config.baseUrl}/chat/completions`;
    const headers = { 'content-type': 'application/json' };
    if (this.config.apiKey) headers.authorization = `Bearer ${this.config.apiKey}`;

    const response = await fetch(url, {
      method: 'POST',      headers,
      body: JSON.stringify({ model, messages }),
      signal: opts?.signal,
    });

    if (!response.ok) {
      throw new Error(`[litellm-proxy] ${url} responded ${response.status}`);
    }

    const payload = await response.json();
    const text = payload?.choices?.[0]?.message?.content;
    if (typeof text !== 'string') {
      throw new Error('[litellm-proxy] response carried no choices[0].message.content');
    }
    return text;
  }

  async dispose() {
    this.ctx = null;
  }
}
