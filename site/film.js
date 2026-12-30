import { $, copy, reduced, loadFilms, filmLink, message } from './common.js';
import { keyboard } from './keyboard.js';
import { soundtrack } from './sound.js';

// Sound stays the way it was last left.
const remembered = () => { try { return localStorage.getItem('sound'); } catch { return null; } };
const remember = value => { try { localStorage.setItem('sound', value); } catch {} };

// What an edit can change, and the edits kept in this browser.
const PARTS = ['style', 'palette', 'actor', 'crew', 'format'];
const same = (a, b) => PARTS.every(part => String(a[part]) === String(b[part]));
function keep(film, recipe) {
  try {
    if (recipe) localStorage.setItem('edit:' + film.id, JSON.stringify(Object.fromEntries(PARTS.map(part => [part, recipe[part]]))));
    else localStorage.removeItem('edit:' + film.id);
    return true;
  } catch {
    return false;
  }
}
async function keptEdit(film) {
  try {
    const parts = JSON.parse(localStorage.getItem('edit:' + film.id));
    if (!parts) return film.recipe;
    const { resolve } = await import('/src/index.js');
    return resolve({ ...film.recipe, ...parts }); // refuses anything it doesn't know
  } catch {
    return film.recipe;
  }
}
const canMake = 'VideoEncoder' in window && 'AudioEncoder' in window;

const id = new URLSearchParams(location.search).get('id');
const world = id?.match(/^endless-(\d{1,6})$/);
if (world) {
  // A generated film: its number is all there is to load.
  try {
    const { WORLDS, filmOf } = await import('./endless.js');
    const n = world[1] % WORLDS;
    message();
    await openFilm(filmOf(n), [filmOf((n + WORLDS - 1) % WORLDS), filmOf((n + 1) % WORLDS)]);
  } catch (error) {
    console.warn(error);
    message('Couldn’t load the film.', 'Try again', () => location.reload());
  }
} else {
  const films = await loadFilms();
  const film = films.find(f => f.id === id);
  if (film) {
    const row = films.filter(f => !f.version);
    const at = row.findIndex(f => f.recipe.place === film.recipe.place);
    await openFilm(film, row.length < 2 ? [] : [row[(at - 1 + row.length) % row.length], row[(at + 1) % row.length]]);
  } else if (films.length) message('Film not found.', 'Browse films', () => location.assign('/'));
}

