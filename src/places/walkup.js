import { TAU, clamp, easeIn, fract, inOut, lerp, pulse, smooth, timeline } from '../core/math.js';

export default {
  id: 'walkup', name: 'Condomino Nottambulino', where: 'A cut-open apartment block in the rain',
  story: 'Climbs through every flat, waking the lights, then umbrellas off the roof and starts again.',
  defaults: { format: 'portrait', style: 'crt', palette: 'neon', actor: 'ghost', seconds: 16 },
  music: { root: 53, mode: 'dorian', lead: 'square', steps: 32, chords: [0, 3, 4, 2] },
  beats: [[0.02, 'door'], [0.17, 'step'], [0.35, 'step2'], [0.53, 'step3'], [0.7, 'step4'], [0.765, 'umbrella'], [0.965, 'land']],
  build(k) {
    const { r, THREE } = k, drums = [], screens = []; const W = 9, FH = 2.5, D = 2.6, N = 4, X = W / 2;
    k.sky({ top: 'bg', bottom: 'bg2', stars: 0 });
    // skyline
    for (let i = 0; i < 26; i++) { const w = r.range(1.4, 3), h = r.range(4, 15), x = -19 + i * 1.5, z = -9 - r() * 6; k.box(w, h, 1.5, k.mat(k.mixc('bg2', 'ground', r.range(0.1, 0.45))), [x, h / 2 - 1.2, z], { cast: false }); for (let j = 0; j < 7; j++) if (r() < 0.55) k.box(0.2, 0.26, 0.05, k.lit(r.pick(['glow', 'foam', 'hot']), 0.75), [x + r.range(-w / 2.6, w / 2.6), r.range(0.5, h - 1.8), z + 0.78], { cast: false }); }
    k.box(40, 0.6, 9, k.mat('ground2'), [0, -0.3, 1]); k.box(40, 0.14, 2.2, k.mat('ground'), [0, 0.02, 1.5]);
    const brick = k.mat('stone'), slab = k.mat('ground'), rooms = [];
    const walls = ['leaf', 'hot', 'water', 'wood', 'leaf2', 'stone', 'hot', 'water'];
    for (let f = 0; f < N; f++) {
      const y = f * FH; k.box(W + 0.5, 0.18, D + 0.2, slab, [0, y + 0.02, 0]);
      for (const s of [0, 1]) { const x = s ? X / 2 : -X / 2, wc = k.mixc(walls[(f * 2 + s) % 8], 'ground', 0.55); const wall = k.mat(wc, { glow: 0.001 }); k.box(W / 2, FH, 0.12, wall, [x, y + FH / 2, -D / 2]); const l = k.point('glow', 0, 5.5, [x, y + FH - 0.55, 0.3]); const bulb = k.ball(0.13, k.lit('glow', 1), [x, y + FH - 0.45, 0]); k.cyl(0.012, 0.012, 0.3, slab, [x, y + FH - 0.2, 0], { seg: 4 }); rooms.push({ x, y, l, bulb, wall, wc, f, s }); }
      k.box(0.16, FH, 0.7, brick, [0, y + FH / 2, -D / 2 + 0.3]); for (const s of [-1, 1]) k.box(0.28, FH, D + 0.1, brick, [s * (X + 0.12), y + FH / 2 + 0.05, 0]);
    }
    k.box(W + 0.9, 0.26, D + 0.4, slab, [0, N * FH + 0.05, 0]); for (const s of [-1, 1]) k.box(0.22, 0.42, D + 0.3, brick, [s * (X + 0.25), N * FH + 0.3, 0]);
    // doors & ladders
    k.box(0.12, 1.5, 1.0, k.mat('hot', { glow: 0.3 }), [-X - 0.1, 0.85, 0.3]); k.box(1.1, 0.1, 1.5, k.mat('hot', { glow: 0.5 }), [-X - 0.7, 1.95, 0.4]);
    const lx = [3.7, -3.7, 3.7, -3.7]; lx.forEach((x, f) => { const y = f * FH; for (const s of [-0.24, 0.24]) k.box(0.07, FH + 0.5, 0.07, k.mat('light', { glow: 0.25 }), [x + s, y + FH / 2 + 0.3, 0.55]); for (let i = 0; i < 9; i++) k.box(0.5, 0.055, 0.06, k.mat('light', { glow: 0.25 }), [x, y + 0.3 + i * 0.3, 0.55]); });
    // furniture
    const B = (w, h, d, c, x, y, z, o = {}) => k.box(w, h, d, o.lit ? k.lit(c, o.lit) : k.mat(c, { glow: 0.12 }), [x, y, z]);
    // f0 laundry | noodle bar
    [-3.3, -2.3, -1.3].forEach((x, i) => { B(0.85, 0.95, 0.7, 'light', x, 0.6, -0.85); const d = k.cyl(0.28, 0.28, 0.06, k.mat('water', { glow: 0.5 }), [x, 0.6, -0.48], { rot: [Math.PI / 2, 0, 0] }); drums.push(d); k.box(0.36, 0.09, 0.05, k.mat('light', { glow: 0.5 }), [0, 0, 0.05], { parent: d }); });
    B(2.0, 0.85, 0.55, 'wood', 1.5, 0.52, -0.5); B(2.2, 0.08, 0.7, 'light', 1.5, 0.98, -0.5); k.cyl(0.3, 0.24, 0.35, k.mat('hot', { glow: 0.3 }), [1.1, 1.2, -0.5]); k.cyl(0.18, 0.12, 0.16, k.mat('foam', { glow: 0.4 }), [1.95, 1.1, -0.4]); for (let i = 0; i < 4; i++) { k.ball(0.17, k.lit('hot', 1.5), [0.65 + i * 0.55, 2.0, -0.7], { s: [1, 1.2, 1] }); }
    // f1 bath | arcade
    const y1 = FH; k.box(1.7, 0.6, 0.8, k.mat('light', { flat: false, glow: 0.15 }), [-1.7, y1 + 0.45, -0.6]); B(1.5, 0.08, 0.6, 'foam', -1.7, y1 + 0.76, -0.6, { lit: 0.9 }); const bather = k.extra('cat'); bather.group.position.set(-1.9, y1 + 0.45, -0.55); bather.group.scale.setScalar(0.85);
    [1.2, 2.3].forEach((x, i) => { B(0.75, 1.65, 0.7, ['hot', 'water'][i], x, y1 + 0.92, -0.8); const s = k.box(0.55, 0.42, 0.05, k.lit(['foam', 'glow'][i], 1.6), [x, y1 + 1.32, -0.43]); screens.push(s); B(0.75, 0.1, 0.35, 'light', x, y1 + 0.95, -0.4); });
    // f2 bed | plants
    const y2 = FH * 2; B(1.9, 0.3, 0.95, 'wood', 1.9, y2 + 0.3, -0.6); B(1.8, 0.18, 0.9, 'light', 1.9, y2 + 0.53, -0.6); B(1.2, 0.16, 0.95, 'water', 1.6, y2 + 0.66, -0.58); const sleeper = k.extra('frog'); sleeper.group.scale.setScalar(0.8); sleeper.group.position.set(2.55, y2 + 0.35, -0.55); sleeper.pose({ roll: 1.45 });
    for (let i = 0; i < 5; i++) { const x = -3.4 + i * 0.66, h = r.range(0.3, 0.8); k.cyl(0.18, 0.13, 0.28, k.mat('hot'), [x, y2 + 0.25, -0.7]); for (let j = 0; j < 5; j++) k.ball(0.2, k.mat(r.pick(['leaf', 'leaf2']), { glow: 0.2 }), [x + r.range(-0.18, 0.18), y2 + 0.5 + h * (j / 5) * 1.3, -0.7 + r.range(-0.1, 0.15)], { detail: 1, s: [1, 0.7, 1] }); }
    // f3 tv | studio
    const y3 = FH * 3; B(1.5, 0.45, 0.65, 'hot', -2.3, y3 + 0.4, -0.5); B(1.5, 0.6, 0.2, 'hot', -2.3, y3 + 0.75, -0.85); const viewer = k.extra('duck'); viewer.group.position.set(-2.4, y3 + 0.6, -0.35); viewer.group.scale.setScalar(0.85); viewer.pose({ sit: 1 }); const tv = k.box(0.12, 0.62, 0.95, k.lit('foam', 1.6), [-0.65, y3 + 0.85, -0.45]); const tvl = k.point('foam', 1, 4, [-1.2, y3 + 1, 0]);
    B(1.4, 0.08, 0.6, 'wood', 1.8, y3 + 0.85, -0.7); for (const s of [-0.6, 0.6]) B(0.08, 0.75, 0.5, 'wood', 1.8 + s, y3 + 0.45, -0.7); B(0.6, 0.45, 0.06, 'leaf2', 1.8, y3 + 1.17, -0.8, { lit: 1.3 }); B(0.7, 0.9, 0.05, 'glow', 0.75, y3 + 1.4, -1.2); 
    // roof: tank, sign, aerial
    const ry = N * FH + 0.2; k.cyl(0.75, 0.75, 1.2, k.mat('wood'), [2.6, ry + 1.3, -0.5]); k.cone(0.85, 0.6, k.mat('ground'), [2.6, ry + 2.2, -0.5], { seg: 16 }); [-0.5, 0.5].forEach((s) => k.box(0.09, 0.8, 0.09, k.mat('light'), [2.6 + s, ry + 0.4, -0.3]));
    const sign = k.group([0.1, ry + 0.95, -0.7]); [-1, 1].forEach((s) => k.box(0.07, 1.1, 0.07, k.mat('stone'), [s * 0.9, -0.3, 0], { parent: sign })); const sgs = [], letters = []; k.box(2.5, 0.95, 0.1, k.mat('bg2'), [0.03, 0.45, -0.06], { parent: sign }); const FONT = { H: '101101111101101', O: '111101101101111', T: '111010010010010', E: '111100110100111', L: '100100100100111' }; [...'HOTEL'].forEach((c, i) => { const sg = k.lit('hot', 2), lg = k.group([0, 0, 0], sign); sgs.push(sg); letters.push(lg); [...FONT[c]].forEach((on, j) => { if (on === '1') k.box(0.12, 0.13, 0.08, sg, [-0.96 + i * 0.44 + (j % 3) * 0.12, 0.72 - Math.floor(j / 3) * 0.13, 0.05], { parent: lg }); }); }); const signL = k.point('hot', 3, 6, [0, ry + 1.2, 0.8]);
    k.box(0.05, 1.7, 0.05, k.mat('light'), [-2.6, ry + 0.85, -0.7]); [0.9, 1.25, 1.6].forEach((y, i) => k.box(0.8 - i * 0.2, 0.05, 0.05, k.mat('light'), [-2.6, ry + y, -0.7]));
    // street lamp + puddles + rain
    k.box(0.1, 3.4, 0.1, k.mat('stone'), [6.6, 1.7, 1]); k.box(0.8, 0.1, 0.2, k.mat('stone'), [6.3, 3.4, 1]); k.box(0.4, 0.1, 0.2, k.lit('glow', 2), [6.0, 3.32, 1]); k.point('glow', 4, 5, [6, 2.8, 1.6]); k.point('hot', 3, 5, [-5.4, 1.5, 1.4]);
    const rain = new THREE.BoxGeometry(0.035, 0.75, 0.035); k.swarm(190, rain, k.lit('foam', 0.55), (o, i, u, q) => { const t = fract(u * (14 + Math.floor(q[0] * 6)) + q[1]); let x = lerp(-12, 12, q[2]), z = lerp(-4, 3.4, q[3]); if (Math.abs(x) < X + 0.5 && z > -2 && z < 2) z = q[3] > 0.5 ? 2.2 : -3; const y = lerp(16.5, 0, t); if (Math.abs(x) < X + 0.5 && z > 0 ) { if (q[4] < 0.75) return false; } if (k.live.rain && k.live.rain(x - t * 0.8, y)) return false; o.position.set(x - t * 0.8, y, z); o.rotation.z = -0.05; });
    k.swarm(60, k.bit(0.09), k.lit('foam', 0.9), (o, i, u, q) => { const t = fract(u * 16 + q[0]); o.position.set(lerp(-11, 11, q[1]), 0.1 + t * (1 - t) * 0.8, 2 + q[2] * 1.5); o.scale.setScalar(1 - t); });
    const zz = k.swarm(3, k.bit(0.13), k.lit('light', 1.2), (o, i, u, q) => { const t = fract(u * 4 + i / 3); o.position.set(2.9 + t * 0.5 + Math.sin(t * 8) * 0.08, y2 + 1.1 + t * 0.9, -0.3); o.scale.setScalar(0.6 + t); o.rotation.z = 0.7; if (t > 0.9) return false; });
    k.swarm(12, k.dot(0.13), k.mat('light', { glow: 0.3, opacity: 0.6 }), (o, i, u, q) => { const t = fract(u * 6 + i / 12); o.position.set(1.1 + Math.sin(t * 7 + i) * 0.1, 1.4 + t * 0.8, -0.45); o.scale.setScalar((0.5 + t) * (1 - t) * 1.6); });
    // umbrella
    const umb = k.group(); k.cyl(0.02, 0.02, 1.1, k.mat('light', { glow: 0.4 }), [0, 0.55, 0], { parent: umb, seg: 5 }); const dome = k.mesh(new THREE.SphereGeometry(0.85, 16, 8, 0, TAU, 0, Math.PI / 2.3), k.mat('hot', { double: true, glow: 0.55, flat: false }), [0, 0.5, 0], { parent: umb, s: [1, 0.75, 1] });
    // ---- route ----
    const Z = 0.75, fy = (f) => f * FH + 0.12, segs = []; const span = 0.187; const walkFrac = 0.66;
    for (let f = 0; f < N; f++) { const a = 0.0 + f * span, m = a + span * walkFrac, b = a + span, x0 = f === 0 ? -5.3 : lx[f - 1], x1 = lx[f]; segs.push([a, m, (t) => ({ p: [lerp(x0, x1, t), fy(f), Z], face: Math.sign(x1 - x0) * 1.05, pose: { walk: t * 7, arms: 0.1 } })]); segs.push([m, b, (t) => ({ p: [x1, lerp(fy(f), fy(f + 1) + (f === N - 1 ? 0.14 : 0), t), Z + 0.12], face: Math.PI, pose: { walk: t * 4, arms: 1 } })]); }
    const roofY = N * FH + 0.26, e = 4 * span; // 0.748
    segs.push([e, 0.79, (t) => ({ p: [lerp(-3.7, -5.1, t), roofY + 1.1 * 4 * smooth(0.45, 1, t) * (1 - smooth(0.45, 1, t) * 0.5) * 0.5, Z], face: -0.9, pose: { walk: t < 0.5 ? t * 4 : null, arms: 1 } })]);
    const jy = roofY + 1.1; segs.push([0.79, 0.965, (t) => ({ p: [-5.3 - Math.sin(t * Math.PI) * 1.1 + Math.sin(t * TAU * 1.5) * 0.35 * (1 - t), lerp(jy, 0.12, t), Z], face: 0.25, pose: { arms: 1, roll: Math.cos(t * TAU * 1.5) * 0.22 } })]);
    segs.push([0.965, 1.001, (t) => ({ p: [-5.3, 0.12, Z], face: 0.6 * t + 0.25, pose: { squash: 0.5 * pulse(t, 0.05, 0.05, 0.7), arms: 1 - t } })]);
    const story = (u) => timeline(u, segs);
    return {
      parts: { rooms, letters, drums, screens, tv, tvl, sleeper, bather, viewer, zz, X, FH, N },
      frame: { center: [-0.3, 6.25, 0], w: 14.0, h: 14.2, story: { center: [-0.3, 6.2, 0], w: 12.8, h: 16 }, wide: { center: [0, 6.2, 0], w: 20, h: 14.6 } }, view: { el: 5, az: 0, fov: 18 }, actorScale: 1.12, cast: ['cat', 'frog', 'duck'], sway: 7, shadow: 12, keyAt: [-6, 14, 16], depth: 34, story,
      update(u) {
        rooms.forEach((R, ri) => { let on = 0; for (let i = 0; i < (k.recipe.crew ?? 1); i++) { const p = story(fract(u + i / (k.recipe.crew ?? 1))).p; if (Math.abs(p[1] - R.y - 0.12) < 1.3) on = Math.max(on, smooth(3.6, 1.6, Math.abs(p[0] - R.x))); } const base = [0.35, 0.22][(R.f + R.s) % 2]; const sw = k.live.rooms ? k.live.rooms[ri] : 1, v = (base + on * 0.62) * sw; R.l.intensity = 8 * v * 2.1; R.bulb.material.color.copy(k.c.glow).multiplyScalar(0.7 * sw + on * 2 * sw + 0.1 * (1 - sw)); });
        drums.forEach((d, i) => (d.rotation.y = TAU * u * (6 + i * 2))); screens.forEach((s, i) => s.material.color.copy(k.c[fract(u * 16 + i * 0.5) < 0.5 ? 'foam' : 'glow']).multiplyScalar(1.5)); const tvc = ['foam', 'hot', 'leaf2', 'glow'][Math.floor(fract(u * 3) * 4)]; tv.material.color.copy(k.c[tvc]).multiplyScalar(1.7); tvl.color.copy(k.c[tvc]);
        const fl = fract(u * 4) < 0.06 || Math.abs(fract(u * 4) - 0.13) < 0.02 ? 0.25 : 1; sgs.forEach((sg, i) => sg.color.copy(k.c.hot).multiplyScalar(2.1 * fl * (k.live.letters ? k.live.letters[i] : 1))); signL.intensity = 24 * fl * (k.live.letters ? k.live.letters.reduce((a, b) => a + b, 0) / 5 : 1);
        bather.pose({ sit: 1, arms: 0.5 + 0.4 * Math.sin(u * TAU * 4), bob: 0.04 * Math.sin(u * TAU * 4) }); viewer.pose({ sit: 1, arms: pulse(u, 0.6, 0.02, 0.1) }); viewer.group.rotation.y = 0.8;
        const s = story(u), open = smooth(0.755, 0.79, u) * (1 - smooth(0.965, 0.995, u)); umb.visible = open > 0.02; umb.position.set(s.p[0] + 0.1, s.p[1] + 0.75, s.p[2] + 0.1); umb.rotation.z = -(s.pose.roll ?? 0) * 0.6; dome.scale.set(0.2 + 0.8 * open, 0.75, 0.2 + 0.8 * open);
      },
    };
  },
};
