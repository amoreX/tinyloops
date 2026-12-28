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
    <div class="frame">
      <img loading="lazy" alt="">
      <video muted playsinline loop preload="none" aria-hidden="true"></video>
    </div>
    <div class="caption"><strong></strong><span></span></div>
  </a>`;
  item.querySelector('a').href = filmLink(film);
  item.querySelector('strong').textContent = film.name;
  item.querySelector('span').textContent = film.style;
  const frame = item.querySelector('.frame');
  frame.style.aspectRatio = film.width + '/' + film.height;
  const img = frame.querySelector('img'), video = frame.querySelector('video');
  img.onerror = () => {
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
  return item;
}

// Place the next film in the shortest column. DOM and keyboard order stay
// top to bottom, then left to right for films starting at the same height.
function layout() {
  const style = getComputedStyle(grid);
  const columns = Number(style.getPropertyValue('--columns'));
  const step = (grid.clientWidth + parseFloat(style.columnGap)) / columns;
  const heights = Array(columns).fill(0);
  const items = Array.from(grid.children);
  const sizes = items.map(item => item.getBoundingClientRect().height);
  items.forEach((item, i) => {
    const y = Math.min(...heights), column = heights.indexOf(y);
    item.style.left = column * step + 'px';
    item.style.top = y + 'px';
    heights[column] += sizes[i];
  });
  grid.style.height = Math.max(...heights) + 'px';
}
const resize = new ResizeObserver(layout);
resize.observe(grid);

const films = (await loadFilms()).filter(film => !film.version);
grid.replaceChildren(...films.map(entry));
for (const child of grid.children) resize.observe(child);
if (films.length) layout();
