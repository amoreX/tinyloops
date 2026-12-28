// Everything here is a pure function of loop time `u` in [0,1), so loops always close.
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const fract = (x) => x - Math.floor(x);
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const inOut = (k) => k * k * (3 - 2 * k);
export const easeIn = (k) => k * k;
export const easeOut = (k) => 1 - (1 - k) * (1 - k);
export const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** Ballistic arc from a to b that rises `h` above the straight line. */
export const arc = (a, b, h, k) => { const p = mix3(a, b, k); p[1] += 4 * h * k * (1 - k); return p; };

/** Rises just before `at`, then decays. Wraps around the loop. */
export function pulse(u, at, attack = 0.01, decay = 0.08) {
  const d = fract(u - at + attack);
  if (d < attack) return d / attack;
  const k = (d - attack) / decay;
  return k >= 1 ? 0 : (1 - k) * (1 - k);
}

/** [[start, end, fn(k)], ...] -> result of the segment containing u, k in 0..1 */
export function timeline(u, segs) {
  for (const [a, b, fn] of segs) if (u >= a && u < b) return fn((u - a) / (b - a));
  const s = segs[segs.length - 1];
  return s[2](1);
}

export function rng(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.sign = () => (r() < 0.5 ? -1 : 1);
  return r;
}

export function makeNoise(seed) {
  const r = rng(seed + 77), p = new Uint8Array(512);
  const base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [base[i], base[j]] = [base[j], base[i]]; }
  for (let i = 0; i < 512; i++) p[i] = base[i & 255];
  const f = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const g = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
  const noise = (x, y = 0, z = 0) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
    x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
    const u = f(x), v = f(y), w = f(z), A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
    return lerp(
      lerp(lerp(g(p[AA], x, y, z), g(p[BA], x - 1, y, z), u), lerp(g(p[AB], x, y - 1, z), g(p[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(g(p[AA + 1], x, y, z - 1), g(p[BA + 1], x - 1, y, z - 1), u), lerp(g(p[AB + 1], x, y - 1, z - 1), g(p[BB + 1], x - 1, y - 1, z - 1), u), v), w);
  };
  noise.fbm = (x, y = 0, z = 0, o = 4) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return s; };
  return noise;
}
