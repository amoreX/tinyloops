import { ACTORS, FORMATS, PALETTES, PLACES, STYLES, randomRecipe, resolve } from '/src/index.js';
import { createLive } from '/src/live.js';
import { makeSfx } from '/src/play/sfx.js';
import { renderToServer } from '/src/browser.js';

const $ = (id) => document.getElementById(id), el = (tag, o = {}, kids = []) => { const n = Object.assign(document.createElement(tag), o); n.append(...kids); return n; };
const STYLE = { pixel: 'Pixel', onebit: '1-bit', riso: 'Riso', ascii: 'ASCII', crt: 'CRT', etch: 'Etching', mini: 'Miniature', lcd: 'Handheld', blueprint: 'Blueprint', stitch: 'Cross-stitch', papercut: 'Paper cut', led: 'LED wall' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

let stale = null, films = [], at = 0, recipe, live, u = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, last = 0, saving = false, watching = null, token = 0;
const TRAITS = ['style', 'palette', 'actor', 'format', 'crew', 'seed'], same = (a, b) => TRAITS.every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]));

// ---- sound: each place's own soundtrack, kept in step with the scene ----
let ac, gain, src, buf, soundOn = false, soundKey = ''; const cache = new Map();
async function tune() { if (!soundOn) return; const key = `${recipe.place}:${recipe.seed}`; if (key === soundKey && buf) return lock(); soundKey = key; hush(); if (!cache.has(key)) cache.set(key, fetch(`/api/sound?place=${recipe.place}&seed=${recipe.seed}`).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b))); const b = await cache.get(key); if (soundKey === key) { buf = b; lock(); } }
function hush() { try { src?.stop(); } catch {} src = null; }
function lock() { hush(); if (!soundOn || !buf || !playing || watching) return; src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(gain); src.start(0, u * buf.duration); }
let sfx = null; const sound = (name, o) => { if (soundOn) (sfx ??= makeSfx(ac))(name, o); };

// ---- stage ----
function fit(q) { const box = $('stage').getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), [w, h] = FORMATS[q.format], room = Math.min((box.width * d) / w, (box.height * d) / h), c = STYLES[q.style].cell; let s = Math.min(room, 1); if (c >= 3) { const k = Math.floor(c * s); if (k >= 1) s = k / c; } s = Math.max(0.25, s); return { s, css: Math.min(room, Math.max(s, room * 0.999)) / d, w, h }; }
function tint(cv, gl) { const n = 28, px = new Uint8Array(n * n * 4), e = recipe.style === 'crt' ? 0.012 : 0.004, at = (x, y) => { gl.readPixels(Math.floor((cv.width - n) * x), Math.floor((cv.height - n) * y), n, n, gl.RGBA, gl.UNSIGNED_BYTE, px); const c = [0, 0, 0]; for (let i = 0; i < px.length; i += 4) for (let j = 0; j < 3; j++) c[j] += px[i + j] / (n * n); return c; }; const c = at(e, 1 - e);
  // A scene whose edges all match the page melts into it. Anything else sits in a frame.
  cv.classList.toggle('framed', [[e, e], [e, 0.5], [1 - e, 0.5], [1 - e, e], [1 - e, 1 - e]].some(([x, y]) => at(x, y).some((v, j) => Math.abs(v - c[j]) > 9))); const L = (c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114) / 255, r = document.documentElement.style; r.setProperty('--bg', `rgb(${c.map(Math.round)})`); r.setProperty('--fg', L > 0.5 ? '#1d1722' : '#f3efe4'); }
// Music follows the scene when it's cranked or sped up, then drops back in time.
let off = false; function follow(rate) { if (!src || !playing) return; if (Math.abs(rate - 1) > 0.02) { off = true; src.playbackRate.value = Math.min(3, Math.max(0.2, Math.abs(rate))); } else if (off) { off = false; lock(); } }
const frame = () => new Promise((ok) => (document.hidden ? setTimeout(ok, 30) : requestAnimationFrame(() => setTimeout(ok))));

