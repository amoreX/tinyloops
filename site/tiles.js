import { FORMATS } from '/src/core/lists.js';
import { reduced } from './common.js';

// The library's side of painter.js: hands it canvases and says what is on screen.
const canvases = [];
let send;

// Pictures come and go. Clearing a canvas that a worker draws on doesn't free its memory, so a
// picture that has scrolled far away is dropped by putting a new canvas in its place.
function changed(id, drawn) {
  const canvas = canvases[id];
  if (drawn) return canvas.classList.add('ready');
  const blank = canvases[id] = document.createElement('canvas');
  blank.ariaHidden = 'true';
  blank.tile = id;
  canvas.closest('.entry').canvas = blank;
  canvas.replaceWith(blank);
  const ink = inkOf(blank);
  send('refill', { id, canvas: ink }, send.here ? [] : [ink]);
}
const inkOf = canvas => send.here ? canvas : canvas.transferControlToOffscreen();

/** Starts the painter in a worker, or in the page. False if this browser can't draw at all. */
export async function start() {
  send = await inWorker() ?? await inPage();
  if (!send) return false;
  const rest = () => send('rest', { still: reduced.matches, hidden: document.hidden });
  document.addEventListener('visibilitychange', rest);
  reduced.addEventListener('change', rest);
  rest();
  return true;
}

function inWorker() {
  if (!('OffscreenCanvas' in window) || !HTMLCanvasElement.prototype.transferControlToOffscreen) return null;
  return new Promise(done => {
    const worker = new Worker('/site/painter-worker.js', { type: 'module' });
    const fail = () => {
      worker.terminate();
      done(null);
    };
    worker.onerror = fail;
    worker.onmessage = ({ data }) => {
      if (data.started) done((name, value, moved) => worker.postMessage([name, value], moved));
      else if (data.started === false) fail();
      else changed(data.id, data.drawn);
    };
  });
}
async function inPage() {
  try {
    const { painter } = await import('./painter.js');
    const paint = painter(document.createElement('canvas'), changed);
    return Object.assign((name, value) => paint[name](value), { here: true });
  } catch (error) {
    console.warn('No new worlds without WebGL', error);
    return null;
  }
}

export function add(list) {
  const moved = [];
  send('add', list.map(({ canvas, recipe, y, width }) => {
    const id = canvas.tile = canvases.push(canvas) - 1;
    const ink = inkOf(canvas);
    if (!send.here) moved.push(ink);
    return { id, canvas: ink, recipe, size: FORMATS[recipe.format], y, width };
  }), moved);
}
export const place = list => send('place', list.map(({ canvas, y, width }) => ({ id: canvas.tile, y, width })));
export const look = (top, high) => send('look', { top, high, dpr: devicePixelRatio });
