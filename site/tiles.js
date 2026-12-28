import { STYLES, createLoop, createRenderer } from '/src/index.js';
import { reduced } from './common.js';

/*
 * Draws every generated film in the library, live. One renderer does all the drawing and each
 * frame is copied into its tile. Films are built just before they scroll in and let go after
 * they scroll out, so the page can go on forever.
 */
const sheet = document.createElement('canvas');
const renderer = createRenderer(sheet); // throws without WebGL: the library then ends after the filmed ones
const FRAME = 1000 / 30, KEEP = 24;
const tiles = new Map(), near = new Set(), shown = new Set();
let left = [], frame = 0, last = 0, budget = 8;

const close = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    const tile = tiles.get(target);
    if (isIntersecting) {
      near.add(tile);
      left = left.filter(t => t !== tile);
    } else if (near.delete(tile)) {
      free(tile);
      left.push(tile);
      // The last picture stays for a while, then goes too. It is redrawn on the way back.
      if (left.length > KEEP) left.shift().canvas.width = 0;
    }
  }
  wake();
}, { rootMargin: '70% 0px' });
const seen = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) shown[isIntersecting ? 'add' : 'delete'](tiles.get(target));
  wake();
});

export function show(film, canvas) {
  tiles.set(canvas, { film, canvas, loop: null, at: 0, still: false });
  close.observe(canvas);
  seen.observe(canvas);
}

/** The layout changed: redraw anything that is now a different size. */
export function resize() {
  for (const tile of near) {
    if (tile.loop && Math.abs(scaleOf(tile) / tile.scale - 1) > .15) free(tile);
  }
  wake();
}

function free(tile) {
  tile.loop?.dispose();
  tile.loop = null;
  tile.still = false;
}

function scaleOf({ film, canvas }) {
  const { cell } = STYLES[film.recipe.style];
  const scale = Math.min(1, canvas.clientWidth * Math.min(devicePixelRatio, 2) / film.width);
  return Math.max(.2, cell >= 3 && cell * scale >= 1 ? Math.floor(cell * scale) / cell : scale);
}

function build(tile) {
  tile.scale = scaleOf(tile);
  try {
    tile.loop = createLoop(sheet, { ...tile.film.recipe, scale: tile.scale }, renderer);
  } catch (error) {
    console.warn('Could not draw ' + tile.film.name, error);
    near.delete(tile);
    shown.delete(tile);
    return;
  }
  const { width, height } = tile.loop;
  if (sheet.width < width || sheet.height < height) {
    renderer.setSize(Math.max(sheet.width, width), Math.max(sheet.height, height), false);
  }
}

function draw(tile, now) {
  const { loop, canvas, film } = tile;
  loop.draw(reduced.matches ? .3 : (now / 1000 / film.recipe.seconds + film.n * .37) % 1);
  if (canvas.width !== loop.width || canvas.height !== loop.height) {
    canvas.width = loop.width;
    canvas.height = loop.height;
  }
  canvas.getContext('2d').drawImage(sheet, 0, sheet.height - loop.height, loop.width, loop.height, 0, 0, loop.width, loop.height);
  canvas.classList.add('ready');
  tile.at = now;
  tile.still = true;
}

const middle = ({ canvas }) => {
  const box = canvas.getBoundingClientRect();
  return Math.abs(box.top + box.height / 2 - innerHeight / 2);
};
function wake() {
  if (!frame && !document.hidden && near.size) {
    last = 0;
    frame = requestAnimationFrame(tick);
  }
}
function tick(now) {
  frame = 0;
  if (document.hidden) return;
  // Spend less on each frame when the page falls behind, more once it keeps up.
  if (last) budget = Math.min(9, Math.max(2, budget * (now - last > 24 ? .85 : 1.04)));
  last = now;

  // At most one new film per frame, the one nearest the middle of the screen first.
  const waiting = [...near].filter(t => !t.loop).sort((a, b) => middle(a) - middle(b));
  if (waiting.length) {
    build(waiting[0]);
    if (waiting[0].loop) draw(waiting[0], now);
  } else if (!reduced.matches) {
    const start = performance.now();
    for (const tile of [...shown].filter(t => t.loop).sort((a, b) => a.at - b.at)) {
      if (now - tile.at < FRAME - 5) break;
      draw(tile, now);
      if (performance.now() - start > budget) break;
    }
  } else {
    const tile = [...near].find(t => !t.still);
    if (!tile) return; // one picture each is enough
    draw(tile, now);
  }
  frame = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', wake);
reduced.addEventListener('change', wake);
