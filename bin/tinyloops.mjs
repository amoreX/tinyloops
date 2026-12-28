#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { ACTORS, FORMATS, PALETTES, PLACES, STYLES, randomRecipe, resolve } from '../src/index.js';
import { serve } from '../src/server.js';

const [cmd = 'help', ...rest] = process.argv.slice(2), flags = {}, args = [];
for (let i = 0; i < rest.length; i++) { const m = rest[i].match(/^--([\w-]+)(?:=(.*))?$/); if (!m) { args.push(rest[i]); continue; } let v = m[2] ?? (rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true); if (/^-?\d+(\.\d+)?$/.test(v)) v = Number(v); else if (typeof v === 'string' && v.includes(',')) v = v.split(','); flags[m[1]] = v; }
const chrome = process.env.CHROME ?? { darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', linux: '/usr/bin/google-chrome', win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe' }[process.platform];

async function studio(fn) {
  const s = await serve({ port: 0 }), b = await puppeteer.launch({ executablePath: chrome, headless: true, protocolTimeout: 0, args: [process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=default', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const open = async () => { const p = await b.newPage(); p.on('pageerror', (e) => console.error('  page:', e.message)); p.on('console', (m) => { if ((m.type() === 'error' && !/404/.test(m.text())) || (m.type() === 'warn' && /THREE/.test(m.text()))) console.error('  page:', m.text().slice(0, 1500)); }); await p.goto(`http://127.0.0.1:${s.port}/gallery/render.html`); await p.waitForFunction('window.tinyloops');
    // Otherwise DevTools copies every posted 8 MB frame back into this process until it runs out of memory.
    await p._client().send('Network.disable'); return p; };
  try { return await fn(open); } finally { await b.close(); s.close(); }
}
async function renderAll(list) {
  const queue = list.map(resolve), jobs = Math.min(queue.length, flags.jobs ?? 3); let bad = 0;
  await studio(async (open) => Promise.all(Array.from({ length: jobs }, async () => { const p = await open(); for (let q; (q = queue.shift()); ) { const t = Date.now(); try { const r = await p.evaluate((x) => window.tinyloops.renderToServer(x), q); if (r.error) throw new Error(r.error); console.log(`${q.id}  ${(r.bytes / 1e6).toFixed(1)} MB  ${((Date.now() - t) / 1000).toFixed(0)}s  ${r.file}`); } catch (e) { bad++; console.error(`${q.id}  FAILED  ${e.message}`); } } })));
  if (bad) process.exitCode = 1;
}
const pick = ({ jobs, out, at, count, width, port, ...q }) => q;
const list = () => { const row = (k, o) => console.log(`${k.padEnd(9)}${o.join(', ')}`); row('place', [...Object.keys(PLACES), 'endless (a new world for every --seed)']); row('style', Object.keys(STYLES)); row('palette', Object.keys(PALETTES)); row('actor', ACTORS); row('format', Object.keys(FORMATS)); };

if (cmd === 'render') await renderAll([pick(flags)]);
else if (cmd === 'batch') { const only = flags.only && [].concat(flags.only); await renderAll(JSON.parse(readFileSync(args[0], 'utf8')).filter((q) => !only || only.includes(resolve(q).id))); }
else if (cmd === 'random') { const s = flags.seed ?? Math.floor(Math.random() * 1e6); await renderAll(Array.from({ length: flags.count ?? 10 }, (_, i) => ({ ...randomRecipe(s + i), ...pick({ ...flags, seed: undefined }) }))); }
else if (cmd === 'still') await studio(async (open) => { const p = await open(), us = [].concat(flags.at ?? [0, 0.2, 0.4, 0.6, 0.8]), d = await p.evaluate((q, u, w) => window.tinyloops.stills(q, u, w), resolve(pick(flags)), us, flags.width ?? 480); const f = flags.out ?? 'still.png'; writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log(f); });
else if (cmd === 'gallery') { const s = await serve({ port: flags.port ?? 4848 }), u = `http://localhost:${s.port}/`; console.log(`Gallery  ${u}`); if (flags.open) spawn('open', [u]); }
else if (cmd === 'list') list();
else { console.log(`tinyloops: seamless diorama videos from a recipe

  render  --place reef --style riso --palette dune --actor cat --seed 7   one mp4 into out/
  batch   recipes/gallery.json [--only id,id]                             every recipe in a file
  random  --count 10 [--seed 42] [--style pixel]                          surprise me
  still   --place reef --at 0,0.5 --width 480 --out still.png             frames only, instantly
  gallery [--port 4848] [--open]                                          interactive slides
  list                                                                    every option

Other options: --format story|portrait|square|wide  --seconds 12  --fps 30  --crew 3
               --zoom 1.1  --sway 8  --orbit 1  --light 1.2  --cell 5  --glow 0.8  --id name\n`); list(); }
