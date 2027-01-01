'use strict';
const http = require('node:http');

// Server fals care imita cele doua protocoale; nu consuma credit real.
function startMock() {
  const seen = [];
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      const body = raw ? JSON.parse(raw) : null;
      seen.push({ url: req.url, headers: req.headers, body });
      const reply = (json, status = 200) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(json)); };
      if (req.url.startsWith('/v1/models')) return reply({ data: [{ id: 'model-a' }, { id: 'models/model-b' }] });

      const anthropic = req.url === '/v1/messages';
      const first = body.messages.find((m) => m.role === 'user').content;
      const hasResult = anthropic
        ? body.messages.some((m) => Array.isArray(m.content) && m.content.some((b) => b.type === 'tool_result'))
        : body.messages.some((m) => m.role === 'tool');
      const text = (t) => (anthropic
        ? { content: [{ type: 'text', text: t }], stop_reason: 'end_turn' }
        : { choices: [{ message: { role: 'assistant', content: t }, finish_reason: 'stop' }] });

      if (first.startsWith('Imparte sarcina')) {
        return reply(text(JSON.stringify({ tasks: [
          { id: '1', title: 'Scrie nota A', instructions: 'scrie a.txt', worker: 0 },
          { id: '2', title: 'Scrie nota B', instructions: 'scrie b.txt', worker: 1 },
          { id: '3', title: 'Verifica notele', instructions: 'verifica', worker: 0, depends_on: ['1', '2'] },
        ] })));
      }
      if (first.startsWith('Cerinta:')) {
        // Respinge prima varianta a lui a.txt, apoi aproba; pe "niciodata" il respinge mereu.
        const reject = first.includes('niciodata') || (first.includes('a.txt') && !seen.rejected);
        if (reject) seen.rejected = true;
        return reply(text(reject ? 'Lipseste ceva.\nVERDICT: RESPINS' : 'E bine.\nVERDICT: APROBAT'));
      }
      if (first.startsWith('Sarcina:')) return reply(text('Rezultat final: notele au fost procesate.'));
      const file = /scrie (\w\.txt)/.exec(first)?.[1];
      if (file && !hasResult) {
        const args = { path: file, content: `continut ${file}` };
        return reply(anthropic
          ? { content: [{ type: 'tool_use', id: 't1', name: 'write_file', input: args }], stop_reason: 'tool_use' }
          : { choices: [{ message: { role: 'assistant', content: null, tool_calls: [{ id: 't1', type: 'function', function: { name: 'write_file', arguments: JSON.stringify(args) } }] }, finish_reason: 'tool_calls' }] });
      }
      return reply(text(file ? `Am terminat ${file}.` : 'Verificat.'));
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}/v1`, seen, close: () => server.close() })));
}

module.exports = { startMock };
