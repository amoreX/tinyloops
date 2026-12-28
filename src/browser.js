import { createLoop } from './index.js';

/** Draw every frame of a recipe and hand raw RGBA (bottom-up) to `sink(bytes, i, n)`. */
export async function exportFrames(recipe, sink, { from = 0, count } = {}) {
  const cv = document.createElement('canvas'), loop = createLoop(cv, recipe), gl = loop.renderer.getContext(), n = Math.round(loop.recipe.seconds * loop.recipe.fps), N = count ?? n;
  try {
    loop.draw(0);
    for (let i = from; i < from + N; i++) { const px = new Uint8Array(loop.width * loop.height * 4); loop.draw(i / n); gl.readPixels(0, 0, loop.width, loop.height, gl.RGBA, gl.UNSIGNED_BYTE, px); await sink(px, i, n); }
  } finally { loop.dispose(); }
}
export async function renderToServer(recipe, onProgress) {
  const start = await fetch('/api/render', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(recipe) }).then((r) => r.json());
  if (start.error) throw new Error(start.error);
  await exportFrames(start.recipe, async (px, i, n) => { const r = await fetch(`/api/frame/${start.job}`, { method: 'POST', body: px }); if (!r.ok) throw new Error(await r.text()); onProgress?.((i + 1) / n); });
  return fetch(`/api/finish/${start.job}`, { method: 'POST' }).then((r) => r.json());
}
export async function still(recipe, u) { const cv = document.createElement('canvas'), loop = createLoop(cv, recipe); loop.draw(u); loop.draw(u); const d = cv.toDataURL('image/png'); loop.dispose(); return d; }
export async function stills(recipe, us, w) { const cv = document.createElement('canvas'), loop = createLoop(cv, recipe), o = document.createElement('canvas'), h = Math.round(w * loop.height / loop.width); o.width = w * us.length; o.height = h; const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; loop.draw(us[0]); us.forEach((u, i) => { loop.draw(u); g.drawImage(cv, i * w, 0, w, h); }); const d = o.toDataURL('image/png'); loop.dispose(); return d; }
Object.assign(window, { tinyloops: { renderToServer, still, stills } });
