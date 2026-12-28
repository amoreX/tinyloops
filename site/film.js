import { $, reduced, loadFilms, filmLink, message } from './common.js';
import { keyboard } from './keyboard.js';
import { soundtrack } from './sound.js';

// Sound stays the way it was last left.
const remembered = () => { try { return localStorage.getItem('sound'); } catch { return null; } };
const remember = value => { try { localStorage.setItem('sound', value); } catch {} };

const films = await loadFilms();
const id = new URLSearchParams(location.search).get('id');
const index = films.findIndex(f => f.id === id);
if (index >= 0) openFilm(films[index]);
else if (films.length) message('Film not found.', 'Browse films', () => location.assign('/'));

function openFilm(film) {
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
  const row = films.filter(f => !f.version);
  const at = row.findIndex(f => f.recipe.place === film.recipe.place);
  for (const [key, step] of [['prev', -1], ['next', 1]]) {
    const other = row[(at + step + row.length) % row.length];
    $(key).href = filmLink(other);
    $(key).title = other.name + ', ' + other.style;
  }
  $('browse').hidden = row.length < 2;
  $('download').href = film.url;
  let canvas = $('scene');
  const video = $('video'), time = $('time'), sound = $('sound');
  canvas.setAttribute('aria-label', film.name + ', interactive scene');
  video.setAttribute('aria-label', film.name + ', video');
  if (film.poster) {
    $('poster').src = video.poster = film.poster;
    $('poster').onerror = () => { $('poster').hidden = true; };
  }
  $('film').hidden = false;

  const music = soundtrack(film.sound, () => syncMusic());
  let live, watching = false, playing = !reduced.matches, audible = remembered() !== 'off';
  let recipe = film.recipe, saving = false, mounted = 0, sharp = 0;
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
    $('tasks').hidden = watch || !$('editor').hidden;
    $('play').disabled = sound.disabled = time.disabled = $('full').disabled = false;
    $('status').classList.remove('loading');
    $('status').textContent = live ? '' : 'The 3D scene is unavailable. Showing the video instead.';
    if (watch) {
      if (!video.src || video.error) video.src = film.url;
      if (video.duration) video.currentTime = u * video.duration;
    } else live.draw(u);
    sync();
  }
  function fallback(error) {
    console.warn('Live scene unavailable', error);
    const scene = live;
    live = null;
    scene?.dispose();
    mode(true);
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
  function fit(STYLES) {
    const cell = STYLES[recipe.style].cell, [width] = sizeOf(recipe);
    let scale = Math.min(1, $('stage').clientWidth * Math.min(devicePixelRatio, 2) / width);
    if (cell >= 3 && cell * scale >= 1) scale = Math.floor(cell * scale) / cell;
    return Math.max(.25, scale);
  }
  let sizeOf = () => [film.width, film.height];
  async function mount() {
    const turn = ++mounted;
    try {
      const [{ createLive }, { STYLES, FORMATS }] = await Promise.all([import('/src/live.js'), import('/src/index.js')]);
      if (turn !== mounted) return;
      sizeOf = q => q.size ?? FORMATS[q.format];
      const [width, height] = sizeOf(recipe);
      $('film').style.setProperty('--ratio', width / height);
      sharp = fit(STYLES);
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
      const { STYLES } = await import('/src/index.js');
      if (on && live && fit(STYLES) > sharp * 1.1) mount();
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

  if (film.editable) edit();
  async function edit() {
    const [{ editor }, { resolve }] = await Promise.all([import('./edit.js'), import('/src/index.js')]);
    const key = q => JSON.stringify(Object.entries(q).sort());
    const original = key(film.recipe);
    const paint = editor(() => recipe, change);
    function apply(next) {
      recipe = next;
      const same = key(recipe) === original;
      $('undo').hidden = same;
      $('save').hidden = same;
      $('download').hidden = !same;
      $('download').href = film.url;
      if (live) $('status').textContent = '';
      paint();
    }
    function change(part) {
      apply(resolve({ ...recipe, ...part }));
      mount();
    }
    $('undo').onclick = () => {
      apply(film.recipe);
      mount();
    };
    apply(recipe);
    $('edit').hidden = false;
    $('edit').onclick = () => {
      const open = $('editor').hidden;
      $('editor').hidden = !open;
      $('tasks').hidden = open || watching;
      $('edit').textContent = open ? 'Done' : 'Edit';
      $('edit').setAttribute('aria-expanded', open);
      $('film').classList.toggle('editing', open);
    };
    const leaving = event => event.preventDefault();
    $('save').onclick = async () => {
      const controls = [...$('editor').querySelectorAll('button, select'), $('undo'), $('save')];
      const before = controls.map(c => c.disabled);
      saving = true;
      sync();
      for (const control of controls) control.disabled = true;
      $('save').textContent = 'Saving 0%';
      $('status').textContent = '';
      addEventListener('beforeunload', leaving);
      try {
        const { renderToServer } = await import('/src/browser.js');
        const id = ['mine', recipe.place, recipe.style, recipe.palette, Date.now().toString(36)].join('-');
        const result = await renderToServer({ ...recipe, id }, done => { $('save').textContent = 'Saving ' + Math.round(done * 100) + '%'; });
        if (result.error) throw new Error(result.error);
        $('download').href = result.url;
        $('download').hidden = false;
        $('save').hidden = true;
        $('status').textContent = 'Saved. It’s in your library too.';
      } catch (error) {
        $('status').textContent = 'Couldn’t save the film. ' + error.message;
      }
      removeEventListener('beforeunload', leaving);
      controls.forEach((control, i) => { control.disabled = before[i]; });
      $('save').textContent = 'Save';
      saving = false;
      sync();
    };
  }
}
