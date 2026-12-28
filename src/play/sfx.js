// Small synthesised sounds for touching things. Each call is tuned slightly differently, so nothing sounds canned.
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

/** makeSfx(audioContext) -> play(name, { n, v }) where n is a scale step and v a volume. */
export function makeSfx(ac) {
  const out = ac.createGain(); out.gain.value = 0.55; out.connect(ac.destination);
  const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const hz = (n) => 262 * 2 ** ((PENTA[((n % 11) + 11) % 11]) / 12);
  const tone = (type, f0, f1, len, v, at = 0, atk = 0.004) => { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); };
  const hiss = (type, f0, f1, q, len, v, at = 0, atk = 0.004) => { const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.4, len + 0.05); };
  const S = {
    chime: (n) => { const f = hz(n) * 2; tone('sine', f, f, 0.9, 0.28); tone('sine', f * 2.76, f * 2.76, 0.35, 0.09); },
    hop: (n, j) => tone('sine', 300 * j, 620 * j, 0.16, 0.3),
    grab: (n, j) => tone('triangle', 420 * j, 760 * j, 0.09, 0.22),
    throw: (n, j) => { hiss('bandpass', 500 * j, 2400, 1.2, 0.22, 0.2, 0, 0.05); tone('sine', 700 * j, 1150 * j, 0.2, 0.12); },
    thud: (n, j) => { tone('sine', 170 * j, 60, 0.16, 0.5); hiss('lowpass', 700, 200, 0.7, 0.07, 0.25); },
    boing: (n, j) => { [0, 0.09, 0.18].forEach((a, i) => tone('triangle', (180 + i * 50) * j, (420 + i * 40) * j, 0.12, 0.26 - i * 0.07, a)); },
    splash: (n, j) => { hiss('bandpass', 2600 * j, 600, 0.8, 0.32, 0.34); tone('sine', 520 * j, 180, 0.12, 0.2); },
    drip: (n, j) => tone('sine', 520 * j, 1250 * j, 0.07, 0.26),
    bubble: (n, j) => [0, 0.06, 0.13].forEach((a, i) => tone('sine', (300 + i * 110) * j, (760 + i * 160) * j, 0.06, 0.2, a)),
    pop: (n, j) => { tone('square', 900 * j, 200, 0.05, 0.16); hiss('highpass', 1800, 3000, 0.7, 0.05, 0.25); },
    puff: () => hiss('bandpass', 900, 350, 0.6, 0.35, 0.3, 0, 0.03),
    inflate: (n) => tone('sine', 220 * 1.25 ** n, 330 * 1.25 ** n, 0.24, 0.28, 0, 0.03),
    horn: () => { [92, 116, 139].forEach((f) => tone('sawtooth', f, f * 0.98, 1.3, 0.1, 0, 0.12)); },
    whistle: () => { [784, 932, 1175].forEach((f) => { tone('triangle', f, f, 0.16, 0.1); tone('triangle', f, f * 0.97, 0.42, 0.1, 0.22); }); },
    bell: (n, j) => { [1, 2.01, 3.02, 4.2].forEach((m, i) => tone('sine', 640 * j * m, 640 * j * m, 1 - i * 0.2, 0.2 / (i + 1))); },
    coin: (n, j) => { tone('square', 988 * j, 988 * j, 0.06, 0.09); tone('square', 1319 * j, 1319 * j, 0.28, 0.09, 0.07); },
    click: (n, j) => { hiss('highpass', 2500, 4000, 1, 0.025, 0.3); tone('square', 210 * j, 160, 0.03, 0.12); },
    tick: (n, j) => { hiss('bandpass', 2100 * j, 1800, 6, 0.02, 0.45); },
    creak: (n, j) => tone('sawtooth', 130 * j, 210 * j, 0.14, 0.07, 0, 0.03),
    rustle: (n, j) => [0, 0.07, 0.15].forEach((a) => hiss('bandpass', 3800 * j, 5200, 0.9, 0.09, 0.2, a, 0.02)),
    rumble: () => { tone('sine', 62, 34, 0.9, 0.5, 0, 0.05); hiss('lowpass', 160, 70, 0.8, 0.8, 0.5, 0, 0.05); },
    boom: () => { tone('sine', 150, 32, 0.8, 0.8); hiss('lowpass', 1800, 90, 0.7, 0.9, 0.7); [0.15, 0.27, 0.36].forEach((a) => hiss('bandpass', 1200, 500, 1, 0.12, 0.25, a)); },
    sizzle: () => hiss('highpass', 5200, 3000, 0.7, 0.45, 0.2, 0, 0.02),
    zoom: (n, j) => tone('sawtooth', 110 * j, 520 * j, 0.5, 0.08, 0, 0.08),
    snow: () => hiss('lowpass', 1500, 500, 0.6, 0.14, 0.3, 0, 0.015),
    gallop: () => [0, 0.09, 0.24, 0.33, 0.48, 0.57].forEach((a, i) => tone('sine', i % 2 ? 210 : 260, 90, 0.05, 0.35, a)),
    grow: (n) => [0, 1, 2].forEach((i) => tone('sine', hz(n + i * 2), hz(n + i * 2), 0.16, 0.16, i * 0.05)),
    glug: (n, j) => [0, 0.1].forEach((a, i) => tone('sine', (210 + i * 60) * j, (120 + i * 40) * j, 0.1, 0.36, a)),
  };
  const last = {};
  return (name, { n = Math.floor(Math.random() * 8), every = 0.035 } = {}) => { const t = ac.currentTime; if (!S[name] || t - (last[name] ?? -9) < every) return; last[name] = t; S[name](n, 0.88 + Math.random() * 0.24); };
}
