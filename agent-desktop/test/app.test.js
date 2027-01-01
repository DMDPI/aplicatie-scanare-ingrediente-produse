'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { runTeam, parsePlan } = require('../src/orchestrator');
const { listModels } = require('../src/providers');
const { createTools, resolveInside } = require('../src/tools');
const { startMock } = require('./mock');

const tmp = () => fs.mkdtemp(path.join(os.tmpdir(), 'agenti-'));

test('echipa mixta: plan, agenti in paralel, dependente, sinteza', async () => {
  const mock = await startMock();
  const workspace = await tmp();
  const claude = { id: 'anthropic', apiKey: 'k1', baseUrl: mock.url };
  const gpt = { id: 'openai', apiKey: 'k2', baseUrl: mock.url };
  const events = [];
  let waiting = [];
  // Aprobarile se dau abia cand amandoi agentii asteapta: dovedeste ca ruleaza in paralel.
  const approve = () => new Promise((done) => {
    waiting.push(done);
    if (waiting.length === 2) waiting.forEach((d) => d(true));
  });
  const final = await runTeam({
    task: 'fa doua note', workspace, approve, emit: (e) => events.push(e),
    coordinator: { provider: claude, model: 'c' },
    workers: [{ provider: claude, model: 'c' }, { provider: gpt, model: 'g' }],
  });
  assert.match(final, /Rezultat final/);
  assert.equal(await fs.readFile(path.join(workspace, 'a.txt'), 'utf8'), 'continut a.txt');
  assert.equal(await fs.readFile(path.join(workspace, 'b.txt'), 'utf8'), 'continut b.txt');
  assert.equal(events.filter((e) => e.status === 'done').length, 3);
  const dependent = mock.seen.find((r) => r.body?.messages?.[0]?.content?.startsWith?.('verifica'));
  assert.match(dependent.body.messages[0].content, /Am terminat a\.txt/);
  assert.equal(mock.seen.find((r) => r.url === '/v1/messages').headers['x-api-key'], 'k1');
  assert.equal(mock.seen.find((r) => r.url === '/v1/chat/completions').headers.authorization, 'Bearer k2');
  mock.close();
});

test('lista de modele', async () => {
  const mock = await startMock();
  assert.deepEqual(await listModels({ id: 'gemini', apiKey: 'k', baseUrl: mock.url }), ['model-a', 'model-b']);
  mock.close();
});

test('caile din afara spatiului de lucru sunt refuzate', async () => {
  const root = await tmp();
  const outside = await tmp();
  await fs.symlink(outside, path.join(root, 'link'), 'junction');
  await assert.rejects(resolveInside(root, '../x'));
  await assert.rejects(resolveInside(root, outside));
  await assert.rejects(resolveInside(root, 'link/x.txt'));
  await assert.doesNotReject(resolveInside(root, 'nou/x.txt'));
});

test('fara aprobare nu se scrie si nu se ruleaza nimic', async () => {
  const workspace = await tmp();
  const tools = createTools({ workspace, approve: async () => false });
  const write = await tools.run({ id: '1', name: 'write_file', args: { path: 'x.txt', content: 'x' } });
  const cmd = await tools.run({ id: '2', name: 'run_command', args: { command: 'echo x > y.txt' } });
  assert.ok(write.isError && cmd.isError);
  assert.deepEqual(await fs.readdir(workspace), []);
});

test('planul ignora dependentele necunoscute si agentii inexistenti', () => {
  const tasks = parsePlan('```json\n{"tasks":[{"id":"1","title":"a","worker":9,"depends_on":["2"]},{"id":"2","title":"b","depends_on":["1"]}]}\n```', [{}]);
  assert.deepEqual(tasks.map((t) => t.dependsOn), [[], ['1']]);
  assert.equal(tasks[0].worker, 0);
});

test('verificatorul respinge, agentul corecteaza, apoi e aprobat', async () => {
  const mock = await startMock();
  const who = { provider: { id: 'openai', baseUrl: mock.url }, model: 'm' };
  const events = [];
  await runTeam({
    task: 'note', workspace: await tmp(), approve: async () => true, emit: (e) => events.push(e),
    coordinator: who, workers: [who], reviewer: who,
  });
  const reviews = events.filter((e) => e.type === 'review');
  assert.equal(reviews.filter((r) => !r.approved).length, 1);
  assert.equal(reviews.filter((r) => r.approved).length, 3);
  assert.equal(events.filter((e) => e.status === 'done').length, 3);
  mock.close();
});

test('verificatorul nu poate scrie fisiere', async () => {
  const workspace = await tmp();
  const tools = createTools({ workspace, approve: async () => true, allowed: ['read_file'] });
  assert.ok((await tools.run({ id: '1', name: 'write_file', args: { path: 'x', content: 'x' } })).isError);
  assert.deepEqual(await fs.readdir(workspace), []);
});
