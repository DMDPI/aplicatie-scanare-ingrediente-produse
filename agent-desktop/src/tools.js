'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { exec } = require('node:child_process');

const MAX_CHARS = 60000;
const clip = (s) => (s.length > MAX_CHARS ? `${s.slice(0, MAX_CHARS)}\n[... trunchiat, ${s.length} caractere in total]` : s);
const str = (description) => ({ type: 'string', description });
const schema = (properties, required) => ({ type: 'object', properties, required });

const DEFINITIONS = [
  { name: 'list_files', description: 'Listeaza fisierele dintr-un folder din spatiul de lucru.', parameters: schema({ path: str('Folder relativ; "." pentru radacina') }, ['path']) },
  { name: 'read_file', description: 'Citeste un fisier text (inclusiv DXF, CSV, cod). Nu citeste DWG, PDF sau Office.', parameters: schema({ path: str('Cale relativa'), start_line: { type: 'integer', description: 'Prima linie (optional)' } }, ['path']) },
  { name: 'write_file', description: 'Creeaza sau suprascrie un fisier text. Utilizatorul trebuie sa aprobe.', parameters: schema({ path: str('Cale relativa'), content: str('Continutul complet') }, ['path', 'content']) },
  { name: 'run_command', description: 'Ruleaza o comanda (cmd pe Windows) in spatiul de lucru. Utilizatorul trebuie sa aprobe.', parameters: schema({ command: str('Comanda') }, ['command']) },
  { name: 'fetch_url', description: 'Descarca textul unei pagini web. Utilizatorul trebuie sa aprobe.', parameters: schema({ url: str('Adresa http/https') }, ['url']) },
];

/** Refuza orice cale care iese din spatiul de lucru, inclusiv prin legaturi simbolice. */
async function resolveInside(root, relative) {
  const realRoot = await fs.realpath(root);
  const target = path.resolve(realRoot, relative || '.');
  const inside = (p) => {
    const r = path.relative(realRoot, p);
    return r === '' || (r !== '..' && !r.startsWith(`..${path.sep}`) && !path.isAbsolute(r));
  };
  if (!inside(target)) throw new Error('Calea iese din spatiul de lucru.');
  let probe = target;
  for (;;) {
    try {
      await fs.lstat(probe);
      break;
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
      probe = path.dirname(probe);
    }
  }
  if (!inside(await fs.realpath(probe))) throw new Error('Calea iese din spatiul de lucru.');
  return target;
}

function createTools({ workspace, approve, signal, allowed = DEFINITIONS.map((d) => d.name) }) {
  const handlers = {
    async list_files({ path: p }) {
      const dir = await resolveInside(workspace, p);
      const entries = await fs.readdir(dir, { withFileTypes: true });
      return clip(entries.map((e) => (e.isDirectory() ? `${e.name}/` : e.name)).sort().join('\n') || '(gol)');
    },
    async read_file({ path: p, start_line: start = 1 }) {
      const file = await resolveInside(workspace, p);
      if ((await fs.stat(file)).size > 20 * 1024 * 1024) throw new Error('Fisier prea mare (peste 20 MB).');
      const data = await fs.readFile(file);
      if (data.subarray(0, 4000).includes(0)) throw new Error('Fisier binar; nu poate fi citit ca text.');
      return clip(data.toString('utf8').split('\n').slice(Math.max(0, start - 1)).join('\n'));
    },
    async write_file({ path: p, content }) {
      const file = await resolveInside(workspace, p);
      if (!(await approve({ type: 'write', title: `Scrie fisierul ${p}`, detail: content }))) throw new Error('Utilizatorul a refuzat scrierea.');
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, content, 'utf8');
      return `Scris: ${p} (${content.length} caractere).`;
    },
    async run_command({ command }) {
      if (!(await approve({ type: 'command', title: 'Ruleaza o comanda', detail: command }))) throw new Error('Utilizatorul a refuzat comanda.');
      return new Promise((resolve, reject) => {
        exec(command, { cwd: workspace, timeout: 120000, maxBuffer: 4 * 1024 * 1024, signal, windowsHide: true }, (err, stdout, stderr) => {
          const out = clip(`${stdout}${stderr}`);
          if (err) reject(new Error(`Comanda a esuat (${err.code ?? err.signal ?? err.name}).\n${out}`));
          else resolve(out || '(fara iesire)');
        });
      });
    },
    async fetch_url({ url }) {
      if (!/^https?:\/\//i.test(url)) throw new Error('Doar adrese http/https.');
      if (!(await approve({ type: 'fetch', title: 'Acceseaza o pagina web', detail: url }))) throw new Error('Utilizatorul a refuzat accesul.');
      // Redirectarile nu sunt urmate automat, ca sa nu se ajunga la o adresa neaprobata.
      const res = await fetch(url, { signal, redirect: 'manual' });
      if (res.status >= 300 && res.status < 400) return `Redirectare catre ${res.headers.get('location')}. Cere acea adresa daca e nevoie.`;
      const text = (await res.text()).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n');
      return clip(`HTTP ${res.status}\n${text}`);
    },
  };

  return {
    definitions: DEFINITIONS.filter((d) => allowed.includes(d.name)),
    async run(call) {
      try {
        if (!Object.hasOwn(handlers, call.name) || !allowed.includes(call.name)) throw new Error(`Unealta necunoscuta: ${call.name}`);
        if (!call.args) throw new Error('Argumentele nu sunt JSON valid.');
        const def = DEFINITIONS.find((d) => d.name === call.name);
        for (const key of def.parameters.required) {
          if (typeof call.args[key] !== 'string') throw new Error(`Lipseste argumentul "${key}".`);
        }
        return { id: call.id, output: await handlers[call.name](call.args), isError: false };
      } catch (err) {
        return { id: call.id, output: `Eroare: ${err.message}`, isError: true };
      }
    },
  };
}

module.exports = { createTools, resolveInside };
