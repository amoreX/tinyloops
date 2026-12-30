import { ACTORS, FORMATS, PALETTES, STYLES } from '/src/index.js';
import { world } from '/src/endless/index.js';
import { STYLE_NAMES } from '/src/names.js';
import { $ } from './common.js';

const cap = text => text[0].toUpperCase() + text.slice(1);
const most = { seasons: 1, snowglobe: 3, caravan: 4 };
// What the colours look like, in words.
const COLOURS = {
  grotto: 'Violet night', tide: 'Stormy grey', alpine: 'Snow white', neon: 'Neon pink', meadow: 'Spring green',
  dune: 'Desert orange', trench: 'Deep blue', ember: 'Lava red', steel: 'Sky blue', picnic: 'Peach and teal',
  parlour: 'Brick red', orchard: 'Olive green', dotmatrix: 'Lime', bubblegum: 'Candy pink',
  sakura: 'Blossom pink', citrus: 'Teal and orange', popsicle: 'Pool blue', royal: 'Royal purple',
};

// One line per setting: step through the options, or click the name for a menu.
// `change` receives only what is different.
export function editor(get, change) {
  const { place, seed } = get();
  const limit = place === 'endless' ? world(seed).most : most[place] ?? 6;
  const settings = {
    style: ['Style', Object.keys(STYLES).map(key => [key, STYLE_NAMES[key]])],
    palette: ['Colours', Object.keys(PALETTES).map(key => [key, COLOURS[key] ?? cap(key)])],
    actor: ['Who', ACTORS.map(key => [key, cap(key)])],
    format: ['Shape', Object.keys(FORMATS).map(key => [key, key === 'story' ? 'Tall' : cap(key)])],
  };
  if (limit > 1) settings.crew = ['How many', Array.from({ length: limit }, (_, i) => [i + 1, String(i + 1)])];

  const lines = Object.entries(settings).map(([key, [title, options]]) => {
    const line = document.createElement('div');
    line.className = 'line';
    line.innerHTML = `<span></span>
      <button type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg></button>
      <label class="menu"><b></b><select></select></label>
      <button type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5 7 7-7 7"/></svg></button>`;
    const [previous, next] = line.querySelectorAll('button');
    const menu = line.querySelector('.menu'), text = line.querySelector('b'), select = line.querySelector('select');
    line.querySelector('span').textContent = title;
    previous.ariaLabel = 'Previous ' + title.toLowerCase();
    next.ariaLabel = 'Next ' + title.toLowerCase();
    select.ariaLabel = title;
    select.dataset.key = key;
    select.append(...options.map(([value, name]) => new Option(name, value)));

    const chosen = () => [get()[key]].flat();
    const step = way => {
      const at = options.findIndex(([value]) => value === chosen()[0]);
      change({ [key]: options[(at + way + options.length) % options.length][0] });
    };
    previous.onclick = () => step(-1);
    next.onclick = () => step(1);
    select.onchange = () => change({ [key]: options[select.selectedIndex][0] });
    // Browsers mark a menu as keyboard-focused even after a mouse click.
    menu.addEventListener('pointerdown', () => menu.classList.add('pointed'));
    menu.addEventListener('keydown', () => menu.classList.remove('pointed'));
    return {
      line,
      paint() {
        const now = chosen();
        text.textContent = options.filter(([value]) => now.includes(value)).map(([, name]) => name).join(', ');
        select.selectedIndex = now.length > 1 ? -1 : options.findIndex(([value]) => value === now[0]);
      },
    };
  });
  $('editor').replaceChildren(...lines.map(({ line }) => line));
  return () => lines.forEach(({ paint }) => paint());
}
