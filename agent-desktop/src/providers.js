'use strict';
// Doua protocoale acopera toti furnizorii: Anthropic (nativ) si "compatibil OpenAI"
// (OpenAI, Gemini, Ollama, OpenRouter, Mistral, DeepSeek etc.).

const PRESETS = {
  anthropic: { name: 'Claude (Anthropic)', kind: 'anthropic', baseUrl: 'https://api.anthropic.com/v1', needsKey: true },
  openai: { name: 'GPT (OpenAI)', kind: 'openai', baseUrl: 'https://api.openai.com/v1', needsKey: true },
  gemini: { name: 'Gemini (Google)', kind: 'openai', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', needsKey: true },
  openrouter: { name: 'OpenRouter', kind: 'openai', baseUrl: 'https://openrouter.ai/api/v1', needsKey: true },
  ollama: { name: 'Ollama (local)', kind: 'openai', baseUrl: 'http://localhost:11434/v1', needsKey: false },
  custom: { name: 'Alt furnizor compatibil OpenAI', kind: 'openai', baseUrl: '', needsKey: false },
};

const sleep = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) return reject(signal.reason);
  const onAbort = () => { clearTimeout(t); reject(signal.reason); };
  const t = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve(); }, ms);
  signal?.addEventListener('abort', onAbort, { once: true });
});

async function request(url, { method = 'GET', headers, body, signal, retryDelay = 2000 }) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      body: body && JSON.stringify(body),
      signal,
    });
    if (res.ok) return res.json();
    const text = await res.text();
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      await sleep(retryDelay * 2 ** attempt, signal);
      continue;
    }
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 500)}`);
  }
}

function endpoint(cfg) {
  const base = (cfg.baseUrl || PRESETS[cfg.id]?.baseUrl || '').replace(/\/+$/, '');
  if (!base) throw new Error('Furnizorul nu are adresa (URL) configurata.');
  const kind = PRESETS[cfg.id]?.kind || 'openai';
  const headers = kind === 'anthropic'
    ? { 'x-api-key': cfg.apiKey || '', 'anthropic-version': '2023-06-01' }
    : cfg.apiKey ? { authorization: `Bearer ${cfg.apiKey}` } : {};
  return { base, kind, headers };
}

async function listModels(cfg, { signal } = {}) {
  const { base, kind, headers } = endpoint(cfg);
  const json = await request(`${base}/models${kind === 'anthropic' ? '?limit=100' : ''}`, { headers, signal });
  return (json.data || []).map((m) => m.id.replace(/^models\//, '')).sort();
}

/** O conversatie cu unelte. send() intoarce { text, calls }, addResults() trimite rezultatele. */
function createChat(cfg, model, { system, tools = [], signal, retryDelay }) {
  const { base, kind, headers } = endpoint(cfg);
  const messages = kind === 'openai' ? [{ role: 'system', content: system }] : [];
  const usage = { input: 0, output: 0 };

  async function sendAnthropic() {
    const json = await request(`${base}/messages`, {
      method: 'POST', headers, signal, retryDelay,
      body: {
        model, system, messages, max_tokens: 16000,
        ...(tools.length && { tools: tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters })) }),
      },
    });
    usage.input += json.usage?.input_tokens || 0;
    usage.output += json.usage?.output_tokens || 0;
    messages.push({ role: 'assistant', content: json.content });
    if (json.stop_reason === 'refusal') throw new Error('Modelul a refuzat sarcina.');
    const calls = json.content.filter((b) => b.type === 'tool_use').map((b) => ({ id: b.id, name: b.name, args: b.input }));
    return {
      text: json.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n'),
      calls,
      paused: json.stop_reason === 'pause_turn',
      truncated: json.stop_reason === 'max_tokens',
    };
  }

  async function sendOpenAI() {
    const json = await request(`${base}/chat/completions`, {
      method: 'POST', headers, signal, retryDelay,
      body: {
        model, messages,
        ...(tools.length && { tools: tools.map((t) => ({ type: 'function', function: t })) }),
      },
    });
    usage.input += json.usage?.prompt_tokens || 0;
    usage.output += json.usage?.completion_tokens || 0;
    const choice = json.choices?.[0];
    if (!choice) throw new Error('Raspuns fara continut de la furnizor.');
    messages.push(choice.message); // pastrat integral (Gemini cere campurile suplimentare inapoi)
    const calls = (choice.message.tool_calls || []).map((c) => {
      let args = null;
      try { args = JSON.parse(c.function.arguments || '{}'); } catch { /* semnalat agentului */ }
      return { id: c.id, name: c.function.name, args };
    });
    return { text: choice.message.content || '', calls, truncated: choice.finish_reason === 'length' };
  }

  return {
    usage,
    addUser(text) { messages.push({ role: 'user', content: text }); },
    addResults(results) {
      if (kind === 'anthropic') {
        messages.push({ role: 'user', content: results.map((r) => ({ type: 'tool_result', tool_use_id: r.id, content: r.output, is_error: r.isError })) });
      } else {
        for (const r of results) messages.push({ role: 'tool', tool_call_id: r.id, content: r.output });
      }
    },
    send: kind === 'anthropic' ? sendAnthropic : sendOpenAI,
  };
}

module.exports = { PRESETS, listModels, createChat };
