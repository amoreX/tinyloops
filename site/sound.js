import { makeSfx } from '/src/play/sfx.js';

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(response.statusText);
  return response.arrayBuffer();
}

// `from` is an address, or a function that returns the sound file's bytes.
// Decode only on request. Each new source starts at the current loop position.
export function soundtrack(from, ready) {
  let context, buffer, source, fx, loading, changed;
  function stop() {
    source?.stop();
    source = null;
  }
  return {
    async enable() {
      if (!context) {
        context = new AudioContext();
        context.onstatechange = () => { if (context.state === 'running') ready(); };
      }
      context.resume(); // browsers hold this until the first click or key press
      fx ??= makeSfx(context);
      if (buffer) return;
      loading ??= (typeof from === 'string' ? download(from) : from()).then(data => context.decodeAudioData(data));
      try {
        buffer = await loading;
      } finally {
        loading = null;
      }
    },
    start(u) {
      stop();
      if (!buffer || context.state !== 'running') return;
      source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(context.destination);
      source.start(0, u * buffer.duration);
      changed = false;
    },
    follow(rate, u) {
      if (!source) return;
      if (Math.abs(rate - 1) > .02) {
        source.playbackRate.value = Math.min(3, Math.max(.2, Math.abs(rate)));
        changed = true;
      } else if (changed) this.start(u);
    },
    effect(name, options) { if (context?.state === 'running') fx?.(name, options); },
    stop,
  };
}
