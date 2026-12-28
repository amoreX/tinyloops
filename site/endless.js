import { FORMATS } from '/src/core/lists.js';
import { PALETTES } from '/src/core/palettes.js';
import { world } from '/src/endless/index.js';
import { STYLE_NAMES } from '/src/names.js';

// Combinations come back after 222,300 worlds. This stops at the last full round of names.
export const WORLDS = 222264;

/** World n as a film, in the same shape as an entry of films.json. Nothing is stored: n is all it takes. */
export function filmOf(n) {
  const { name, where, music, beats, defaults } = world(n);
  const recipe = { ...defaults, place: 'endless', seed: n, fps: 30 };
  const [width, height] = FORMATS[recipe.format];
  return {
    id: 'endless-' + n, n, recipe, name, where, style: STYLE_NAMES[recipe.style], width, height,
    colour: PALETTES[recipe.palette].bg, score: { id: 'endless', music, beats },
  };
}
