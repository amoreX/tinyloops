import { createLive } from './live.js';
import { FORMATS, fit, resolve } from './index.js';

/*
 * A loop on any page, playable, from a canvas and a recipe:
 *
 *   const loop = play('#tinyloops-touch-grass', { place: 'planet', style: 'lcd' });
 *   loop.stop();
 *
 * It fills the width it is given, loads when it is about to be seen, rests when it isn't, and
 * leaves the page's own scrolling alone.
 */
export function play(target, recipe) {
  const canvas = typeof target === 'string' ? document.querySelector(target) : target;
  if (!canvas) throw new Error('No canvas ' + target);
  const q = resolve(recipe), [width, height] = q.size ?? FORMATS[q.format];
  Object.assign(canvas.style, { display: 'block', width: '100%', aspectRatio: width + '/' + height, touchAction: 'pan-y' });
  // Scrolling past must not zoom, so this comes before the scene's own listener.
  canvas.addEventListener('wheel', event => event.stopImmediatePropagation(), { passive: true });

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let live, frame, last, u = 0, seen = false, touched = false;
  function tick(now) {
    u = live.step(u, (now - last) / 1000, true);
    last = now;
    live.draw(u);
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!seen || document.hidden) return;
    if (!live) {
      const scale = fit(q, canvas.clientWidth * Math.min(devicePixelRatio, 2));
      live = createLive(canvas, { ...q, scale }, { onTouch() { if (!touched) { touched = true; sync(); } } });
      live.draw(u);
    }
    if (still.matches && !touched) return; // until someone plays with it
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const observer = new IntersectionObserver(entries => {
    seen = entries.at(-1).isIntersecting;
    sync();
  }, { rootMargin: '200px' });
  observer.observe(canvas);
  document.addEventListener('visibilitychange', sync);
  still.addEventListener('change', sync);
  return {
    stop() {
      seen = false;
      sync();
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      still.removeEventListener('change', sync);
      live?.dispose();
      live = null;
    },
  };
}
