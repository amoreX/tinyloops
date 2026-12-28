import { TAU, arc, clamp, fract, inOut, lerp, pulse, smooth } from '../core/math.js';

export default {
  id: 'islands', name: 'Saltellini Isolini', where: 'A ring of floating islands',
  story: 'A little gang leapfrogs around six islands that dip every time someone lands.',
  defaults: { format: 'wide', style: 'papercut', palette: 'picnic', actor: ['ghost', 'duck', 'cat'], seconds: 12, crew: 3 },
  music: { root: 62, mode: 'major', lead: 'pluck', steps: 48, chords: [0, 3, 4, 0] },
  beats: [[0.105, 'boing'], [0.272, 'boing2'], [0.438, 'boing3'], [0.605, 'boing4'], [0.772, 'boing5'], [0.938, 'boing6']],
  build(k) {
    const { r, noise, THREE } = k; k.sky({ top: k.mixc('bg', 'hot', 0.12), bottom: 'bg2', sun: [0.0, 0.5, 0.3], sunColor: k.mixc('light', 'glow', 0.25), bands: 7 }); const N = 6, RX = 7.6, RZ = 4.6, off = 0.25;
    const isl = Array.from({ length: N }, (_, i) => { const a = TAU * (i / N) + 0.52, x = Math.cos(a) * RX, z = Math.sin(a) * RZ, y = [0.5, -0.3, 0.2, 1.0, 1.7, 1.2][i]; return { g: k.group([x, y, z]), x, y, z, i, R: [1.55, 1.7, 1.6, 1.5, 1.75, 1.5][i] }; });
    const flat = (c) => k.mat(c, { flat: false, glow: 0.18 });
    isl.forEach(({ g, R, i }) => {
      k.cyl(R, R * 1.02, 0.3, flat('ground'), [0, -0.15, 0], { parent: g, seg: 26 }); k.cyl(R * 1.02, R * 0.93, 0.22, flat('ground2'), [0, -0.4, 0], { parent: g, seg: 26 });
      k.lathe([[R * 0.92, 0], [R * 0.8, -0.5], [R * 0.5, -1.1], [R * 0.2, -1.8], [0, -2.1]], flat('stone'), [0, -0.5, 0], { parent: g, seg: 9 }); for (let j = 0; j < 5; j++) k.ball(0.16, flat(k.mixc('stone', 'light', 0.25)), [Math.cos(j * 2.1) * R * 0.72, -0.9 - (j % 3) * 0.2, Math.sin(j * 2.1) * R * 0.72], { parent: g, detail: 1 });
      for (let j = 0; j < 8; j++) { const a = r() * TAU, d = R * r.range(0.72, 0.92); k.cone(0.07, 0.3, flat('leaf2'), [Math.cos(a) * d, 0.12, Math.sin(a) * d], { parent: g, seg: 4 }); }
    });
    const back = (i) => { const q = isl[i]; const l = Math.hypot(q.x, q.z); return q; };
    // one landmark each, pushed behind the landing spot
    k.tree([0.55, 0, -0.75], 1.35, 'leaf', { parent: isl[0].g }); k.house([-0.75, 0, -0.65], 0.95, 'light', 'hot', { parent: isl[1].g, rot: 0.3 }); { const g = isl[2].g; [[-0.7, -0.6, 0.85, 'hot'], [-0.2, -0.95, 0.55, 'glow'], [0.75, -0.75, 0.5, 'hot']].forEach(([x, z, s, c]) => k.mushroom([x, 0, z], s, c, { parent: g, hdr: 1 })); }
    let sails; { const g = k.group([-0.6, 0, -0.55], isl[3].g); k.cyl(0.34, 0.55, 1.8, flat('light'), [0, 0.9, 0], { parent: g, seg: 10 }); k.cone(0.48, 0.5, flat('hot'), [0, 2.05, 0], { parent: g }); sails = k.group([0, 1.75, 0.5], g); for (let j = 0; j < 4; j++) { const b = k.group([0, 0, 0], sails); b.rotation.z = j * Math.PI / 2; k.box(0.3, 1.2, 0.04, flat('glow'), [0.08, 0.75, 0], { parent: b }); } }
    [[-0.8, -0.5, 0.95], [-0.15, -1.05, 0.75], [0.85, -0.7, 0.85]].forEach(([x, z, s]) => k.pine([x, 0, z], s, 'leaf', { parent: isl[4].g })); { const g = isl[5].g; k.box(0.12, 1.5, 0.12, flat('wood'), [-0.7, 0.75, -0.4], { parent: g }); k.box(0.12, 1.5, 0.12, flat('wood'), [0.8, 0.75, -0.4], { parent: g }); k.box(1.9, 0.14, 0.2, flat('hot'), [0.05, 1.5, -0.4], { parent: g }); k.box(1.6, 0.1, 0.14, flat('hot'), [0.05, 1.2, -0.4], { parent: g }); }
    // bridges of bunting, clouds, balloon, birds
    const cm = k.mat('light', { flat: false, glow: 0.3 }); const cl = [[-11, 4.6, -9, 1.5, 1], [2, 6.4, -12, 1.9, 1], [12, 3.4, -10, 1.35, 1], [-6, -3.2, 5.5, 1.15, 1], [6, -3.6, 6, 1.35, 1], [0, -2.6, -4, 1.7, 1]].map(([x, y, z, s]) => ({ g: k.cloud([x, y, z], s, cm, { cast: false }), x }));
    const bal = k.group(); const bc = ['hot', 'light', 'glow', 'light']; for (let i = 0; i < 12; i++) { const g = new THREE.SphereGeometry(1.1, 6, 16, i / 12 * TAU, TAU / 12); k.mesh(g, flat(bc[i % 4]), [0, 0, 0], { parent: bal, s: [1, 1.15, 1] }); } k.cyl(0.32, 0.26, 0.4, flat('wood'), [0, -1.95, 0], { parent: bal }); for (const [x, z] of [[-0.28, 0.1], [0.28, 0.1]]) k.cyl(0.015, 0.015, 0.8, flat('wood'), [x * 1.4, -1.45, z], { parent: bal, rot: [0, 0, -x * 0.9], seg: 4 }); const pilot = k.extra(); bal.add(pilot.group); pilot.group.position.set(0, -1.95, 0); pilot.group.scale.setScalar(0.62);
    const birds = [0, 1, 2, 3, 4].map((i) => { const g = k.group(), m = k.mat('wood', { double: true, glow: 0.2 }); const w = [-1, 1].map((s) => { const q = new THREE.PlaneGeometry(0.42, 0.15); q.rotateX(-Math.PI / 2); q.translate(s * 0.2, 0, 0); return k.mesh(q, m, [0, 0, 0], { parent: g, cast: false }); }); return { g, w, i }; });
    const crew = Math.max(1, k.recipe.crew ?? 3); const dip = (i, u) => { let d = 0; for (let c = 0; c < crew; c++) { const w = fract(u + c / crew), at = fract((i + off) / N * 1 - 0.0 + 0.0); const t = fract(w - (i / N + 0.105 - 1 / N) + 1e-6); if (t < 0.16) d = Math.max(d, Math.exp(-t * 26) * Math.sin(Math.min(1, t * 60) * Math.PI / 2)); } return d; };
    const top = (i, u) => { const q = isl[i], o = k.live.isles ? k.live.isles[i] : null; if (o) { const f = top0(i, u); return [f[0] + o.x, f[1] + o.y, f[2] + o.z]; } return top0(i, u); }, top0 = (i, u) => { const q = isl[i]; return [q.x + 0.15, q.y - dip(i, u) * 0.62 + Math.sin(TAU * (u * 2 + i * 0.37)) * 0.09, q.z + 0.45]; };
    const story = (w, c) => { const u = fract(w - (c ?? 0) / crew), s = w * N, i = Math.floor(s) % N, t = fract(s), j = (i + 1) % N; if (t < 0.36) { const p = top(i, u); return { p, pose: { squash: 0.55 * pulse(t, 0.0, 0.0, 0.2) + 0.5 * smooth(0.2, 0.36, t), arms: 0.2 }, face: null }; } if (t < 0.63 + 0.0) { const q = (t - 0.36) / 0.27, a = top(i, u), b = top(j, u); return { p: arc(a, b, 2.5, q), pose: { arms: 1, squash: -0.4 * (1 - q), roll: c === 1 ? -TAU * inOut(q) : 0 } }; } const p = top(j, u); return { p, pose: { squash: 0.6 * pulse(t, 0.65, 0.02, 0.2), arms: 0.6 * (1 - (t - 0.63) / 0.37) } }; };
    // land at t=0.63 of each sixth => island j lands at (j-1+0.63)/6 = j/6 - 1/6 + 0.105
    k.swarm(48, k.dot(0.14), cm, (o, n, u, q) => { const i = n % N, d = dip(i, u); if (d < 0.05) return false; const p = isl[i], a = q[0] * TAU, t = 1 - d; o.position.set(p.x + 0.15 + Math.cos(a) * (0.5 + t * 1.1), top(i, u)[1] + 0.12 + t * 0.3 * q[1], p.z + 0.45 + Math.sin(a) * (0.4 + t * 0.7)); o.scale.setScalar(d * 1.3); });
    return {
      parts: { isl, top, sails: () => sails, bal, cl, birds },
      frame: { center: [0, 1.0, 0], w: 21.5, h: 12.6, story: { center: [0, 0.6, 0], w: 19.6, h: 30 }, square: { center: [0, 0.8, 0], w: 20.4, h: 18 } }, view: { el: 21, fov: 22 }, actorScale: 1.18, shadow: 14, turn: 0.55, sway: 6, story, depth: 30,
      update(u) { isl.forEach((q) => { const p = top(q.i, u); q.g.position.set(p[0] - 0.15, p[1], p[2] - 0.45); q.g.rotation.z = dip(q.i, u) * 0.07 * (q.i % 2 ? 1 : -1); }); sails.rotation.z = -TAU * u * 3; cl.forEach(({ g, x }, i) => { g.position.x = x + Math.sin(TAU * (u + i / 6)) * 0.9; }); const a = TAU * u + 1.2; bal.position.set(Math.sin(a) * 1.0 + 4.1, 4.3 + Math.sin(a * 2) * 0.35, -5); bal.rotation.z = Math.cos(a) * 0.06; pilot.pose({ wave: fract(u * 2) < 0.5 ? u * 24 : null }); birds.forEach(({ g, w, i }) => { const t = fract(u + 0.1); g.position.set(lerp(-16, 16, t) - Math.abs(i - 2) * 0.7, 5.0 + (i - 2) * 0.42 + Math.sin(TAU * u * 2) * 0.3, -5); w.forEach((m, j) => (m.rotation.z = (j ? 1 : -1) * Math.sin(TAU * (u * 24 + i * 0.2)) * 0.7)); }); },
    };
  },
};