async function mount() {
  const my = ++token, m = $('mount'); await frame(); if (my !== token) return; const f = fit(recipe), cv = el('canvas', { tabIndex: 0 }); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `${PLACES[recipe.place].name}. ${PLACES[recipe.place].story}`); Object.assign(cv.style, { width: `${Math.floor(f.w * f.css)}px`, height: `${Math.floor(f.h * f.css)}px` });
  let next; try { next = createLive(cv, { ...recipe, scale: f.s }, { onSound: sound, onTouch: done, onTry: tick1 }); } catch (e) { say(e.message); return; }
  const prev = live ?? stale; stale = null; live = next; m.append(cv); live.draw(u); live.draw(u); tint(cv, live.loop.renderer.getContext()); cv.classList.add('on'); tries(); [...m.children].forEach((n) => n !== cv && n !== watching && n.remove()); prev?.dispose();
}
const done = () => $('hint').classList.add('gone');
/** The short list of things to try in this scene; each one is ticked when you manage it. */
const tried = {}; function tries() { const got = (tried[recipe.place] ??= new Set()); $('tries').replaceChildren(...live.tries.map(([k, t]) => { const n = el('li', { textContent: t }); n.dataset.k = k; n.classList.toggle('did', got.has(k)); return n; })); $('hint').textContent = `${live.tries[0]?.[1] ?? 'Drag to look around'}.`; }
function tick1(k) { const got = (tried[recipe.place] ??= new Set()); if (!live || got.has(k)) return; const li = $('tries').querySelector(`[data-k="${k}"]`); if (!li) return; got.add(k); li.classList.add('did'); sound('chime', { n: got.size * 2 + 2 }); if (got.size === live.tries.length) $('tries').classList.add('all'); }
let clear; function say(t, ms = 3500) { $('toast').textContent = t; clearTimeout(clear); if (ms) clear = setTimeout(() => ($('toast').textContent = ''), ms); }

function tick(t) { requestAnimationFrame(tick); const dt = Math.min(0.1, (t - last) / 1000); last = t; if (!live || saving || !$('wall').hidden) return; if (watching) { if (watching.duration) u = watching.currentTime / watching.duration; } else { u = live.step(u, dt, playing); follow(live.clock.rate); live.draw(u); } $('time').value = u; $('track').style.setProperty('--at', u); }

// ---- controls ----
const press = (n, on) => n.setAttribute('aria-pressed', on);
function chip(host, key, val, label, extra) { const b = el('button', { type: 'button', className: 'chip', textContent: label ?? '' }); extra?.(b); b.dataset.v = val; b.onclick = () => { if (recipe[key] === val) return; change({ [key]: val }); }; host.append(b); }
Object.keys(STYLES).forEach((s) => chip($('styles'), 'style', s, STYLE[s]));
Object.entries(PALETTES).forEach(([k, p]) => chip($('palettes'), 'palette', k, '', (b) => { b.className = ''; b.title = b.ariaLabel = cap(k); b.style.background = `conic-gradient(${p.bg} 0 25%, ${p.ground} 0 50%, ${p.hot} 0 75%, ${p.glow} 0)`; }));
ACTORS.forEach((a) => chip($('actors'), 'actor', a, cap(a)));
Object.entries(FORMATS).forEach(([k, [w, h]]) => chip($('formats'), 'format', k, '', (b) => { b.className = ''; b.title = b.ariaLabel = `${cap(k)}, ${w} by ${h}`; const s = 20 / Math.max(w, h), i = el('i'); i.style.cssText = `width:${w * s}px;height:${h * s}px`; b.append(i); }));

