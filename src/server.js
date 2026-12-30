import http from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { FORMATS, PLACES, resolve } from './index.js';
import { catalog, slides } from './catalog.js';
import { audio, preview } from './media.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.mp4': 'video/mp4', '.m4a': 'audio/mp4', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const body = (req) => new Promise((ok, no) => { const c = []; req.on('data', (d) => c.push(d)); req.on('end', () => ok(Buffer.concat(c))); req.on('error', no); });

// Composing takes up to a second: it happens in a worker, and the last few
// soundtracks are kept.
const tracks = new Map(), waiting = new Map();
let composer;
function music(recipe) {
  const key = [recipe.place, recipe.seed, recipe.seconds].join();
  if (!composer) {
    composer = new Worker(new URL('./composer.js', import.meta.url));
    composer.on('message', ({ key, wav, error }) => {
      const { ok, no } = waiting.get(key);
      waiting.delete(key);
      if (error) no(new Error(error));
      else ok(Buffer.from(wav));
    });
    composer.on('error', (error) => {
      for (const { no } of waiting.values()) no(error);
      waiting.clear();
      composer = null;
    });
    composer.unref(); // after the listeners: adding one holds the process open again
  }
  const track = tracks.get(key) ?? new Promise((ok, no) => {
    waiting.set(key, { ok, no });
    composer.postMessage({ key, recipe });
  });
  tracks.delete(key);
  tracks.set(key, track);
  track.catch(() => tracks.delete(key));
  if (tracks.size > 20) tracks.delete(tracks.keys().next().value);
  return track;
}

/** Workers have no import map, so browsers get the full address of three.js. */
export const forWeb = (code) => code.replace("from 'three'", "from '/vendor/three.module.js'");

/** Local only. Serves the gallery and turns posted frames into an mp4 with a soundtrack. */
export function serve({ port = 4848, out = path.join(ROOT, 'out') } = {}) {
  mkdirSync(out, { recursive: true }); const jobs = new Map(); let next = 1;
  const own = (req) => !req.headers.origin || new URL(req.headers.origin).host === req.headers.host;
  const server = http.createServer(async (req, res) => {
    const json = (v, code = 200) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(v)); };
    try {
      const url = new URL(req.url, 'http://x'), p = decodeURIComponent(url.pathname);
      if (req.method === 'POST') {
        if (!own(req)) return json({ error: 'cross-origin' }, 403);
        if (p === '/api/render') {
          const recipe = resolve(JSON.parse(await body(req))); recipe.id = String(recipe.id).replace(/[^\w-]+/g, '-').slice(0, 80); const [w, h] = (recipe.size ?? FORMATS[recipe.format]).map((v) => Math.round(v * (recipe.scale ?? 1))), id = String(next++), file = path.join(out, `${recipe.id}.mp4`), wav = path.join(out, `.${recipe.id}-${id}.wav`), tmp = path.join(out, `.${recipe.id}-${id}.mp4`);
          writeFileSync(wav, await music(recipe));
          const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(recipe.fps), '-i', '-', '-i', wav, '-vf', 'vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', String(recipe.crf ?? 17), '-maxrate', '14M', '-bufsize', '28M', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', tmp]);
          const job = { ff, recipe, file, wav, tmp, err: '' }; ff.stderr.on('data', (d) => (job.err += d)); ff.stdin.on('error', () => {}); job.done = new Promise((ok) => ff.on('close', ok)); jobs.set(id, job); return json({ job: id, recipe });
        }
        const m = p.match(/^\/api\/(frame|finish)\/(\d+)$/), job = m && jobs.get(m[2]); if (!job) return json({ error: 'no such job' }, 404);
        if (m[1] === 'frame') { const b = await body(req); if (job.ff.exitCode != null) return json({ error: job.err || 'ffmpeg stopped' }, 500); if (!job.ff.stdin.write(b)) await new Promise((ok) => job.ff.stdin.once('drain', ok)); return json({ ok: 1 }); }
        job.ff.stdin.end(); const code = await job.done; jobs.delete(m[2]); unlinkSync(job.wav); if (code) return json({ error: job.err }, 500); renameSync(job.tmp, job.file); await new Promise((ok) => spawn('ffmpeg', ['-v', 'error', '-y', '-ss', String(job.recipe.seconds * 0.45), '-i', job.file, '-frames:v', '1', '-vf', 'scale=360:-2', '-q:v', '3', job.file.replace(/mp4$/, 'jpg')]).on('close', ok)); writeFileSync(job.file.replace(/mp4$/, 'json'), JSON.stringify(job.recipe, null, 2)); return json({ file: job.file, url: `/out/${path.basename(job.file)}`, bytes: statSync(job.file).size });
      }
      if (p === '/api/films') return json(slides(out));
      if (p === '/films.json') return json(catalog(out, true));
      if (p === '/api/sound') { const q = resolve({ place: url.searchParams.get('place'), seed: Number(url.searchParams.get('seed') ?? 1), seconds: url.searchParams.has('seconds') ? Number(url.searchParams.get('seconds')) : undefined }); const wav = await music(q); res.writeHead(200, { 'content-type': 'audio/wav', 'content-length': wav.length }); return res.end(wav); }
      if (p === '/film' || p === '/studio') {
        res.writeHead(301, { location: p + '/' + url.search });
        return res.end();
      }
      const pages = { '/': 'site/index.html', '/film/': 'site/film/index.html', '/studio/': 'gallery/index.html' };
      let f = path.join(ROOT, pages[p] ?? p);
      const clip = p.match(/^\/(?:previews\/([\w-]+)\.mp4|sound\/([\w-]+)\.m4a)$/);
      if (clip) {
        const id = clip[1] ?? clip[2];
        if (!existsSync(path.join(out, id + '.mp4'))) return json({ error: 'not found' }, 404);
        f = await (clip[1] ? preview : audio)(out, path.join(ROOT, 'dist'), id);
      }
      if (p.startsWith('/vendor/')) f = path.join(ROOT, 'node_modules/three/build', p.slice(8));
      if (p.startsWith('/out/')) f = path.join(out, p.slice(5));
      if (!f.startsWith(ROOT + path.sep) && !f.startsWith(path.resolve(out) + path.sep)) return json({ error: 'no' }, 403);
      if (!existsSync(f) || !statSync(f).isFile()) return json({ error: 'not found' }, 404);
      if (p.startsWith('/src/') && p.endsWith('.js')) { res.writeHead(200, { 'content-type': TYPES['.js'], 'cache-control': 'no-cache' }); return res.end(forWeb(readFileSync(f, 'utf8'))); }
      const size = statSync(f).size, type = TYPES[path.extname(f)] ?? 'application/octet-stream', range = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
      if (range) { const a = range[1] ? +range[1] : 0, b = Math.min(size - 1, range[2] ? +range[2] : size - 1); if (a > b) { res.writeHead(416, { 'content-range': `bytes */${size}` }); return res.end(); } res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${a}-${b}/${size}`, 'accept-ranges': 'bytes', 'content-length': b - a + 1 }); return createReadStream(f, { start: a, end: b }).pipe(res); }
      res.writeHead(200, { 'content-type': type, 'content-length': size, 'accept-ranges': 'bytes', 'cache-control': 'no-cache' }); createReadStream(f).pipe(res);
    } catch (e) { if (!res.headersSent) json({ error: e.message }, 400); else res.end(); }
  });
  return new Promise((ok, no) => { server.on('error', no); server.listen(port, '127.0.0.1', () => ok({ server, port: server.address().port, close: () => server.close() })); });
}
