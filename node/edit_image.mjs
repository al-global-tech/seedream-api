// Seedream v4 — Edit (Venice): change a picture
//
//   export MARTLLM_API_KEY=...        # make a key at https://martllm.com
//   node node/edit_image.mjs "Give the fox a small green scarf and add falling leaves" --image photo.png
//
// Node 18+, no packages. Saves each picture next to you and prints what it cost.
import { readFile, writeFile } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { parseArgs } from 'node:util';

const API = process.env.MARTLLM_BASE_URL ?? 'https://api.martllm.com/v1';
const MODEL = 'bytedance/seedream-v4-edit';
const KEY = process.env.MARTLLM_API_KEY;
if (!KEY) throw new Error('Set MARTLLM_API_KEY first (make a key at https://martllm.com).');
const auth = { Authorization: `Bearer ${KEY}` };

async function call(path, init = {}) {
  const r = await fetch(`${API}${path}`, { ...init, headers: { ...auth, ...init.headers } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${body.error?.message ?? r.statusText}`);
  return body;
}

// A public https link (or a data: URI) is sent as it is. A local file is uploaded
// once to /v1/files (kept 24 hours) and its id is sent instead.
async function picture(image) {
  if (/^(https:\/\/|data:|file_)/.test(image)) return image;
  const form = new FormData();
  form.append('file', new Blob([await readFile(image)]), basename(image));
  return (await call('/files', { method: 'POST', body: form })).id;
}

const options = {
  image: { type: 'string', multiple: true }, // repeat for reference pictures
  'aspect-ratio': { type: 'string' },
  n: { type: 'string' },
  size: { type: 'string' },
  out: { type: 'string', default: 'edit_image.png' },
  help: { type: 'boolean', short: 'h' },
};
const { values: a, positionals } = parseArgs({ allowPositionals: true, options });
if (a.help) {
  const flags = Object.entries(options).filter(([k]) => k !== 'help')
    .map(([k, o]) => `  --${k}${o.type === 'string' ? ' <value>' : ''}${o.default !== undefined ? ` (default ${o.default})` : ''}`);
  console.log(`Usage: node node/edit_image.mjs "<prompt>" [options]\n${flags.join('\n')}`);
  process.exit(0);
}
const prompt = positionals[0];
if (!prompt) throw new Error('Pass the prompt: the change to make.');

const body = { model: MODEL, prompt };
if (!a.image) throw new Error('Pass --image: a public https link or a local file.');
body.input_images = await Promise.all(a.image.map(picture)); // the first one is changed
if (a['aspect-ratio']) body.aspect_ratio = a['aspect-ratio'];
if (a.n) body.n = Number(a.n);
if (a.size) body.size = a.size;

const res = await call('/images/edits', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
const ext = extname(a.out);
const stem = a.out.slice(0, a.out.length - ext.length);
for (const [i, item] of res.data.entries()) {
  const name = res.data.length === 1 ? a.out : `${stem}-${i + 1}${ext}`;
  let bytes;
  if (item.b64_json) bytes = Buffer.from(item.b64_json, 'base64');
  else {
    // a link on api.martllm.com: download it with the same key
    const r = await fetch(item.url, { headers: auth });
    if (!r.ok) throw new Error(`Download failed: HTTP ${r.status}`);
    bytes = Buffer.from(await r.arrayBuffer());
  }
  await writeFile(name, bytes);
  console.log(`Saved ${name}`);
}
if (res.usage?.cost_usd != null) console.log(`Billed $${res.usage.cost_usd.toFixed(4)}`);
