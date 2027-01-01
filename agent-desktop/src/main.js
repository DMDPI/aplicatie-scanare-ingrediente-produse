'use strict';
const { app, BrowserWindow, ipcMain, dialog, safeStorage, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { PRESETS, listModels } = require('./providers');
const { runTeam } = require('./orchestrator');

const PAGE = path.join(__dirname, 'ui', 'index.html');
const settingsFile = () => path.join(app.getPath('userData'), 'setari.json');

function loadSettings() {
  try {
    return { providers: {}, team: [], coordinator: null, reviewer: null, parallel: 3, workspace: '', ...JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) };
  } catch {
    return { providers: {}, team: [], coordinator: null, reviewer: null, parallel: 3, workspace: '' };
  }
}
const saveSettings = (s) => fs.writeFileSync(settingsFile(), JSON.stringify(s, null, 2));

// Cheile sunt criptate cu contul Windows (DPAPI) si nu ajung niciodata in interfata.
function providerConfig(settings, id) {
  const saved = settings.providers[id] || {};
  let apiKey = '';
  if (saved.key) apiKey = safeStorage.decryptString(Buffer.from(saved.key, 'base64'));
  return { id, baseUrl: saved.baseUrl, apiKey };
}

const publicState = () => {
  const s = loadSettings();
  return {
    ...s,
    presets: PRESETS,
    providers: Object.fromEntries(Object.keys(PRESETS).map((id) => [id, { baseUrl: s.providers[id]?.baseUrl || '', hasKey: Boolean(s.providers[id]?.key) }])),
  };
};

let win;
let run = null;

function handle(channel, fn) {
  ipcMain.handle(channel, (event, ...args) => {
    if (event.senderFrame?.url !== pathToFileURL(PAGE).href) throw new Error('Sursa nepermisa.');
    return fn(...args);
  });
}

handle('state', publicState);

handle('save-provider', (id, { apiKey, baseUrl }) => {
  if (!Object.hasOwn(PRESETS, id)) throw new Error('Furnizor necunoscut.');
  const s = loadSettings();
  const entry = s.providers[id] || {};
  const newUrl = String(baseUrl || '').trim();
  // O cheie salvata nu se trimite la o adresa noua fara a fi introdusa din nou.
  if (newUrl !== (entry.baseUrl || '')) delete entry.key;
  entry.baseUrl = newUrl;
  if (apiKey) {
    if (!safeStorage.isEncryptionAvailable()) throw new Error('Criptarea nu este disponibila pe acest calculator.');
    entry.key = safeStorage.encryptString(apiKey.trim()).toString('base64');
  }
  s.providers[id] = entry;
  saveSettings(s);
  return publicState();
});

handle('list-models', (id) => listModels(providerConfig(loadSettings(), id)));

handle('save-team', ({ team, coordinator, reviewer, parallel }) => {
  saveSettings({ ...loadSettings(), team, coordinator, reviewer, parallel });
});

handle('pick-folder', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] });
  if (!r.canceled) saveSettings({ ...loadSettings(), workspace: r.filePaths[0] });
  return publicState();
});

handle('start', async (task) => {
  if (run) throw new Error('Ruleaza deja o sarcina.');
  const s = loadSettings();
  if (!s.workspace) throw new Error('Alege folderul de lucru.');
  const resolve = (a) => a && { ...a, provider: providerConfig(s, a.provider) };
  const current = { controller: new AbortController(), approvals: new Map(), nextId: 1 };
  run = current;
  const emit = (e) => { if (!win.isDestroyed()) win.webContents.send('event', e); };
  const approve = (request) => new Promise((done) => {
    if (current.controller.signal.aborted) return done(false);
    const id = current.nextId++;
    current.approvals.set(id, done);
    emit({ ...request, type: 'approval', id });
  });
  try {
    await runTeam({
      task, approve, emit,
      coordinator: resolve(s.coordinator),
      workers: s.team.map(resolve),
      reviewer: s.reviewer?.enabled ? resolve(s.reviewer) : null,
      workspace: s.workspace,
      parallel: s.parallel,
      signal: current.controller.signal,
    });
  } catch (err) {
    emit({ type: 'error', text: current.controller.signal.aborted ? 'Oprit de utilizator.' : err.message });
  } finally {
    // Opreste si agentii ramasi daca rularea s-a incheiat cu eroare.
    current.controller.abort();
    run = null;
    emit({ type: 'end' });
  }
});

handle('approve', (id, ok) => {
  run?.approvals.get(id)?.(Boolean(ok));
  run?.approvals.delete(id);
});

handle('stop', () => {
  if (!run) return;
  run.controller.abort();
  for (const done of run.approvals.values()) done(false);
  run.approvals.clear();
});

app.whenReady().then(() => {
  win = new BrowserWindow({
    width: 1200, height: 850, autoHideMenuBar: true, title: 'Echipa de Agenti',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, spellcheck: false },
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile(PAGE);
});
app.on('window-all-closed', () => app.quit());
