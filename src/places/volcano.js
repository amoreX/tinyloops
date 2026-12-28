import { TAU, arc, clamp, fract, inOut, lerp, pulse, smooth, timeline } from '../core/math.js';

export default {
  id: 'volcano', name: 'Boomboomino Vulcanino', where: 'A volcano with a slip road',
  story: 'Surfs a lava river down the switchbacks, hits the pool, and gets fired back into the crater.',
  defaults: { format: 'portrait', style: 'ascii', palette: 'ember', actor: 'ghost', seconds: 12 },
  music: { root: 45, mode: 'phrygian', lead: 'pluck', steps: 48, chords: [0, 1, 6, 0] },
  beats: [[0.12, 'whoosh'], [0.31, 'whoosh2'], [0.55, 'splash'], [0.64, 'cannon'], [0.9, 'plunge'], [0.97, 'rumble']],
  build(k) {
    const { r, noise, THREE } = k; k.sky({ stars: 0.05, starsAbove: 0.45, top: 'bg', bottom: 'bg2' }); const H = 9.2, RB = 9.5, RC = 1.35;
    const prof = (d) => { const t = clamp((RB - d) / (RB - RC)); return H * (0.28 * t + 0.72 * t ** 1.9); };
    // zig-zag down the front face, at the cone's own height
    const zig = [[0, 1.3], [0.9, 2.0], [1.9, 2.55], [2.1, 3.1], [0.6, 3.75], [-1.7, 4.2], [-2.9, 4.55], [-2.9, 5.3], [-0.6, 6.0], [2.0, 6.2], [3.4, 6.5], [3.3, 7.4], [1.8, 8.2], [0.8, 9.2]];
    const cr = k.curve(zig.map(([x, z]) => [x, Math.max(0.1, prof(Math.hypot(x, z)) - 0.1), z]), false, 0.5), P = cr.getSpacedPoints(110);
    const near = (x, z) => { let b = 1e9, y = 0; for (const p of P) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; y = p.y; } } return [Math.sqrt(b), y]; };
    const cone = (x, z) => { const d = Math.hypot(x, z); let h = prof(d) + 1.3 * noise.fbm(x * 0.5, z * 0.5, 4, 4) * smooth(RC, 3.5, d) * smooth(13, 8, d); if (d < RC) h = H - 1.5 * smooth(RC, 0.6, d); const [q, y] = near(x, z); h = z > 0.9 ? lerp(y - 0.3, h + 0.25 * smooth(1.4, 0.7, q), smooth(0.45, 1.05, q)) : h; const pd = Math.hypot((x - 0.4) / 3.3, (z - 10.6) / 1.9); return Math.min(h, lerp(-0.7, 30, smooth(0.8, 1.6, pd) ** 2)) - smooth(11.5, 14, d) * 2.5; };
    const A = k.col('ground'), B = k.col('ground2'), C = k.col('stone'); k.terrain(28, 28, 150, 150, (x, z) => { const h = cone(x, z), n = noise(x * 0.8, z * 0.8, h * 0.5); return [h, B.clone().lerp(n > 0 ? A : C, clamp(Math.abs(n) * 2.4))]; }, k.mat(0, { vertex: true }), [0, 0, 0]);
    const lava = (t, o) => k.flow(k.shade('hot', 0.75), 'water', 'foam', { tiles: t, hdr: 1.5, scale: [0.22, 0.05], ...o }); k.ribbon(cr, 1.15, [1, 0, 0], lava(3), { sideAt: (t) => { const g = cr.getTangent(t); return [g.z, 0, -g.x]; }, bow: 0.05, seg: 220 });
    const pool = k.mesh(new THREE.CircleGeometry(1, 40), k.flow(k.shade('hot', 0.8), 'water', 'foam', { tiles: 1, scale: [0.6, 0.6], hdr: 1.3 }), [0.4, 0.05, 10.6], { rot: [-Math.PI / 2, 0, 0], s: [3.7, 2.3, 1], cast: false }); k.mesh(new THREE.CircleGeometry(RC * 1.05, 24), k.lit('water', 1.7), [0, H - 0.65, 0], { rot: [-Math.PI / 2, 0, 0], cast: false });
    const lc = k.point('water', 9, 9, [0, H + 1.2, 0.8]); k.point('water', 7, 8, [0.4, 1.6, 10.6]); k.point('hot', 5, 6, [-2.6, 5.4, 5.8]); k.point('hot', 5, 6, [2.8, 3.5, 8]); k.point('hot', 4, 5, [1.6, 8, 3.4]);
    // dead trees, tents, a hut with someone toasting a marshmallow
    const dead = (x, z, s) => { const y = cone(x, z), m = k.mat('ground2', { glow: 0.2 }), g = k.group([x, y, z]); g.scale.setScalar(s); k.cyl(0.05, 0.14, 1.5, m, [0, 0.7, 0], { parent: g, seg: 6 }); [[0.3, 1.0, -0.8], [-0.3, 1.25, 0.8], [0.2, 1.5, -0.5]].forEach(([a, b, q]) => k.cyl(0.03, 0.06, 0.7, m, [a, b, 0], { parent: g, rot: [0, 0, q], seg: 5 })); }; [[-6.2, 5, 1.4], [6.5, 5.5, 1.5], [-5, 8.3, 1.1], [6.3, 8.6, 1.2], [-7.6, 2.5, 1.2]].forEach((a) => dead(...a));
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r.range(6, 12), x = Math.cos(a) * d, z = Math.sin(a) * d; if (near(x, z)[0] < 1.4 || (Math.abs(x) < 4.6 && z > 7.6)) continue; k.rock(r.range(0.3, 0.9), k.mat(k.mixc('ground2', 'stone', r())), [x, cone(x, z), z]); }
    const camp = k.extra(); const cy = cone(-4.4, 10.2); camp.group.position.set(-4.3, cy + 0.12, 10.3); camp.group.rotation.y = 1.1; const st = k.group([-3.95, cy + 0.72, 10.6]); st.rotation.z = -1.15; k.cyl(0.03, 0.03, 1.5, k.mat('light', { glow: 0.4 }), [0, 0.7, 0], { parent: st, seg: 5 }); k.box(0.2, 0.26, 0.2, k.mat('light', { glow: 0.8 }), [0, 1.45, 0], { parent: st }); k.cone(1.1, 1.5, k.mat('hot', { glow: 0.12 }), [-6.0, cone(-6, 9.4) + 0.7, 9.4], { seg: 4 });
    // eruption, geyser, sparks, smoke
    k.swarm(80, k.dot(0.17), k.lit('foam', 1.7), (o, i, u, q) => { const t = fract(u * 4 + q[0]); const a = q[1] * TAU, v = 0.4 + q[2]; o.position.set(Math.cos(a) * v * t * 3.0, H + 3.8 * 4 * t * (1 - t) * (0.25 + q[3] * 0.75) * 0.8 - t * t * 3.4, Math.sin(a) * v * t * 2.6); o.scale.setScalar((1 - t * 0.7) * (0.6 + q[4])); });
    const gt = (u) => smooth(0.615, 0.65, u) * (1 - smooth(0.7, 0.76, u)); k.swarm(170, k.dot(0.2), k.lit('water', 1.7), (o, i, u, q) => { const h = gt(u) * 6.5; if (h < 0.2) return false; const t = fract(u * 14 + q[0]), a = q[1] * TAU, sp = 0.25 + t * t * 0.9; o.position.set(0.6 + Math.cos(a) * sp * q[2], t * h, 10.6 + Math.sin(a) * sp * q[2]); o.scale.setScalar(1.3 - t * 0.7); });
    k.swarm(46, k.dot(0.17), k.lit('foam', 1.6), (o, i, u, q) => { const t = fract(u - 0.555) / 0.1; if (t > 1) return false; const a = q[0] * TAU, v = 0.5 + q[1] * 1.6; o.position.set(0.6 + Math.cos(a) * v * t * 1.5, 5 * v * t * (1 - t) * 0.8, 10.3 + Math.sin(a) * v * t); o.scale.setScalar(1.2 - t); });
    k.swarm(54, k.dot(0.55), k.mat(k.mixc('ground', 'stone', 0.5), { glow: 0.25 }), (o, i, u, q) => { const t = fract(u * 1 + i / 54); o.position.set(-0.3 - t * t * 3.6 + Math.sin(i * 2.4) * 0.8 * t, H + 0.9 + t * 5.5, -0.8 + Math.cos(i * 1.7) * 0.7 * t); o.scale.setScalar((0.35 + t * 1.9) * smooth(1, 0.65, t)); });
    k.swarm(60, k.bit(0.09), k.lit('glow', 1.6), (o, i, u, q) => { const t = fract(u * (1 + Math.floor(q[0] * 3)) + q[1]); o.position.set(lerp(-7, 7, q[2]) + Math.sin(t * 9 + i) * 0.5, t * 12, lerp(1, 9, q[3])); o.scale.setScalar(1 - t); });
    const board = k.group(); k.mesh(new THREE.CapsuleGeometry(0.3, 1.0, 4, 10), k.mat('light', { flat: false, glow: 0.25 }), [0, 0, 0], { parent: board, rot: [Math.PI / 2, 0, 0], s: [1, 1, 0.28] }); k.box(0.1, 0.05, 1.5, k.mat('hot', { glow: 0.6 }), [0, 0.07, 0], { parent: board });
    const end = [0.6, 0.12, 10.4], top = [0, H + 0.2, 0.2]; const story = (u) => timeline(u, [
      [0, 0.55, (t) => { const s = clamp(0.02 + 0.98 * (0.55 * t + 0.45 * t * t)), p = cr.getPoint(s), g = cr.getTangent(s); return { p: [p.x, p.y + 0.3, p.z + 0.1], face: Math.atan2(g.x, g.z) * 0.8, pose: { arms: 0.62 + 0.2 * Math.sin(t * 40), roll: -g.x * 0.42, squash: 0.18 }, ride: Math.atan2(g.x, g.z), bank: -g.x * 0.4 }; }],
      [0.55, 0.63, (t) => ({ p: [lerp(0.8, end[0], t), 0.25 + Math.sin(t * TAU * 1.5) * 0.12 - 0.35 * pulse(t, 0.08, 0.06, 0.4), lerp(9.3, end[2], t)], face: 0, pose: { arms: 0.6, squash: 0.45 * smooth(0.6, 1, t) }, ride: 0.2, bank: 0 })],
      [0.63, 0.9, (t) => { const a = arc([0.6, 0.6, 10.4], [0, H + 0.1, 0.1], 5.4, t); return { p: a, face: 0, pose: { arms: 1, squash: -0.3, roll: -TAU * 2 * inOut(t) }, ride: TAU * 2 * t, bank: 0 }; }],
      [0.9, 1.001, (t) => ({ p: [0, H + 0.1 - 1.5 * Math.sin(Math.min(1, t * 1.6) * Math.PI) + 0.1 * t, lerp(0.1, 1.35, smooth(0.55, 1, t))], face: 0, pose: { arms: 1 - t * 0.4, roll: 0 }, ride: 0, bank: 0 })] ]);
    return {
      parts: { cone, H, RC, lc, camp, st, mallow: st.children[1], pool, board },
      frame: { center: [0, 5.9, 3], w: 16.4, h: 19.6, story: { center: [0, 6.6, 3], w: 14.2, h: 20 }, wide: { center: [0, 6.8, 3], w: 26, h: 17 }, square: { center: [0, 6.7, 3], w: 18, h: 18 } }, view: { el: 21, fov: 22 }, actorScale: 1.75, shadow: 16, sway: 9, keyAt: [-12, 12, 12], story,
      update(u) { lc.intensity = 72 * (1 + 0.35 * Math.sin(u * TAU * 9)); const s = story(u); board.position.set(s.p[0], s.p[1] - 0.06, s.p[2]); board.rotation.set(0, s.ride, s.bank); board.visible = !(u > 0.905 && u < 0.965); camp.pose({ sit: 1, arms: 0.45, bob: 0.02 * Math.sin(u * TAU * 6), blink: fract(u * 5) < 0.06 }); st.rotation.x = Math.sin(u * TAU * 2) * 0.12; },
    };
  },
};
