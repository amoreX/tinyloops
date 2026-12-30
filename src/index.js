import falls from './places/falls.js';
import lighthouse from './places/lighthouse.js';
import snowglobe from './places/snowglobe.js';
import walkup from './places/walkup.js';
import planet from './places/planet.js';
import caravan from './places/caravan.js';
import reef from './places/reef.js';
import volcano from './places/volcano.js';
import clockwork from './places/clockwork.js';
import islands from './places/islands.js';
import teacup from './places/teacup.js';
import seasons from './places/seasons.js';
import kaiten from './places/kaiten.js';
import { world } from './endless/index.js';
import { STYLES } from './core/styles.js';
import { PALETTES } from './core/palettes.js';
import { ACTORS } from './core/actor.js';
import { FORMATS, createEngine, createRenderer } from './core/engine.js';
import { rng } from './core/math.js';

export const PLACES = Object.fromEntries([falls, lighthouse, snowglobe, walkup, planet, caravan, reef, volcano, clockwork, islands, teacup, seasons, kaiten].map((p) => [p.id, p]));
export { STYLES, PALETTES, ACTORS, FORMATS, createRenderer };

/** The place a recipe is set in. 'endless' is a new one for every seed. */
export const placeOf = (recipe) => (recipe.place === 'endless' ? world(recipe.seed ?? 1) : PLACES[recipe.place]);

const oneOf = (what, v, all) => { if (!all.includes(v)) throw new Error(`Unknown ${what} "${v}". Try: ${all.join(', ')}`); return v; };
const num = (what, v, lo, hi) => { if (typeof v !== 'number' || !(v >= lo && v <= hi)) throw new Error(`${what} must be a number from ${lo} to ${hi}, got ${v}`); return v; };

/** Fill in a place's defaults and reject anything that isn't real. */
export function resolve(recipe = {}) {
  const name = oneOf('place', recipe.place ?? 'falls', [...Object.keys(PLACES), 'endless']);
  if (name === 'endless' && recipe.seed !== undefined && !Number.isInteger(recipe.seed)) throw new Error(`An endless seed must be a whole number, got ${recipe.seed}`);
  const place = placeOf({ ...recipe, place: name });
  const q = { seed: 1, fps: 30, crew: 1, ...place.defaults, ...Object.fromEntries(Object.entries(recipe).filter(([, v]) => v !== undefined)), place: place.id };
  oneOf('style', q.style, Object.keys(STYLES)); oneOf('palette', q.palette, Object.keys(PALETTES)); if (!q.size) oneOf('format', q.format, Object.keys(FORMATS));
  [].concat(q.actor).forEach((a) => oneOf('actor', a, ACTORS));
  num('seconds', q.seconds, 2, 60); num('fps', q.fps, 10, 60); num('crew', q.crew, 1, 8); num('seed', q.seed, 0, 1e9);
  q.id ??= [q.place, q.style, q.palette, q.seed].join('-');
  return q;
}

/** How big to draw it to be sharp when shown `shown` screen pixels wide, keeping drawn pixels whole. */
export function fit(recipe, shown) {
  const cell = STYLES[recipe.style].cell, [width] = recipe.size ?? FORMATS[recipe.format];
  let scale = Math.min(1, shown / width);
  if (cell >= 3 && cell * scale >= 1) scale = Math.floor(cell * scale) / cell;
  return Math.max(0.25, scale);
}

/** Browser: draw a loop into a canvas. `loop.draw(u)` takes loop time 0..1. */
export function createLoop(canvas, recipe, shared) { const q = resolve(recipe); return createEngine(canvas, q, placeOf(q), shared); }

/** A random but valid recipe. */
export function randomRecipe(seed) {
  const r = rng(seed + 1), place = r.pick(Object.keys(PLACES));
  return { place, style: r.pick(Object.keys(STYLES)), palette: r.pick(Object.keys(PALETTES)), actor: r.pick(ACTORS), format: r.pick(Object.keys(FORMATS)), seed: Math.floor(r() * 9999), crew: r() < 0.7 ? PLACES[place].defaults.crew ?? 1 : 3 };
}
