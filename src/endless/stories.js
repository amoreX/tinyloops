import { TAU, arc, clamp, fract, inOut, lerp, pulse, smooth } from '../core/math.js';

// What the characters do. They keep to a ring of radius 3.3 around the landmark, or to the front.
// `max` is how many characters fit, where that isn't five.
// `story(w, i)` is each character's own moment; `w - i / crew` is the moment everyone shares.
const R = 3.3;
const on = (t, r = R, y = 0) => [-Math.cos(TAU * t) * r, y, Math.sin(TAU * t) * r];
const along = (t) => Math.PI / 2 - TAU * (t - 0.25); // facing the way the ring runs

export const STORIES = {
  hurdles({ k, m }) {
    const at = [0.14, 0.36];
    at.forEach((t, i) => { const p = on(t), g = k.group(p); g.rotation.y = along(t); k.box(1.3, 0.14, 0.14, m(i ? 'glow' : 'hot'), [0, 0.6, 0], { parent: g }); for (const x of [-0.6, 0.6]) k.box(0.14, 0.7, 0.14, m('light'), [x, 0.35, 0], { parent: g }); });
    return {
      says: 'does laps and clears every hurdle', beats: [[0.12, 'hop'], [0.34, 'hop3']],
      story(u) { let y = 0; for (const t of at) { const q = (u - t + 0.045) / 0.09; if (q > 0 && q < 1) y = 4 * q * (1 - q); } return { p: on(u, R, y * 1.15), pose: y ? { arms: 1, squash: -0.3 * y } : { walk: u * 18, arms: 0.15 } }; },
    };
  },
  stones({ k, m }) {
    const N = 9, C = ['hot', 'glow', 'water', 'leaf2'], pads = Array.from({ length: N }, (_, i) => k.cyl(0.62, 0.68, 0.16, m(C[i % 4]), on(i / N, R, 0.08), { seg: 20 }));
    return {
      says: 'hops from stone to stone, all the way round', beats: [[0.08, 'hop'], [0.42, 'hop4'], [0.75, 'hop2']],
      story(u) { const s = u * N, i = Math.floor(s), t = s - i, q = clamp((t - 0.3) / 0.55); return { p: arc(on(i / N, R, 0.16), on((i + 1) / N, R, 0.16), 1.1, q), pose: q > 0 && q < 1 ? { arms: 1, squash: -0.35 * (1 - q) } : { squash: 0.55 * (t < 0.3 ? smooth(0, 0.28, t) : 1 - smooth(0.85, 1, t)) } }; },
      update(u) { const s = u * N; pads.forEach((p, i) => { p.position.y = 0.08 - 0.07 * pulse(fract((s - i) / N), 0, 0.005, 0.05); }); },
    };
  },
  kart({ k, m, crew }) {
    const karts = Array.from({ length: crew }, (_, i) => { const g = k.group(), c = ['hot', 'water', 'glow', 'leaf2'][i % 4], wheels = []; k.box(1.05, 0.34, 1.7, m(c), [0, 0.36, 0], { parent: g }); k.box(0.8, 0.28, 0.5, m(c), [0, 0.34, 1], { parent: g }); k.box(1.2, 0.1, 0.35, m('light'), [0, 0.95, -0.85], { parent: g }); for (const x of [-0.4, 0.4]) k.box(0.08, 0.5, 0.08, m('light'), [x, 0.7, -0.85], { parent: g }); for (const x of [-0.62, 0.62]) for (const z of [-0.55, 0.75]) wheels.push(k.cyl(0.3, 0.3, 0.22, m('#231f2b'), [x, 0.28, z], { parent: g, rot: [0, 0, Math.PI / 2], seg: 12 })); return { g, wheels }; });
    return {
      says: 'takes a very small car for a very serious drive', beats: [[0.2, 'ratchet'], [0.7, 'whoosh']],
      story: (u) => ({ p: on(u, R, 0.35 + 0.03 * Math.sin(TAU * u * 40)), face: along(u), pose: { sit: 0.8, arms: 0.45, roll: 0.1 * Math.sin(TAU * u * 4) } }),
      update(u) { karts.forEach(({ g, wheels }, i) => { const w = fract(u + i / crew); g.position.set(...on(w)); g.rotation.y = along(w); wheels.forEach((q) => { q.rotation.x = TAU * u * 12; }); }); },
      scale: 0.85,
    };
  },
  balloon({ k, m, crew }) {
    const bs = Array.from({ length: crew }, (_, i) => { const g = k.group(); k.ball(0.75, m(['hot', 'glow', 'water'][i % 3], { glow: 0.25 }), [0, 2.75, 0], { parent: g, s: [1, 1.2, 1] }); k.cone(0.14, 0.18, m('hot'), [0, 1.78, 0], { parent: g, seg: 8 }); k.cyl(0.02, 0.02, 1, m('light'), [0, 1.3, 0], { parent: g, seg: 4 }); return g; });
    const path = (u) => { if (u < 0.6) { const t = u / 0.6; return [lerp(-3.4, 3.2, inOut(t)), 3.6 * Math.sin(t * Math.PI * 0.62) ** 1.2, 2.5 + 0.5 * Math.sin(t * Math.PI)]; } if (u < 0.7) { const t = (u - 0.6) / 0.1, y = 3.6 * Math.sin(Math.PI * 0.62) ** 1.2; return [3.2, y * (1 - t * t), 2.5]; } const t = (u - 0.7) / 0.3; return [lerp(3.2, -3.4, inOut(t)), 0, 2.5 + 0.9 * Math.sin(t * Math.PI)]; };
    return {
      says: 'floats off on a balloon, and it always pops', beats: [[0.6, 'pop'], [0.7, 'land'], [0.05, 'puff']],
      story(u) { return { p: path(u), pose: u < 0.6 ? { arms: 1, roll: 0.12 * Math.sin(TAU * u * 5), squash: -0.12 } : u < 0.7 ? { arms: 1, squash: -0.4, walk: u * 40 } : { walk: u * 30, squash: 0.8 * pulse(u, 0.705, 0.005, 0.07) } }; },
      update(u) { bs.forEach((g, i) => { const w = fract(u + i / crew), s = smooth(0, 0.04, w) * (w < 0.595 ? 1 : w < 0.605 ? 1.35 : 0); g.position.set(...path(w)); g.position.x += 0.35; g.scale.setScalar(s + 0.001); g.visible = s > 0.01; g.rotation.z = -0.1 * Math.sin(TAU * w * 5); }); },
    };
  },
  trampoline({ k, m }) {
    const c = [2.55, 0, 2.7], mat = k.cyl(1.15, 1.15, 0.06, m('#262230'), [c[0], 0.55, c[2]], { seg: 28 }); k.mesh(new k.THREE.TorusGeometry(1.25, 0.13, 8, 32), m('hot'), [c[0], 0.56, c[2]], { rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.cyl(0.07, 0.07, 0.55, m('light'), [c[0] + Math.cos(a) * 1.2, 0.27, c[2] + Math.sin(a) * 1.2], { seg: 6 }); }
    return {
      says: 'has found a trampoline and will not be stopping', max: 1, beats: [[0.0, 'boing'], [0.333, 'boing3'], [0.667, 'boing5']], solo: true,
      story(u) { const n = Math.floor(u * 3), t = fract(u * 3), y = 4 * t * (1 - t), h = [1.9, 2.5, 3.4][n]; return { p: [c[0], 0.6 + y * h - 0.35 * pulse(t, 0, 0.06, 0.1), c[2]], face: n === 1 ? TAU * inOut(t) - 0.4 : -0.4, pose: { arms: y, squash: 0.5 * (1 - y) ** 3 - 0.25 * y, roll: n === 2 ? TAU * inOut(clamp((t - 0.15) / 0.7)) : 0 } }; },
      update(u) { const t = fract(u * 3); mat.position.y = 0.55 - 0.35 * pulse(t, 0, 0.06, 0.12); },
    };
  },
  conga({ k, crew }) {
    void k; return {
      says: 'starts a conga line that nobody can stop', beats: [[0.0, 'shake'], [0.25, 'shake2'], [0.5, 'shake3'], [0.75, 'shake4']], crew: 5,
      story(w, i) { const u = fract(w - i / crew), t = fract(u - i * 0.062); const b = Math.sin(TAU * (u * 16 + i * 0.5)); return { p: on(t, R, 0.12 * Math.abs(b)), pose: { walk: u * 16 + i * 0.5, arms: 0.5 + 0.5 * Math.sign(Math.sin(TAU * u * 4)), roll: 0.16 * b } }; },
      scale: 0.88,
    };
  },
  plane({ k, m, crew }) {
    const ps = Array.from({ length: crew }, (_, i) => { const g = k.group(), c = ['hot', 'glow', 'water'][i % 3]; k.ball(0.55, m(c), [0, 0.3, 0], { parent: g, s: [0.85, 0.75, 2.1] }); k.box(3.1, 0.09, 0.7, m('light'), [0, 0.32, 0.2], { parent: g }); k.box(1.2, 0.08, 0.4, m('light'), [0, 0.45, -1], { parent: g }); k.box(0.08, 0.6, 0.45, m(c), [0, 0.75, -1], { parent: g }); const prop = k.group([0, 0.3, 1.2], g); k.box(1.1, 0.12, 0.05, m('glow'), [0, 0, 0], { parent: prop }); k.ball(0.13, m('light'), [0, 0, 0.05], { parent: prop, detail: 1 }); return { g, prop }; });
    const y = (u) => 3.5 + 0.55 * Math.sin(TAU * u * 2);
    return {
      says: 'circles overhead in a tiny plane', beats: [[0.3, 'whoosh'], [0.8, 'slide']],
      story: (u) => ({ p: on(u, 3.75, y(u) + 0.38), face: along(u), pose: { sit: 0.7, arms: 0.7 + 0.3 * Math.sin(TAU * u * 4), roll: 0.22 } }),
      update(u) { ps.forEach(({ g, prop }, i) => { const w = fract(u + i / crew); g.position.set(...on(w, 3.75, y(w))); g.rotation.set(0, along(w), 0.28, 'YXZ'); prop.rotation.z = TAU * u * 40; }); },
      scale: 0.8, high: true,
    };
  },
  chase({ k, m, crew }) {
    const balls = Array.from({ length: crew }, () => { const g = k.group(), b = k.group([0, 0, 0], g); k.ball(0.95, m('stone', { flat: true }), [0, 0, 0], { parent: b, detail: 1 }); for (let i = 0; i < 7; i++) { const a = i * 2.4, z = 1 - (i + 0.5) / 3.5, q = Math.sqrt(1 - z * z); k.ball(0.2, m('hot'), [Math.cos(a) * q * 0.86, z * 0.86, Math.sin(a) * q * 0.86], { parent: b, detail: 1 }); } return { g, b }; });
    return {
      says: 'is being chased by a boulder and has no plan', beats: [[0.1, 'rumble'], [0.5, 'patter'], [0.8, 'patter3']], solo: true,
      story: (u) => ({ p: on(u + 0.02 * Math.sin(TAU * u * 3), R, 0.1 * Math.abs(Math.sin(TAU * u * 22))), pose: { walk: u * 22, arms: 1, pitch: 0.2 } }),
      update(u) { balls.forEach(({ g, b }, i) => { const w = fract(u + i / crew - 0.125); g.position.set(...on(w, R, 0.92)); g.rotation.y = along(w); b.rotation.x = TAU * u * 4; }); },
    };
  },
  juggle({ k, m }) {
    const c = [-2.6, 0, 2.9], C = ['hot', 'glow', 'water', 'leaf2', 'light']; k.cyl(0.85, 0.95, 0.4, m('hot'), [c[0], 0.2, c[2]], { seg: 24 }); k.cyl(0.7, 0.7, 0.03, m('light'), [c[0], 0.41, c[2]], { seg: 24 });
    k.swarm(5, k.dot(0.27), m('#ffffff', { glow: 0.15 }), (o, i, u) => { const t = fract(u * 4 + i / 5), top = t < 0.72, q = top ? t / 0.72 : (t - 0.72) / 0.28; o.position.set(c[0] + (top ? lerp(-0.85, 0.85, q) : lerp(0.85, -0.85, q)), top ? 1.4 + 9.5 * q * (1 - q) : 1.4 - 0.7 * q * (1 - q), c[2] + 0.35); o.rotation.x = t * 6; }, { line: true, colors: C });
    return {
      says: 'juggles five things and has never dropped one', max: 1, beats: [[0.12, 'hop'], [0.37, 'hop3'], [0.62, 'hop5'], [0.87, 'hop2']], solo: true,
      story: (u) => ({ p: [c[0], 0.42, c[2]], face: 0.35, pose: { arms: 0.55 + 0.3 * Math.sin(TAU * u * 8), roll: 0.1 * Math.sin(TAU * u * 8), squash: 0.15 * Math.sin(TAU * u * 16) } }),
    };
  },
  seesaw({ k, m, crew }) {
    const c = [0, 0, 3.35], plank = k.group([c[0], 0.62, c[2]]); k.box(4.4, 0.16, 0.8, m('hot'), [0, 0, 0], { parent: plank }); for (const x of [-1, 1]) k.box(0.5, 0.18, 0.84, m('glow'), [x * 1.95, 0.01, 0], { parent: plank }); k.cone(0.55, 0.65, m('light'), [c[0], 0.3, c[2]], { seg: 4, rot: [0, Math.PI / 4, 0] });
    const tilt = (u) => 0.26 * Math.max(-1, Math.min(1, 3.2 * Math.cos(TAU * u * 3)));
    return {
      says: 'take turns launching each other off a seesaw', beats: [[0.08, 'boing'], [0.25, 'boing2'], [0.42, 'boing4'], [0.75, 'boing6']], crew: 2, max: 2,
      story(w, i) { const u = fract(w - i / crew), s = i ? 1 : -1, y = 0.62 - s * -Math.sin(tilt(u)) * 1.9, t = fract(u * 3 + (i ? 0.25 : 0.75)), air = t < 0.5 ? 4 * (t * 2) * (1 - t * 2) : 0; return { p: [s * 1.9, Math.max(0.72, y + 0.08) + air * 1.9, c[2]], face: -s * 0.5, pose: { arms: air > 0.1 ? 1 : 0.3, squash: air ? -0.25 * air : 0.25, sit: air ? 0 : 0.2 } }; },
      update(u) { plank.rotation.z = tilt(u); },
    };
  },
  cannon({ k, m }) {
    const a = [-3.5, 0, 2.2], b = [3.5, 0, 2.2], gun = k.group([a[0], 0.75, a[2]]); gun.rotation.z = -0.55; k.cyl(0.42, 0.62, 1.9, m('#2c2a38'), [0, 0.3, 0], { parent: gun, seg: 20 }); k.cyl(0.5, 0.5, 0.2, m('glow'), [0, 1.2, 0], { parent: gun, seg: 20 }); for (const z of [-0.6, 0.6]) k.cyl(0.5, 0.5, 0.16, m('hot'), [a[0], 0.5, a[2] + z], { rot: [Math.PI / 2, 0, 0], seg: 16 });
    for (let i = 0; i < 7; i++) k.ball(0.6, m(i % 2 ? 'light' : 'water'), [b[0] + Math.cos(i * 0.9) * 0.5, 0.2, b[2] + Math.sin(i * 0.9) * 0.5], { s: [1, 0.6, 1], detail: 2 });
    k.swarm(26, k.dot(0.24), m('light', { glow: 0.5 }), (o, i, u, q) => { const p = pulse(u, 0.12, 0.004, 0.16); if (p < 0.02) return false; const d = (1 - p) * (1 + q[0] * 1.6); o.position.set(a[0] + 0.7 + d * 0.8 + (q[1] - 0.5) * d, 1.9 + d * 0.6 + (q[2] - 0.5) * d, a[2] + (q[3] - 0.5) * d); o.scale.setScalar(p * (0.5 + q[4])); });
    return {
      says: 'gets fired out of a cannon on a regular basis', beats: [[0.12, 'cannon'], [0.42, 'puff'], [0.75, 'step']], solo: true, high: true,
      story(u) { if (u < 0.12) return { p: [a[0] + 0.35, 1.0 + 0.35 * smooth(0.02, 0.09, u), a[2]], face: 0.4, scale: 0.8 * smooth(0, 0.02, u) + 0.001, pose: { arms: 1 } }; if (u < 0.42) { const t = (u - 0.12) / 0.3; return { p: arc([a[0] + 0.7, 1.9, a[2]], [b[0], 0.5, b[2]], 3.4, t), face: 0.5, pose: { arms: 1, roll: -TAU * t * 2, squash: -0.3 } }; } if (u < 0.52) { const t = (u - 0.42) / 0.1; return { p: [b[0], 0.5, b[2]], face: 0, pose: { squash: 0.9 * (1 - t), arms: t } }; } const t = clamp((u - 0.52) / 0.46); return { p: [lerp(b[0], a[0] + 0.35, inOut(t)), t < 0.12 ? 0.5 * (1 - t / 0.12) : 0, b[2] + 1.4 * Math.sin(t * Math.PI)], scale: 1 - 0.999 * smooth(0.95, 1, t), pose: { walk: u * 34 } }; },
      update(u) { const p = pulse(u, 0.12, 0.004, 0.1); gun.scale.set(1 + 0.25 * p, 1 - 0.25 * p, 1 + 0.25 * p); gun.position.x = a[0] - 0.4 * p; },
    };
  },
  snail({ k, m, crew }) {
    const sn = Array.from({ length: crew }, (_, i) => { const g = k.group(); const foot = k.ball(1, m('leaf2'), [0, 0.22, 0], { parent: g, s: [0.5, 0.25, 1.5] }); k.ball(0.38, m('leaf2'), [0, 0.65, 1.2], { parent: g, detail: 2, s: [0.9, 1.3, 0.9] }); for (const x of [-0.18, 0.18]) { k.cyl(0.05, 0.05, 0.5, m('leaf2'), [x, 1.3, 1.3], { parent: g, seg: 5 }); k.ball(0.12, m('#17131f'), [x, 1.58, 1.32], { parent: g, detail: 1 }); } const c = ['hot', 'glow', 'water'][i % 3]; k.ball(0.85, m(c), [0, 0.95, -0.25], { parent: g, s: [0.7, 1, 1] }); for (const q of [0.62, 0.4, 0.18]) for (const x of [-1, 1]) k.mesh(new k.THREE.TorusGeometry(q, 0.055, 5, 22), m('light'), [x * (0.62 - q * 0.35), 0.95, -0.25], { parent: g, rot: [0, Math.PI / 2, 0] }); return { g, foot }; });
    return {
      says: 'commutes by snail', beats: [[0.35, 'oar'], [0.85, 'oar3']],
      story: (u) => ({ p: [on(u)[0], 1.72 + 0.05 * Math.sin(TAU * u * 8), on(u)[2]], face: along(u), pose: { sit: 1, arms: 0.2 + 0.15 * Math.sin(TAU * u * 8), pitch: 0.05 * Math.sin(TAU * u * 8) } }),
      update(u) { sn.forEach(({ g, foot }, i) => { const w = fract(u + i / crew); g.position.set(...on(w)); g.rotation.y = along(w); foot.scale.z = 1.5 + 0.12 * Math.sin(TAU * u * 8); }); }, scale: 0.85,
    };
  },
  wheel({ k, m }) {
    const c = [-2.5, 1.35, 2.75], g = k.group(c); for (const z of [-0.5, 0.5]) k.mesh(new k.THREE.TorusGeometry(1.28, 0.08, 6, 36), m('hot'), [0, 0, z], { parent: g }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; k.box(0.09, 0.09, 1.05, m('light'), [Math.cos(a) * 1.28, Math.sin(a) * 1.28, 0], { parent: g }); } for (let i = 0; i < 3; i++) k.box(0.07, 2.5, 0.07, m('hot'), [0, 0, -0.5], { parent: g, rot: [0, 0, i * TAU / 6] }); for (const x of [-1, 1]) k.cyl(0.09, 0.09, 1.7, m('stone'), [c[0] + x * 0.5, 0.65, c[2] - 0.65], { rot: [0, 0, x * 0.65], seg: 8 });
    return {
      says: 'is getting nowhere, at speed', max: 1, beats: [[0.2, 'patter'], [0.7, 'patter4']], solo: true,
      story: (u) => ({ p: [c[0], 0.17 + 0.07 * Math.abs(Math.sin(TAU * u * 20)), c[2]], face: 1.15, pose: { walk: u * 20, arms: 0.2, pitch: 0.12 } }),
      update(u) { g.rotation.z = -TAU * u * 5; }, scale: 0.92,
    };
  },
  jumprope({ k, m }) {
    const c = [0, 0, 3.3], pts = 15, beads = []; for (const x of [-2.3, 2.3]) { k.cyl(0.1, 0.13, 1.7, m('hot'), [x, 0.85, c[2]], { seg: 8 }); k.ball(0.2, m('glow'), [x, 1.75, c[2]], { detail: 2 }); k.cyl(0.4, 0.45, 0.15, m('stone'), [x, 0.08, c[2]], { seg: 14 }); }
    for (let i = 0; i < pts; i++) beads.push(k.ball(0.11, m(i % 2 ? 'light' : 'glow'), [0, 0, 0], { detail: 1 }));
    return {
      says: 'is on day nine of jumping rope', max: 1, beats: [[0.12, 'hop'], [0.45, 'hop3'], [0.78, 'hop5']], solo: true,
      story(u) { const t = fract(u * 8), y = 4 * t * (1 - t); return { p: [0.12 * Math.sin(TAU * u), y * 0.85, c[2]], face: 0.1, pose: { arms: 0.35 + 0.3 * y, squash: 0.45 * (1 - y) ** 3 - 0.15 * y } }; },
      update(u) { const a = TAU * (u * 8 - 0.5); beads.forEach((b, i) => { const t = i / (pts - 1), w = Math.sin(Math.PI * t); b.position.set(-2.3 + 4.6 * t, 1.72 - w * 1.62 * Math.cos(a), c[2] + w * 1.62 * Math.sin(a)); b.position.y = Math.max(0.1, b.position.y); }); },
    };
  },
  pogo({ k, m, crew }) {
    const N = 10, sticks = Array.from({ length: crew }, () => { const g = k.group(); k.cyl(0.07, 0.07, 1.5, m('hot'), [0, 0.95, 0], { parent: g, seg: 8 }); k.box(0.75, 0.1, 0.12, m('light'), [0, 1.65, 0], { parent: g }); k.box(0.7, 0.1, 0.22, m('glow'), [0, 0.45, 0], { parent: g }); const spring = k.cyl(0.12, 0.12, 0.45, m('stone'), [0, 0.22, 0], { parent: g, seg: 8 }); return { g, spring }; });
    const y = (u) => { const t = fract(u * N); return 4 * t * (1 - t) * 1.1; };
    return {
      says: 'takes a pogo stick everywhere, sensibly', beats: [[0.0, 'boing'], [0.3, 'boing4'], [0.6, 'boing2']],
      story(u) { const h = y(u); return { p: on(u, R, h + 0.45), face: along(u), pose: { arms: 0.75, squash: 0.35 * (1 - Math.min(1, h * 2)), pitch: 0.12 } }; },
      update(u) { sticks.forEach(({ g, spring }, i) => { const w = fract(u + i / crew), h = y(w); g.position.set(...on(w, R, h)); g.rotation.set(0.12, along(w), 0, 'YXZ'); spring.scale.y = 0.5 + 0.5 * Math.min(1, h * 3); }); }, scale: 0.88,
    };
  },
  carpet({ k, m, crew }) {
    const mats = Array.from({ length: crew }, () => { const g = k.group(), strips = []; for (let i = 0; i < 7; i++) strips.push(k.box(1.6, 0.08, 0.42, m(i % 6 ? (i % 2 ? 'hot' : 'glow') : 'light'), [0, 0, -1.2 + i * 0.4], { parent: g })); for (const x of [-0.8, 0.8]) k.box(0.1, 0.1, 2.8, m('glow'), [x, 0, 0], { parent: g }); return { g, strips }; });
    const y = (u) => 2.7 + 0.9 * Math.sin(TAU * u * 2) + 0.2 * Math.sin(TAU * u * 5);
    return {
      says: 'got a magic carpet and no lessons', beats: [[0.2, 'whoosh'], [0.7, 'whoosh3']],
      story: (u) => ({ p: on(u, 3.6, y(u) + 0.02), face: along(u), pose: { sit: 0.35, arms: 0.8 + 0.2 * Math.sin(TAU * u * 6), roll: 0.2 * Math.sin(TAU * u * 4) } }),
      update(u) { mats.forEach(({ g, strips }, i) => { const w = fract(u + i / crew); g.position.set(...on(w, 3.6, y(w))); g.rotation.set(-0.25 * Math.cos(TAU * w * 2), along(w), 0.15, 'YXZ'); strips.forEach((q, j) => { q.position.y = 0.09 * Math.sin(TAU * (u * 8 - j / 7)); }); }); }, scale: 0.85, high: true,
    };
  },
  bubble({ k, m, crew }) {
    const bs = Array.from({ length: crew }, () => { const g = k.group(); k.ball(1, m('foam', { opacity: 0.3, glow: 0.5 }), [0, 0, 0], { parent: g }); k.ball(0.17, m('light', { glow: 0.8 }), [-0.4, 0.5, 0.65], { parent: g, detail: 2 }); return g; });
    const at = (u) => { const t = inOut(clamp(u / 0.72)); return u < 0.72 ? [lerp(-3, 3, t) , 0.95 + 2.6 * Math.sin(Math.PI * t * 0.75), 2.9] : u < 0.8 ? [3, lerp(0.95 + 2.6 * Math.sin(Math.PI * 0.75), 0, ((u - 0.72) / 0.08) ** 2), 2.9] : [lerp(3, -3, inOut((u - 0.8) / 0.2)), 0, 2.9 + 0.8 * Math.sin(Math.PI * (u - 0.8) / 0.2)]; };
    return {
      says: 'lives in a bubble, until it doesn’t', beats: [[0.72, 'pop'], [0.8, 'land'], [0.06, 'bubble']],
      story(u) { const p = at(u), inside = u < 0.72; return { p: [p[0], inside ? p[1] - 0.6 * smooth(0, 0.05, u) - 0.9 * (1 - smooth(0, 0.05, u)) : p[1], p[2]], pose: inside ? { arms: 0.6, roll: 0.35 * Math.sin(TAU * u * 5), walk: u * 9 } : u < 0.8 ? { arms: 1, squash: -0.35 } : { walk: u * 60, squash: 0.7 * pulse(u, 0.805, 0.005, 0.05) } }; },
      update(u) { bs.forEach((g, i) => { const w = fract(u + i / crew), s = smooth(0, 0.05, w) * (w < 0.71 ? 1 : w < 0.725 ? 1.25 : 0); g.position.set(...at(Math.min(w, 0.719))); g.visible = s > 0.01; const q = 0.05 * Math.sin(TAU * u * 9); g.scale.set(1.05 * s * (1 + q) + 0.001, 1.05 * s * (1 - q) + 0.001, 1.05 * s + 0.001); }); }, scale: 0.92,
    };
  },
  halfpipe({ k, m, crew }) {
    const Q = 1.75, z = 3.25, X = 1.35, shape = new k.THREE.Shape(), pt = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * 1.35; pt.push([X + Math.sin(a) * Q, Q - Math.cos(a) * Q]); }
    if (shape.moveTo) { const all = [...pt.map(([x, y]) => [-x, y]).reverse(), ...pt]; shape.moveTo(all[0][0] - 0.15, -0.02); all.forEach(([x, y]) => shape.lineTo(x, y + 0.05)); shape.lineTo(all.at(-1)[0] + 0.15, -0.02); k.mesh(new k.THREE.ExtrudeGeometry(shape, { depth: 1.7, bevelEnabled: false }), m('wood', { flat: true }), [0, 0, z - 0.85]); for (const s of [-1, 1]) k.cyl(0.08, 0.08, 1.75, m('glow'), [s * pt.at(-1)[0], pt.at(-1)[1] + 0.08, z], { rot: [Math.PI / 2, 0, 0], seg: 8 }); }
    const boards = Array.from({ length: crew }, () => { const g = k.group(); k.box(1.15, 0.08, 0.42, m('hot'), [0, 0.16, 0], { parent: g }); for (const x of [-0.35, 0.35]) k.cyl(0.09, 0.09, 0.46, m('light'), [x, 0.08, 0], { parent: g, rot: [Math.PI / 2, 0, 0], seg: 8 }); return g; });
    const ride = (u) => { const s = Math.sin(TAU * u * 3), a = Math.abs(s), far = 1.12 * (X + 1.35 * Q), d = a * far, flat = Math.min(d, X), left = d - flat, ang = Math.min(1.35, left / Q), over = Math.max(0, left / Q - 1.35) * Q * 2.6; return { x: Math.sign(s) * (flat + Math.sin(ang) * Q), y: 0.05 + Q - Math.cos(ang) * Q + over, r: Math.sign(s) * ang }; };
    return {
      says: 'has been landing the same trick all day', beats: [[0.08, 'slide'], [0.25, 'slide3'], [0.58, 'slide2']], solo: true,
      story(u) { const q = ride(u); return { p: [q.x, q.y + 0.2, z], face: 0, pose: { arms: 0.8, roll: q.r, sit: 0.15, squash: 0.2 * Math.cos(TAU * u * 6) } }; },
      update(u) { boards.forEach((g, i) => { const q = ride(fract(u + i / crew)); g.position.set(q.x, q.y, z); g.rotation.z = q.r; }); }, scale: 0.85,
    };
  },
  fishing({ k, m }) {
    const c = [2.4, 0, 3.6]; k.cyl(0.6, 0.65, 0.4, m('hot'), [c[0], 0.2, c[2]], { seg: 18 }); k.cyl(0.32, 0.26, 0.5, m('water'), [c[0] - 1.1, 0.25, c[2] + 0.1], { seg: 14 });
    const rod = k.group([c[0] + 0.25, 1.05, c[2] + 0.35]); k.cyl(0.03, 0.06, 2.4, m('wood'), [0, 1.1, 0], { parent: rod, seg: 6 }); const line = k.cyl(0.018, 0.018, 1, m('light'), [0, 0, 0], { seg: 4 }), fish = k.group(); k.ball(0.42, m('glow'), [0, 0, 0], { parent: fish, s: [1.4, 0.85, 0.55], detail: 2 }); k.cone(0.32, 0.45, m('hot'), [-0.7, 0, 0], { parent: fish, rot: [0, 0, -1.57], seg: 4 }); k.ball(0.07, m('#17131f'), [0.35, 0.1, 0.22], { parent: fish, detail: 1 });
    const up = (u) => smooth(0.55, 0.62, u) * smooth(0.96, 0.84, u), depth = (u) => lerp(-2.6 + 0.15 * Math.sin(TAU * u * 4), 1.2, up(u));
    return {
      says: 'is fishing off the edge of the world', max: 1, beats: [[0.55, 'plunge'], [0.62, 'pop'], [0.9, 'drip']], solo: true,
      story: (u) => ({ p: [c[0], 0.4, c[2]], face: 0.4, pose: { sit: 1, arms: 0.45 + 0.5 * up(u), pitch: -0.25 * up(u), squash: 0.25 * pulse(u, 0.56, 0.01, 0.1) } }),
      update(u) { const q = up(u); rod.rotation.set(1.05 - 0.45 * q + 0.12 * pulse(u, 0.54, 0.03, 0.06) + 0.02 * Math.sin(TAU * u * 3), 0.35, 0); const tip = [c[0] + 0.25 + Math.sin(0.35) * 2.2 * Math.sin(rod.rotation.x), 1.05 + 2.25 * Math.cos(rod.rotation.x), c[2] + 0.35 + Math.cos(0.35) * 2.2 * Math.sin(rod.rotation.x)], y = depth(u), len = Math.max(0.05, tip[1] - y); line.position.set(tip[0], (tip[1] + y) / 2, tip[2]); line.scale.y = len; fish.position.set(tip[0], y - 0.35, tip[2]); fish.visible = q > 0.01 || u < 0.02; fish.scale.setScalar(smooth(0, 0.15, q) + 0.001); fish.rotation.z = 1.2 + 0.5 * Math.sin(TAU * u * 26) * q; },
    };
  },
};
