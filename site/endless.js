import { FORMATS, PALETTES, placeOf, resolve } from '/src/index.js';
import { STYLE_NAMES } from '/src/names.js';

// Combinations come back after 58,344 worlds. This stops at the last full round of names.
export const WORLDS = 58296;

/** World n as a film, in the same shape as an entry of films.json. Nothing is stored: n is all it takes. */
export function filmOf(n) {
  const recipe = resolve({ place: 'endless', seed: n });
  const { name, where, music, beats } = placeOf(recipe);
  const [width, height] = FORMATS[recipe.format];
  return {
    id: 'endless-' + n, n, recipe, name, where, style: STYLE_NAMES[recipe.style], width, height,
    colour: PALETTES[recipe.palette].bg, score: { id: 'endless', music, beats },
  };
}
