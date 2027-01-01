'use strict';
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

let state;
const models = {}; // furnizor -> lista de modele incarcata
const cards = new Map();

const errorText = (err) => err.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

function persist() {
  return window.api.saveTeam({ team: state.team, coordinator: state.coordinator, reviewer: state.reviewer, parallel: state.parallel });
}

function agentEditor(agent, { withRole, onRemove }) {
  const provider = el('select');
  for (const [id, p] of Object.entries(state.presets)) provider.append(el('option', { value: id, textContent: p.name }));
  provider.value = agent.provider;

  const listId = `models-${Math.random().toString(36).slice(2)}`;
  const list = el('datalist', { id: listId });
  const fill = () => list.replaceChildren(...(models[agent.provider] || []).map((m) => el('option', { value: m })));
  const model = el('input', { placeholder: 'Model (alege sau scrie)', value: agent.model || '' });
  model.setAttribute('list', listId);
  model.onfocus = async () => {
    if (models[agent.provider]) return fill();
    try { models[agent.provider] = await window.api.listModels(agent.provider); fill(); } catch { /* se poate scrie manual */ }
  };
  model.onchange = () => { agent.model = model.value.trim(); persist(); };
  provider.onchange = () => { agent.provider = provider.value; agent.model = ''; model.value = ''; list.replaceChildren(); persist(); };

  const box = el('div', {}, provider, model, list);
  if (withRole) {
    const role = el('input', { placeholder: 'Rol (ex: cercetare, cod, AutoCAD)', value: agent.role || '' });
    role.onchange = () => { agent.role = role.value.trim(); persist(); };
    box.append(role);
  }
  if (onRemove) box.append(el('button', { textContent: 'Elimină', onclick: onRemove }));
  return box;
}

function renderTeam() {
  $('coordinator').replaceChildren(agentEditor(state.coordinator, { withRole: false }));
  $('review').checked = state.reviewer.enabled;
  $('reviewer').hidden = !state.reviewer.enabled;
  $('reviewer').replaceChildren(agentEditor(state.reviewer, { withRole: false }));
  $('team').replaceChildren(...state.team.map((agent, i) => el('div', { className: 'agent' },
    agentEditor(agent, { withRole: true, onRemove: () => { state.team.splice(i, 1); persist(); renderTeam(); } }))));
}

function showProvider() {
  const id = $('provider').value;
  const saved = state.providers[id];
  $('apiKey').value = '';
  $('apiKey').placeholder = saved.hasKey ? 'Cheie salvată (scrie pentru a o înlocui)' : state.presets[id].needsKey ? 'Cheie API' : 'Cheie API (opțional)';
  $('baseUrl').value = saved.baseUrl;
  $('baseUrl').placeholder = state.presets[id].baseUrl || 'https://.../v1';
  $('providerMsg').textContent = '';
}

$('provider').onchange = showProvider;
$('saveProvider').onclick = async () => {
  const id = $('provider').value;
  try {
    state.providers = (await window.api.saveProvider(id, { apiKey: $('apiKey').value, baseUrl: $('baseUrl').value })).providers;
    showProvider();
    $('providerMsg').textContent = 'Se încarcă modelele...';
    models[id] = await window.api.listModels(id);
    $('providerMsg').textContent = `Conectat: ${models[id].length} modele.`;
  } catch (err) {
    $('providerMsg').textContent = errorText(err);
  }
};
$('review').onchange = () => { state.reviewer.enabled = $('review').checked; persist(); renderTeam(); };
$('addAgent').onclick = () => { state.team.push({ provider: 'anthropic', model: '', role: '' }); persist(); renderTeam(); };
$('parallel').onchange = () => { state.parallel = Number($('parallel').value) || 3; persist(); };
$('pickFolder').onclick = async () => { $('workspace').textContent = (await window.api.pickFolder()).workspace; };

function setRunning(running) {
  $('start').disabled = running;
  $('stop').disabled = !running;
  for (const node of document.querySelectorAll('aside input, aside select, aside button')) node.disabled = running;
}

$('start').onclick = async () => {
  cards.clear();
  $('tasks').replaceChildren();
  $('approvals').replaceChildren();
  $('finalBox').hidden = true;
  $('status').textContent = '';
  setRunning(true);
  try {
    await persist();
    await window.api.start($('task').value);
  } catch (err) {
    $('status').textContent = errorText(err);
    setRunning(false);
  }
};
$('stop').onclick = () => window.api.stop();

window.api.onEvent((e) => {
  if (e.type === 'status') $('status').textContent = e.text;
  if (e.type === 'error') $('status').textContent = e.text;
  if (e.type === 'plan') {
    $('status').textContent = 'Agenții lucrează...';
    for (const t of e.tasks) {
      const info = el('div', { className: 'muted', textContent: `${t.model} · în așteptare` });
      const log = el('div', { className: 'muted' });
      const result = el('pre');
      const card = el('div', { className: 'card' }, el('strong', { textContent: t.title }), info, log, result);
      cards.set(t.id, { card, info, log, result, model: t.model });
      $('tasks').append(card);
    }
  }
  const c = cards.get(e.id);
  if (e.type === 'task' && c) {
    c.card.className = `card ${e.status}`;
    const label = { running: 'lucrează', review: 'în verificare', done: 'gata', error: 'eroare' }[e.status];
    const tokens = e.usage ? ` · ${e.usage.input + e.usage.output} tokeni` : '';
    c.info.textContent = `${c.model} · ${label}${tokens}`;
    if (e.result) c.result.textContent = e.result;
  }
  if (e.type === 'review' && c) c.log.append(el('details', {},
    el('summary', { textContent: `Verificarea ${e.round}: ${e.approved ? 'aprobat' : 'respins'}` }), el('pre', { textContent: e.text })));
  if (e.type === 'tool' && c) c.log.append(el('div', { textContent: `${e.name}: ${e.target}` }));
  if (e.type === 'approval') {
    const box = el('div', { className: 'approval' }, el('strong', { textContent: e.title }), el('pre', { textContent: e.detail }));
    const answer = (ok) => { window.api.approve(e.id, ok); box.remove(); };
    box.append(el('div', { className: 'row' },
      el('button', { className: 'primary', textContent: 'Aprobă', onclick: () => answer(true) }),
      el('button', { textContent: 'Refuză', onclick: () => answer(false) })));
    $('approvals').append(box);
  }
  if (e.type === 'final') { $('final').textContent = e.text; $('finalBox').hidden = false; $('status').textContent = 'Gata.'; }
  if (e.type === 'end') { $('approvals').replaceChildren(); setRunning(false); }
});

(async () => {
  state = await window.api.state();
  state.coordinator ||= { provider: 'anthropic', model: '' };
  state.reviewer ||= { enabled: true, provider: 'anthropic', model: '' };
  if (!state.team.length) state.team = [{ provider: 'anthropic', model: '', role: '' }, { provider: 'openai', model: '', role: '' }];
  for (const [id, p] of Object.entries(state.presets)) $('provider').append(el('option', { value: id, textContent: p.name }));
  $('parallel').value = state.parallel;
  $('workspace').textContent = state.workspace || 'Niciun folder ales.';
  showProvider();
  renderTeam();
})();
