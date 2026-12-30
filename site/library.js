import { $, reduced, filmLink, loadFilms, message } from './common.js';

// What an agent needs to start making films of its own.
const SKILL = `Read https://raw.githubusercontent.com/amoreX/tinyloops/main/skills/tinyloops/SKILL.md and follow it to make me a tinyloops film.

My idea: `;
let copied;
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(SKILL);
  } catch {
    prompt('Copy this and give it to your agent:', SKILL.replace('\n\n', ' '));
    return;
  }
  $('copy').textContent = 'Copied';
  clearTimeout(copied);
  copied = setTimeout(() => $('copy').textContent = 'Copy skill', 2000);
};

const grid = $('films');
const visible = new Map();
let playing = !reduced.matches;

// Even a tall display with the entire collection in view has a decoder budget.
function update() {
  const ranked = [...visible].sort((a, b) => b[1] - a[1]);
  for (const [index, [video]] of ranked.entries()) {
    if (!playing || document.hidden || index >= 10) {
      video.pause();
    } else if (video.paused) {
      if (!video.src) video.src = video.dataset.src;
      video.play().catch(() => {}); // the poster stays if the browser won't autoplay
    }
  }
}

reduced.onchange = () => {
  playing = !reduced.matches;
  update();
};
document.addEventListener('visibilitychange', update);

const observer = new IntersectionObserver(entries => {
  for (const { target, intersectionRatio } of entries) {
    if (intersectionRatio > 0 && target.isConnected) visible.set(target, intersectionRatio);
    else {
      visible.delete(target);
      target.pause();
    }
  }
  update();
}, { threshold: [0, .001, .25, .5, .75, 1] });

function entry(film) {
  const item = document.createElement('div');
  item.className = 'entry';
  item.role = 'listitem';
  item.innerHTML = `<a>
    <div class="frame"></div>
    <div class="caption"><strong></strong><span></span></div>
  </a>`;
  item.querySelector('a').href = filmLink(film);
  item.querySelector('strong').textContent = film.name;
  item.querySelector('span').textContent = film.style;
  const frame = item.querySelector('.frame');
  frame.style.aspectRatio = film.width + '/' + film.height;
  if (film.score) drawn(film, frame);
  else filmed(film, frame);
  return item;
}

// Each tile waits in another of the loader's seven styles.
let looks = 0;
const waiting = () => `<i class="wait" aria-hidden="true"><b style="--look: ${looks++ * 3 % 7}"></b></i>`;

function filmed(film, frame) {
  frame.innerHTML = `${waiting()}<img loading="lazy" alt="">
    <video muted playsinline loop preload="none" aria-hidden="true"></video>`;
  const img = frame.querySelector('img'), video = frame.querySelector('video');
  img.onload = () => frame.querySelector('.wait')?.remove();
  img.onerror = () => {
    img.onload();
    img.remove();
    frame.prepend('Open film');
  };
  if (film.poster) img.src = film.poster;
  else img.onerror();
  video.muted = true;
  video.onplaying = () => video.classList.add('ready');
  video.dataset.src = film.preview;
  video.onerror = () => {
    observer.unobserve(video);
    visible.delete(video);
    video.remove();
    if (!img.isConnected) frame.textContent = 'Preview unavailable';
  };
  observer.observe(video);
}

function drawn(film, frame) {
  const canvas = document.createElement('canvas');
  canvas.ariaHidden = 'true';
  frame.style.background = film.colour;
  frame.innerHTML = waiting();
  frame.append(canvas);
  frame.closest('.entry').canvas = canvas;
}

// Place each film in the shortest column. DOM and keyboard order stay top to
// bottom, then left to right for films starting at the same height.
let heights = [], step = 0, wide = 0;
function add(items) {
  const sizes = items.map(item => item.getBoundingClientRect().height);
  items.forEach((item, i) => {
    const y = Math.min(...heights), column = heights.indexOf(y);
    item.style.left = column * step + 'px';
    item.style.top = y + 'px';
    item.y = y;
    heights[column] += sizes[i];
  });
  grid.style.height = Math.max(...heights) + 'px';
}
function layout() {
  const style = getComputedStyle(grid);
  const columns = Number(style.getPropertyValue('--columns'));
  step = (grid.clientWidth + parseFloat(style.columnGap)) / columns;
  wide = step - parseFloat(style.columnGap);
  heights = Array(columns).fill(0);
  add(Array.from(grid.children));
}

const films = (await loadFilms()).filter(film => !film.version);
grid.replaceChildren(...films.map(entry));
if (films.length) {
  layout();
  let width = grid.clientWidth;
  new ResizeObserver(() => {
    if (grid.clientWidth === width) return; // only taller
    width = grid.clientWidth;
    layout();
    endless?.tiles.place([...grid.children].filter(item => item.canvas).map(spot));
    grow();
  }).observe(grid);
  up();
  // The filmed ones come first; the rest can wait until they are up.
  if (document.readyState === 'complete') begin();
  else addEventListener('load', begin, { once: true });
}

// Leave the loader once the first screen has its pictures.
async function up() {
  const first = [...grid.querySelectorAll('img')].filter(img => img.getBoundingClientRect().top < innerHeight);
  await Promise.race([Promise.allSettled(first.map(img => img.decode())), new Promise(done => setTimeout(done, 3000))]);
  window.loader?.done();
  grid.classList.add('up'); // now there is time to fetch what waiting tiles show
}

// After the filmed ones, new worlds are made for as long as someone keeps scrolling.
// Each visit starts somewhere else. Coming back from a film returns to the same place.
let endless, first, made = 0;
async function begin() {
  let saved;
  try {
    const back = performance.getEntriesByType('navigation')[0]?.type !== 'navigate' || document.referrer.startsWith(location.origin + '/film/');
    if (back) saved = JSON.parse(sessionStorage.getItem('library'));
  } catch {}
  try {
    const [{ WORLDS, filmOf }, tiles] = await Promise.all([import('./endless.js'), import('./tiles.js')]);
    if (!await tiles.start()) return; // nothing to draw them with: the filmed ones are all there is
    endless = { WORLDS, filmOf, tiles };
  } catch (error) {
    console.warn('No new worlds', error);
    return;
  }
  first = saved?.first ?? Math.floor(Math.random() * endless.WORLDS);
  if (saved) {
    more(Math.min(saved.made, 600));
    if (saved.y > scrollY) scrollTo(0, saved.y);
  }
  grow();
  look();
  addEventListener('scroll', () => { grow(); look(); }, { passive: true });
  addEventListener('resize', look);
  addEventListener('pagehide', () => {
    try { sessionStorage.setItem('library', JSON.stringify({ first, made, y: scrollY })); } catch {}
  });
}
function more(count) {
  const batch = Array.from({ length: count }, () => endless.filmOf((first + made++) % endless.WORLDS));
  const items = batch.map(entry);
  grid.append(...items);
  add(items);
  endless.tiles.add(items.map((item, i) => ({ ...spot(item), recipe: batch[i].recipe })));
}
const spot = item => ({ canvas: item.canvas, y: item.y, width: wide });
// What part of the grid is on screen.
const look = () => endless.tiles.look(-grid.getBoundingClientRect().top, innerHeight);
function grow() {
  if (!endless) return;
  const top = grid.getBoundingClientRect().top;
  while (top + Math.min(...heights) < innerHeight * 4) more(6);
}
