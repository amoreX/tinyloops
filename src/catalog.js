import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { STYLE_NAMES } from './names.js';
import { FORMATS, placeOf, resolve } from './index.js';

const read = file => JSON.parse(readFileSync(file, 'utf8'));

// Keep the studio's original slide order, including recipes waiting to be rendered.
export function slides(out) {
  const base = read(new URL('../recipes/gallery.json', import.meta.url)).map(resolve);
  const ids = new Set(base.map(q => q.id));
  const extra = readdirSync(out).filter(f => /^[^.].*\.json$/.test(f))
    .map(f => read(path.join(out, f))).filter(q => placeOf(q) && !ids.has(q.id));
  const stamp = (id, ext) => {
    const file = path.join(out, id + '.' + ext);
    return existsSync(file) ? '/out/' + encodeURIComponent(id) + '.' + ext + '?v=' + Math.floor(statSync(file).mtimeMs) : null;
  };
  return [...base, ...extra].map(recipe => ({
    recipe, name: placeOf(recipe).name, url: stamp(recipe.id, 'mp4'), poster: stamp(recipe.id, 'jpg'),
  }));
}

// Alternate light and dark, tall and wide. New work follows in slide order.
const opening = ['03-snowed-in', '01-glowcap-falls', '05-small-world', '04-walk-up',
  '13-let-him-cook', '06-the-long-way-round', '10-hop-skip', '02-last-light', '12-one-good-tree',
  '09-perpetual-motion', '11-elevenses', '08-hot-lap', '07-sunk-cost'];

// One film per place. Restyled versions stay in out/; locally they can still be
// opened by link, marked so that nothing lists them.
export function catalog(out, local = false) {
  const films = [];
  for (const slide of slides(out)) {
    const { id } = slide.recipe;
    if (!slide.url || !/^[\w-]+$/.test(id)) continue;
    const file = path.join(out, id + '.json');
    if (!existsSync(file)) continue;
    const recipe = resolve(read(file));
    const place = placeOf(recipe);
    const [width, height] = recipe.size ?? FORMATS[recipe.format];
    const film = {
      id, recipe, name: slide.name, where: place.where, style: STYLE_NAMES[recipe.style],
      width, height, poster: slide.poster, url: slide.url,
      preview: slide.url.replace('/out/', '/previews/'), sound: '/sound/' + id + '.m4a',
    };
    if (local) film.editable = true;
    films.push(film);
  }
  const rank = f => opening.includes(f.id) ? opening.indexOf(f.id) : opening.length;
  films.sort((a, b) => rank(a) - rank(b));
  const places = new Set();
  for (const film of films) {
    const { place, seed } = film.recipe, where = place === 'endless' ? place + seed : place;
    if (places.has(where)) film.version = true;
    places.add(where);
  }
  return local ? films : films.filter(film => !film.version);
}