async function openFilm(film, beside) {
  film.recipe = { crew: 1, ...film.recipe };
  let kept = await keptEdit(film), recipe = kept;
  const title = film.name + ' · ' + film.style + ' · tinyloops';
  const description = film.where + '. Play with the 3D scene or watch the ' + film.recipe.seconds + '-second loop.';
  document.title = title;
  document.querySelector('meta[name="description"]').content = description;
  document.querySelector('meta[property="og:title"]').content = title;
  document.querySelector('meta[property="og:description"]').content = description;
  const url = document.querySelector('meta[property="og:url"]');
  const image = document.querySelector('meta[property="og:image"]');
  if (url) {
    url.content = new URL(filmLink(film), url.content).href;
    if (image && film.poster) image.content = new URL(film.poster, url.content).href;
  }
  $('film').style.setProperty('--ratio', film.width / film.height);
  $('name').textContent = film.name;
  beside.forEach((other, i) => {
    const link = $(['prev', 'next'][i]);
    link.href = filmLink(other);
    link.title = other.name + ', ' + other.style;
  });
  $('browse').hidden = !beside.length;
  let canvas = $('scene');
  const video = $('video'), time = $('time'), sound = $('sound');
  canvas.setAttribute('aria-label', film.name + ', interactive scene');
  video.setAttribute('aria-label', film.name + ', video');
  if (film.poster) {
    $('poster').src = video.poster = film.poster;
    $('poster').onerror = () => { $('poster').hidden = true; };
  } else {
    $('poster').hidden = true;
    $('stage').style.background = film.colour ?? '';
  }
  $('film').hidden = false;

  let score;
  const wav = async () => {
    score ??= film.sound
      ? fetch(film.sound).then(response => response.ok ? response.arrayBuffer() : Promise.reject(new Error('The sound didn’t load.')))
      : import('./compose.js').then(({ compose }) => compose(film));
    score.catch(() => { score = null; }); // so it can be tried again
    return (await score).slice(0); // whoever decodes it takes the bytes
  };
  const music = soundtrack(film.sound ?? wav, () => syncMusic());
  let live, watching = false, playing = !reduced.matches, audible = remembered() !== 'off';
  let saving = false, mounted = 0, sharp = 0, paint, movie = null;
  const changed = () => !same(recipe, film.recipe);
  const leaving = event => event.preventDefault();
  let u = 0, last = 0, frame, seeking = false;

  function position(value) {
    u = value;
    time.value = u;
    time.style.setProperty('--at', u * 100 + '%');
  }
  function tick(now) {
    const dt = (now - last) / 1000;
    last = now;
    if (watching) {
      if (video.duration) position(video.currentTime / video.duration);
    } else {
      try {
        position(live.step(u, dt, true));
        music.follow(live.clock.rate, u);
        live.draw(u);
      } catch (error) {
        fallback(error);
        return;
      }
    }
    frame = requestAnimationFrame(tick);
  }
  function syncMusic() {
    if (audible && playing && !watching && !seeking && !saving && !document.hidden) music.start(u);
    else music.stop();
  }
  function sync() {
    cancelAnimationFrame(frame);
    $('play').classList.toggle('paused', !playing);
    $('play').ariaLabel = $('play').title = playing ? 'Pause' : 'Play';
    video.muted = !audible;
    syncMusic();
    const running = playing && !document.hidden && !seeking && !saving;
    if (!running || !watching) video.pause();
    if (!running || (!live && !watching)) return;
    if (watching) {
      video.play().catch(error => {
        if (error.name === 'NotAllowedError' && !video.muted) {
          video.muted = true; // sound joins in after the first click
          video.play().catch(() => {});
        }
      });
    }
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function wake() {
    if (!playing) {
      playing = true;
      sync();
    }
  }
  function mode(watch) {
    watching = watch;
    canvas.hidden = watch;
    video.hidden = !watch;
    buttons();
    $('play').disabled = sound.disabled = time.disabled = $('full').disabled = false;
    $('status').classList.remove('loading');
    $('status').textContent = live ? '' : 'The 3D scene is unavailable. Showing the video instead.';
    if (watch) {
      if (!video.src || video.error) video.src = film.url;
      if (video.duration) video.currentTime = u * video.duration;
    } else live.draw(u);
    sync();
    window.loader?.done();
  }
  function fallback(error) {
    console.warn('Live scene unavailable', error);
    const scene = live;
    live = null;
    scene?.dispose();
    recipe = kept = film.recipe; // only the original has a video to show
    $('film').style.setProperty('--ratio', film.width / film.height);
    editing(false);
    if (film.url) return mode(true);
    canvas.hidden = true;
    $('status').classList.remove('loading');
    $('status').textContent = 'This film is drawn live, and this browser can’t draw it. The ones at the top of the library have videos.';
    window.loader?.done();
  }
  video.onloadedmetadata = () => { video.currentTime = u * video.duration; };
  video.onerror = () => {
    if (!watching) return;
    playing = false;
    sync();
    $('play').disabled = sound.disabled = time.disabled = true;
    $('status').textContent = 'The video couldn’t load. Try downloading the MP4.';
    video.hidden = true;
  };
  $('play').onclick = () => {
    playing = !playing;
    sync();
  };
  time.oninput = () => {
    seeking = true;
    sync();
    position(Math.min(.9999, Number(time.value)));
    if (watching) {
      if (video.duration) video.currentTime = u * video.duration;
    } else live.draw(u);
  };
  time.onchange = time.onpointercancel = time.onblur = () => {
    if (!seeking) return;
    seeking = false;
    sync();
  };
  function paintSound() {
    sound.setAttribute('aria-pressed', audible);
    sound.title = audible ? 'Mute' : 'Unmute';
  }
  async function listen() {
    if (!audible || watching) return;
    try {
      await music.enable();
      syncMusic();
    } catch {
      audible = false;
      paintSound();
      $('status').textContent = 'Sound couldn’t load. Try turning it on again.';
    }
  }
  sound.onclick = () => {
    audible = !audible;
    remember(audible ? 'on' : 'off');
    paintSound();
    sync();
    listen();
  };
  // Sound is on by default, but a browser may keep it silent until someone interacts.
  for (const type of ['pointerup', 'keydown']) {
    document.addEventListener(type, () => {
      if (watching && audible) video.muted = false;
      else listen();
    }, { once: true, capture: true });
  }
  paintSound();
  fullscreen();

  reduced.onchange = () => {
    if (reduced.matches) {
      playing = false;
      sync();
    }
  };
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', event => {
    cancelAnimationFrame(frame);
    music.stop();
    video.pause();
    if (!event.persisted) {
      live?.dispose();
      live = null;
    }
  });
  window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target !== document.body) return;
    if (event.key === 'ArrowLeft') $('prev').click();
    if (event.key === 'ArrowRight') $('next').click();
    if (event.key === ' ') {
      event.preventDefault();
      $('play').click();
    }
  });

  const finished = new Set();
  function complete(key) {
    finished.add(key);
    const item = [...$('tries').children].find(li => li.dataset.key === key);
    if (!item) return;
    $('done').textContent = 'Completed. ' + item.textContent;
    check(item);
  }
  function check(item) {
    item.classList.add('did');
    const label = document.createElement('span');
    label.className = 'sr';
    label.textContent = 'Completed. ';
    item.prepend(label);
  }

  // Draw at the size it is shown, so full screen stays sharp.
  const shown = () => $('stage').clientWidth * Math.min(devicePixelRatio, 2);
  async function mount() {
    const turn = ++mounted;
    try {
      const [{ createLive }, { FORMATS, fit }] = await Promise.all([import('/src/live.js'), import('/src/index.js')]);
      if (turn !== mounted) return;
      const [width, height] = recipe.size ?? FORMATS[recipe.format];
      $('film').style.setProperty('--ratio', width / height);
      sharp = fit(recipe, shown());
      // A new scene needs a new canvas; the old one stays up until the first frame is ready.
      const old = live, fresh = old ? canvas.cloneNode() : canvas;
      if (old) canvas.after(fresh);
      const next = createLive(fresh, { ...recipe, scale: sharp }, {
        onTouch: wake, onTry: complete,
        onSound(name, options) {
          if (audible && playing && !watching && !document.hidden) music.effect(name, options);
        },
      });
      next.draw(u);
      if (old) {
        canvas.remove();
        old.dispose();
      }
      canvas = fresh;
      live = next;
      $('tries').replaceChildren(...live.tries.map(([key, text]) => {
        const item = document.createElement('li');
        item.dataset.key = key;
        item.textContent = text;
        if (finished.has(key)) check(item);
        return item;
      }));
      keyboard(canvas, $('cursor'), live, wake);
      canvas.addEventListener('webglcontextlost', () => {
        if (live === next) fallback('WebGL context lost');
      });
      mode(false);
      listen();
    } catch (error) {
      if (turn === mounted) fallback(error);
    }
  }
  mount();

  // The whole player goes full screen, controls included. Where the browser
  // can't (iPhone), it fills the window instead.
  function fullscreen() {
    const player = document.querySelector('.player'), button = $('full');
    let idle;
    function stir() {
      player.classList.remove('idle');
      clearTimeout(idle);
      if (player.classList.contains('full')) idle = setTimeout(() => {
        if (playing && !player.querySelector('#controls :focus-visible')) player.classList.add('idle');
      }, 2200);
    }
    async function show(on) {
      player.classList.toggle('full', on);
      document.documentElement.classList.toggle('filled', on);
      button.title = button.ariaLabel = on ? 'Exit full screen' : 'Full screen';
      button.setAttribute('aria-pressed', on);
      stir();
      if (!live) return;
      const { fit } = await import('/src/index.js');
      if (on && live && fit(recipe, shown()) > sharp * 1.1) mount();
    }
    button.onclick = async () => {
      if (document.fullscreenElement) return document.exitFullscreen();
      if (player.classList.contains('full')) return show(false);
      try {
        await player.requestFullscreen();
      } catch {
        show(true);
      }
    };
    document.addEventListener('fullscreenchange', () => show(document.fullscreenElement === player));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !document.fullscreenElement && player.classList.contains('full')) show(false);
      stir();
    });
    for (const type of ['pointermove', 'pointerdown']) player.addEventListener(type, stir, { capture: true });
  }

  // The film's own video is on the site. Any other is made here, when someone asks for it.
  function made() {
    return changed() || !film.url;
  }
  async function make(event) {
    const link = $('download');
    if (link.download || !made()) return; // it is there to take
    event.preventDefault();
    if (saving) return;
    saving = true;
    sync();
    buttons();
    addEventListener('beforeunload', leaving);
    $('status').textContent = '';
    link.textContent = 'Making 0%';
    try {
      const { makeMp4 } = await import('./mp4.js');
      const file = await makeMp4(recipe, await wav(), done => { link.textContent = 'Making ' + Math.round(done * 100) + '%'; });
      movie = URL.createObjectURL(file);
    } catch (error) {
      console.warn(error);
      $('status').textContent = 'Couldn’t make the video. ' + error.message;
    }
    removeEventListener('beforeunload', leaving);
    link.textContent = 'Download MP4';
    saving = false;
    sync();
    buttons();
    if (movie) link.click();
  }
  $('download').onclick = make;

  const slug = film.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  // This loop, edits and all, for someone else's page.
  function code() {
    const { id, fps, ...parts } = recipe;
    return `<canvas id="tinyloops-${slug}"></canvas>
<script type="module">
  import { play } from '${location.origin}/src/embed.js';
  play('#tinyloops-${slug}', ${JSON.stringify(parts)});
</script>
`;
  }
  $('code').onclick = () => copy($('code'), code(), 'Copy this into your page:');

  // A change is only tried on. Save keeps it, in this browser; anything else drops it.
  function change(part) {
    recipe = { ...recipe, ...part };
    drop();
    $('status').textContent = '';
    paint();
    buttons();
    mount();
  }
  function drop() {
    if (movie) URL.revokeObjectURL(movie);
    movie = null;
  }
  function editing(open) {
    $('editor').hidden = !open;
    $('film').classList.toggle('editing', open);
    buttons();
  }
  function buttons() {
    const open = !$('editor').hidden, unsaved = !same(recipe, kept), link = $('download');
    $('tasks').hidden = open || watching || !live;
    $('edit').hidden = !live || !paint;
    $('edit').textContent = !open ? 'Edit' : unsaved ? 'Discard' : 'Done';
    $('edit').setAttribute('aria-expanded', open);
    $('save').hidden = !unsaved;
    $('undo').hidden = !open || !changed();
    $('code').hidden = open || unsaved || !live;
    link.hidden = open || unsaved || made() && (!canMake || !live);
    link.href = (made() ? movie : film.url) ?? '#';
    if (!made()) link.download = '';
    else if (movie) link.download = 'tinyloops-' + slug + '.mp4';
    else link.removeAttribute('download');
    for (const control of [...$('editor').querySelectorAll('button, select'), $('edit'), $('save'), $('undo')]) control.disabled = saving;
  }
  $('undo').onclick = () => change(film.recipe);
  $('edit').onclick = () => {
    const open = $('editor').hidden;
    if (!open && !same(recipe, kept)) change(kept);
    editing(open);
  };
  $('save').onclick = () => {
    kept = recipe;
    const stored = keep(film, changed() ? kept : null);
    editing(false);
    $('status').textContent = !changed() ? 'Back to the original.' : stored ? 'Saved in this browser.' : 'Saved until you leave this page.';
    $('edit').focus({ preventScroll: true });
  };
  import('./edit.js').then(({ editor }) => {
    paint = editor(() => recipe, change);
    paint();
    buttons();
  });
}