function paint() {
  const P = PLACES[recipe.place], f = films[at], orig = same(recipe, f.recipe); $('count').textContent = `${at + 1} of ${films.length}`; $('name').textContent = f.name; $('story').textContent = `${P.where}.`;
  for (const [id, k] of [['styles', 'style'], ['palettes', 'palette'], ['formats', 'format']]) [...$(id).children].forEach((b) => press(b, b.dataset.v === recipe[k])); [...$('actors').children].forEach((b) => press(b, [].concat(recipe.actor).includes(b.dataset.v)));
  $('crew').textContent = recipe.crew; const solo = recipe.place === 'seasons', max = recipe.place === 'snowglobe' ? 3 : recipe.place === 'caravan' ? 4 : 6; $('crewbox').hidden = solo; $('less').disabled = recipe.crew <= 1; $('more').disabled = recipe.crew >= max; $('reset').hidden = orig; $('watch').hidden = !(orig && f.url); $('save').hidden = orig && !!f.url; $('watch').textContent = watching ? 'Back to live' : 'Watch the video';
  $('play').classList.toggle('paused', !playing); $('play').ariaLabel = playing ? 'Pause' : 'Play'; $('beats').replaceChildren(...P.beats.map(([b]) => { const i = el('i'); i.style.left = `calc(8.5px + (100% - 17px) * ${b})`; return i; })); [...$('strip').querySelectorAll('button')].forEach((b, i) => { b.setAttribute('aria-current', i === at); if (i === at) { const s = $('strip'), l = b.offsetLeft - s.offsetLeft; if (l < s.scrollLeft || l + 60 > s.scrollLeft + s.clientWidth) s.scrollTo({ left: l - s.clientWidth / 2, behavior: 'smooth' }); } });
}
function change(q) { unwatch(); recipe = resolve({ ...recipe, ...q, id: undefined }); paint(); mount(); tune(); }
function go(i) { if (saving) return; unwatch(); at = (i + films.length) % films.length; recipe = { ...films[at].recipe }; u = 0; history.replaceState(null, '', `#${at + 1}`); paint(); hold(); mount(); tune(); }
/** Show the film's poster while its scene is being built. */
function hold() { const f = films[at]; if (!f.poster) return; const z = fit(recipe), m = $('mount'), i = el('img', { src: f.poster, alt: '' }); i.style.cssText = `width:${Math.floor(z.w * z.css)}px;height:${Math.floor(z.h * z.css)}px;pointer-events:none`; const old = live; live = null; i.onload = i.onerror = () => { if (live) return i.remove(); m.replaceChildren(i); old?.dispose(); }; stale = old; }
function unwatch() { if (!watching) return; watching.pause(); watching.remove(); watching = null; paint(); lock(); }
function reel() {
  $('strip').replaceChildren(...films.map((f, i) => { const b = el('button', { type: 'button', title: f.name, ariaLabel: `${i + 1}. ${f.name}, ${STYLE[f.recipe.style]}` }); if (f.poster) b.style.backgroundImage = `url("${f.poster}")`; else b.textContent = i + 1; b.onclick = () => go(i); return el('li', {}, [b]); }));
  $('grid').replaceChildren(...films.map((f, i) => { const b = el('button', { type: 'button' }), [w, h] = FORMATS[f.recipe.format] ?? f.recipe.size; let v; if (f.url) { v = el('video', { src: f.url, poster: f.poster ?? '', muted: true, loop: true, playsInline: true, preload: 'none' }); v.style.aspectRatio = `${w}/${h}`; } else v = el('div', { className: 'none' }); b.append(v, el('span', { textContent: `${f.name}, ${STYLE[f.recipe.style].toLowerCase()}` })); b.onclick = () => { wall(false); go(i); }; return el('li', {}, [b]); }));
}
let io; function wall(on) { $('wall').hidden = !on; $('all').setAttribute('aria-expanded', on); io?.disconnect(); if (on) { hush(); io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()))); $('grid').querySelectorAll('video').forEach((v) => io.observe(v)); $('shut').focus(); } else { $('grid').querySelectorAll('video').forEach((v) => v.pause()); lock(); } }

