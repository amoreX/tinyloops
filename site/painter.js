import { STYLES, createLoop, createRenderer } from '/src/index.js';

/*
 * Draws every generated film in the library, live. One renderer does all the drawing and each
 * frame is copied into its tile. Films are built just before they scroll in and let go after
 * they scroll out, so the page can go on forever. Runs in a worker (painter-worker.js), where
 * building a scene can't hold up scrolling, or in the page where a browser can't do that.
 */
const FRAME = 1000 / 30, KEEP = 24, SETTLE = 160;

export function painter(sheet, tell) {
  const renderer = createRenderer(sheet); // throws without WebGL
  const tiles = new Map();
  const gl = renderer.getContext();
  let left = [], frame = 0, busy = null, loading = false, scrolled = 0;
  let top = 0, high = 1, dpr = 1, still = false, hidden = false;

  const away = t => Math.max(t.y - (top + high), top - (t.y + t.height), 0); // 0 on screen
  const near = () => [...tiles.values()].filter(t => t.canvas && !t.broken && away(t) < high * 1.1);

  function scaleOf({ recipe, size, width }) {
    const { cell } = STYLES[recipe.style], scale = Math.min(1, width * Math.min(dpr, 2) / size[0]);
    return Math.max(.2, cell >= 3 && cell * scale >= 1 ? Math.floor(cell * scale) / cell : scale);
  }
  function free(tile) {
    tile.loop?.dispose();
    tile.loop = null;
  }
  // Let go of what has scrolled away. Its last picture stays for a while, then goes too.
  function tidy() {
    for (const tile of tiles.values()) {
      if (tile.loop && away(tile) > high * 1.4) {
        free(tile);
        left = left.filter(t => t !== tile);
        left.push(tile);
      }
    }
    left = left.filter(t => !t.loop);
    while (left.length > KEEP) {
      const tile = left.shift();
      tile.canvas = tile.ink = null;
      tile.ready = false;
      tell(tile.id, false);
    }
  }
  function build(tile) {
    tile.scale = scaleOf(tile);
    try {
      tile.loop = createLoop(sheet, { ...tile.recipe, scale: tile.scale }, renderer);
    } catch (error) {
      console.warn('Could not draw world ' + tile.recipe.seed, error);
      tile.broken = true;
      return;
    }
    const { width, height } = tile.loop, { loop } = tile;
    if (sheet.width < width || sheet.height < height) {
      renderer.setSize(Math.max(sheet.width, width), Math.max(sheet.height, height), false);
    }
    loading = true;
    loop.ready().catch(() => {}).then(() => {
      loading = false;
      loop.compiled = true;
      // three.js drops a shader when nothing uses it. Keep them: the next film needs the same ones.
      for (const program of renderer.info.programs) {
        if (!program.kept) {
          program.kept = true;
          program.usedTimes++;
        }
      }
      wake();
    });
  }
  function draw(tile, now) {
    const { loop, canvas, recipe } = tile, { width, height } = loop;
    loop.draw(still ? .3 : (now / 1000 / recipe.seconds + recipe.seed * .37) % 1);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    tile.ink ??= canvas.getContext('2d', { alpha: false });
    tile.ink.drawImage(sheet, 0, sheet.height - height, width, height, 0, 0, width, height);
    tile.at = now;
    if (!tile.ready) {
      tile.ready = true;
      tell(tile.id, true);
    }
  }

  function wake() {
    if (!frame && !hidden) {
      frame = requestAnimationFrame(tick);
    }
  }
  // Has the graphics chip finished what it was last given? Piling on more would hold up the page.
  function caughtUp() {
    if (!busy) return true;
    if (gl.clientWaitSync(busy, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
    gl.deleteSync(busy);
    busy = null;
    return true;
  }
  function tick() {
    frame = requestAnimationFrame(tick);
    if (!caughtUp()) return;
    const now = performance.now(), moving = now - scrolled < SETTLE;
    const close = near().sort((a, b) => away(a) - away(b));
    const missing = close.find(t => !t.loop), fresh = close.find(t => t.loop?.compiled && !t.loop.drawn);
    if (fresh) {
      fresh.loop.drawn = true;
      draw(fresh, now);
    } else if (missing && !loading) {
      build(missing);
    } else if (still) {
      if (!missing && !loading) { // one picture each is enough
        cancelAnimationFrame(frame);
        frame = 0;
      }
      return;
    } else {
      // Scrolling comes first: one film per frame until it settles.
      const due = close.filter(t => t.loop?.drawn && !away(t) && now - t.at >= FRAME - 5).sort((a, b) => a.at - b.at);
      for (const tile of due.slice(0, moving ? 1 : 6)) {
        draw(tile, now);
        if (performance.now() - now > 8) break;
      }
      if (!due.length) return;
    }
    busy = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }

  return {
    add(list) {
      for (const { id, canvas, recipe, size, y, width } of list) {
        tiles.set(id, { id, canvas, recipe, size, y, width, height: width * size[1] / size[0], loop: null, at: 0 });
      }
      wake();
    },
    /** A blank canvas for a film whose last picture was dropped. */
    refill({ id, canvas }) {
      tiles.get(id).canvas = canvas;
      wake();
    },
    /** The layout changed: redraw anything that is now a different size. */
    place(list) {
      for (const { id, y, width } of list) {
        const tile = tiles.get(id);
        Object.assign(tile, { y, width, height: width * tile.size[1] / tile.size[0] });
        if (tile.loop && Math.abs(scaleOf(tile) / tile.scale - 1) > .15) free(tile);
      }
      wake();
    },
    look(view) {
      if (view.top !== top) scrolled = performance.now();
      ({ top, high, dpr } = view);
      tidy();
      wake();
    },
    rest(state) {
      if (still !== state.still) for (const tile of tiles.values()) free(tile);
      ({ still, hidden } = state);
      if (hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else wake();
    },
  };
}
