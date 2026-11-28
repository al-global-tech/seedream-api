// Seedream 4.5: make a picture
//
//   export MARTLLM_API_KEY=...        # make a key at https://martllm.com
//   node node/text_to_image.mjs "A storybook illustration of a red fox sitting in an autumn forest, soft watercolor style"
//
// Node 18+, no packages. Saves each picture next to you and prints what it cost.
import { readFile, writeFile } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { parseArgs } from 'node:util';

const API = process.env.MARTLLM_BASE_URL ?? 'https://api.martllm.com/v1';
const MODEL = 'bytedance/seedream-4.5';
const KEY = process.env.MARTLLM_API_KEY;
if (!KEY) throw new Error('Set MARTLLM_API_KEY first (make a key at https://martllm.com).');
const auth = { Authorization: `Bearer ${KEY}` };

async function call(path, init = {}) {
  const r = await fetch(`${API}${path}`, { ...init, headers: { ...auth, ...init.headers } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${body.error?.message ?? r.statusText}`);
  return body;
}


const options = {
  n: { type: 'string' },
  size: { type: 'string', default: '1536x1024' },
  out: { type: 'string', default: 'text_to_image.png' },
  help: { type: 'boolean', short: 'h' },
};
const { values: a, positionals } = parseArgs({ allowPositionals: true, options });
if (a.help) {
  const flags = Object.entries(options).filter(([k]) => k !== 'help')
    .map(([k, o]) => `  --${k}${o.type === 'string' ? ' <value>' : ''}${o.default !== undefined ? ` (default ${o.default})` : ''}`);
  console.log(`Usage: node node/text_to_image.mjs "<prompt>" [options]\n${flags.join('\n')}`);
  process.exit(0);
}
const prompt = positionals[0];
if (!prompt) throw new Error('Pass the prompt: what the picture should show.');

const body = { model: MODEL, prompt };
if (a.n) body.n = Number(a.n);
if (a.size) body.size = a.size;

const res = await call('/images/generations', {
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