const toggle = () => { playing = !playing; if (watching) playing ? watching.play() : watching.pause(); paint(); lock(); };
$('play').onclick = toggle; $('prev').onclick = () => go(at - 1); $('next').onclick = () => go(at + 1); $('all').onclick = () => wall(true); $('shut').onclick = () => { wall(false); $('all').focus(); };
$('time').oninput = (e) => { u = Math.min(0.9999, Number(e.target.value)); if (watching) watching.currentTime = u * watching.duration; hush(); }; $('time').onchange = lock;
$('sound').onclick = async () => { ac ??= new AudioContext(); gain ??= (() => { const g = ac.createGain(); g.gain.value = 0.75; g.connect(ac.destination); return g; })(); await ac.resume(); soundOn = !soundOn; press($('sound'), soundOn); $('sound').textContent = soundOn ? 'Sound on' : 'Sound off'; if (watching) watching.muted = !soundOn; soundOn ? tune() : hush(); };
$('less').onclick = () => change({ crew: recipe.crew - 1 }); $('more').onclick = () => change({ crew: recipe.crew + 1 }); $('reset').onclick = () => { live?.resetView(); change({ ...films[at].recipe }); };
$('mix').onclick = () => { const q = randomRecipe(Math.floor(Math.random() * 1e6)); change({ style: q.style, palette: q.palette, actor: q.actor, seed: q.seed }); };
$('watch').onclick = () => { if (watching) return unwatch(); const f = films[at], cv = $('mount').querySelector('canvas'); watching = el('video', { src: f.url, loop: true, playsInline: true, muted: !soundOn, controls: true }); watching.style.cssText = `width:${cv.style.width};height:${cv.style.height};z-index:1`; hush(); $('mount').append(watching); playing = true; watching.play().catch(() => {}); done(); paint(); };
$('save').onclick = async () => { if (saving) return; saving = true; hush(); $('save').disabled = true; const q = { ...recipe, id: same(recipe, films[at].recipe) ? films[at].recipe.id : `mine-${recipe.place}-${recipe.style}-${recipe.palette}-${recipe.seed}-${Date.now().toString(36)}` }; delete q.scale; try { const r = await renderToServer(q, (k) => say(`Saving video, ${Math.round(k * 100)}%`, 0)); if (r.error) throw new Error(r.error); films = await fetch('/api/films').then((x) => x.json()); reel(); say(`Saved to ${r.file.split('/').slice(-3).join('/')}`, 7000); saving = false; go(Math.max(0, films.findIndex((f) => f.recipe.id === q.id))); } catch (e) { say(`Couldn't save: ${e.message}`, 8000); } finally { saving = false; $('save').disabled = false; lock(); } };
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Escape' && !$('wall').hidden) { wall(false); return; } if (!$('wall').hidden || e.target.id === 'time') return; if (e.key === 'ArrowRight') go(at + 1); else if (e.key === 'ArrowLeft') go(at - 1); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle(); } else if (e.key === 'Enter' && e.target.tagName === 'CANVAS') { const g = live.everyone.find((x) => x.visible); if (g) live.hop(g); } });
let rz, was = ''; const size = () => { const b = $('stage').getBoundingClientRect(); return `${Math.round(b.width)}x${Math.round(b.height)}`; }; was = size(); new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { if (size() === was || !recipe || saving || watching) return; was = size(); mount(); }, 180); }).observe($('stage'));
document.addEventListener('visibilitychange', () => (document.hidden ? hush() : lock()));

films = await fetch('/api/films').then((r) => r.json()); reel(); go(Math.max(0, (parseInt(location.hash.slice(1)) || 1) - 1)); requestAnimationFrame(tick); window.site = { get live() { return live; }, get recipe() { return recipe; }, go, get u() { return u; } };
