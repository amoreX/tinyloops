import { TAU, clamp, fract, lerp, pulse, smooth } from '../core/math.js';

export default {
  id: 'caravan', name: 'Hydrate or Diedrate', where: 'A desert that never ends',
  story: 'A slow caravan crosses endless dunes while the sun goes over and the moon takes its turn.',
  defaults: { format: 'wide', style: 'riso', palette: 'dune', actor: ['ghost', 'sprout', 'duck'], seconds: 14, crew: 3 },
  music: { root: 52, mode: 'phrygian', lead: 'pluck', steps: 28, chords: [0, 1, 0, 6] },
  beats: [[0.12, 'bell'], [0.4, 'bell2'], [0.55, 'tumble'], [0.75, 'owl']],
  build(k) {
    const { r, noise, THREE } = k; const sky = k.sky({ top: 'bg2', bottom: 'bg', sun: [0, 0.4, 0.17], sunColor: 'light' }); const L = 36; const wrap = (x) => ((x % L) + L * 1.5) % L - L / 2;
    // dunes are periodic in x, so scrolling one period closes the loop
    const dune = (seed, amp) => { const w = Array.from({ length: 5 }, (_, i) => [i + 1, r() * TAU, amp / (i + 1), r() * 0.7]); return (x, z) => w.reduce((s, [f, ph, a, q]) => s + a * (1 - Math.abs(Math.sin((x / L * TAU * f + ph + z * 0.12 * q) / 1))), 0); };
    const layers = [];
    const strip = (z, d, amp, y, color, speed, sz = 24) => { const f = dune(0, amp), g = k.group([0, y, z]); for (let i = -1; i <= 1; i++) k.terrain(L, d, 160, sz, (x, zz) => (zz > d / 2 - (d / sz) * 1.01 ? -9 : f(x, zz)), color, [i * L, 0, 0], { parent: g }); layers.push([g, speed]); return f; };
    strip(-36, 16, 2.6, -1.4, k.mat(k.mixc('ground2', 'bg', 0.62)), 1, 8); strip(-23, 14, 2.0, -1.9, k.mat(k.mixc('ground2', 'bg', 0.3)), 1, 10); strip(-12, 12, 1.3, -1.5, k.mat(k.mixc('ground', 'bg', 0.25)), 1, 14);
    const base = k.group(); const gy = (x, z) => 0.16 * Math.sin(x / L * TAU * 4 + z * 0.4) + 0.1 * Math.sin(x / L * TAU * 9 - z) ; for (let i = -1; i <= 1; i++) k.terrain(L, 16, 200, 60, (x, z) => gy(x, z) + 0.035 * Math.sin(x / L * TAU * 40 + z * 3 + 2 * Math.sin(x / L * TAU * 3)) + (z > 2.5 ? -(z - 2.5) * 0.12 : 0), k.mat('ground'), [i * L, 0, 0], { parent: base }); layers.push([base, 1]);
    layers.forEach((l, i) => { l[2] = [1, 1, 1, 1][i]; });
    // things that pass by; all travel exactly one period
    const items = []; const pass = (x, z, make) => { const g = k.group([0, gy(x, z), z]); g.userData.pass = true; make(g); items.push([g, x]); };
    const cactus = (g, s) => { g.userData.kind = 'cactus'; g.scale.setScalar(s); const m = k.mat('leaf', { flat: false }); const c = (x, y, h, rr) => { const q = new THREE.CapsuleGeometry(rr, h, 4, 10); k.mesh(q, m, [x, y, 0], { parent: g }); }; c(0, 1.0, 1.7, 0.27); c(0.62, 1.25, 0.6, 0.17); c(-0.58, 1.0, 0.5, 0.16); k.box(0.5, 0.2, 0.2, m, [0.35, 0.95, 0], { parent: g }); k.box(0.5, 0.2, 0.2, m, [-0.32, 0.75, 0], { parent: g }); k.ball(0.14, k.mat('hot', { glow: 0.3 }), [0, 2.18, 0], { parent: g }); };
    [[-15, -3.4, 1.25], [-6, -5.6, 0.9], [4, -4.2, 1.5], [12, -3.2, 0.8], [15.5, 3.4, 0.9], [-10.5, 3.1, 0.7]].forEach(([x, z, s]) => pass(x, z, (g) => cactus(g, s)));
    [[-12, 2.6, 0.4], [1, 3.6, 0.5], [8.5, 2.7, 0.35], [-2, -3, 0.6], [9, -5.5, 1.1]].forEach(([x, z, s]) => pass(x, z, (g) => k.rock(s, k.mat('stone'), [0, 0.1, 0], { parent: g })));
    pass(-1.5, -7.5, (g) => { const m = k.mat('stone'); k.rock(1.3, m, [-2.2, 1.1, 0], { parent: g, squash: [0.8, 1.7, 0.8] }); k.rock(1.2, m, [2.2, 1.0, 0], { parent: g, squash: [0.8, 1.6, 0.8] }); k.rock(1.5, m, [0, 3.3, 0], { parent: g, squash: [2.0, 0.55, 0.8] }); });
    pass(13.5, -7, (g) => { k.box(2.4, 2.4, 2.4, k.mat('light'), [0, 1.1, 0], { parent: g }); k.box(1.6, 1.5, 1.8, k.mat('light'), [1.9, 0.7, 0.2], { parent: g }); k.mesh(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), k.mat('water', { flat: false }), [0, 2.3, 0], { parent: g }); k.box(0.5, 0.95, 0.1, k.mat('ground2'), [0, 0.45, 1.22], { parent: g }); k.box(0.35, 0.4, 0.1, k.mat('ground2'), [0.7, 1.5, 1.22], { parent: g }); k.box(0.35, 0.4, 0.1, k.mat('ground2'), [-0.7, 1.5, 1.22], { parent: g }); k.tree([-2.1, 0, 0.6], 1.5, 'leaf', { parent: g }); });
    pass(7, 3.1, (g) => { k.box(0.1, 1.2, 0.1, k.mat('wood'), [0, 0.5, 0], { parent: g }); k.box(1.0, 0.32, 0.08, k.mat('light'), [0.2, 1.05, 0], { parent: g, rot: [0, 0, 0.08] }); });
    // camels
    const n = Math.max(1, k.recipe.crew ?? 3), camels = []; const kinds = Array.isArray(k.recipe.actor) ? k.recipe.actor : [k.recipe.actor];
    for (let i = 0; i < n; i++) {
      const s = i === 0 ? 1.12 : 0.92 - (i % 3) * 0.06, g = k.group(); g.scale.setScalar(s); const m = k.mat(k.mixc('wood', 'glow', 0.42 + 0.12 * (i % 2)), { flat: false }), cl = k.mat(['hot', 'water', 'leaf'][i % 3], { flat: false }), bodyG = k.group([0, 1.75, 0], g);
      k.ball(0.75, m, [0, 0, 0], { parent: bodyG, s: [1.45, 0.82, 0.72] }); k.ball(0.34, m, [-0.56, 0.58, 0], { parent: bodyG }); k.ball(0.34, m, [0.6, 0.56, 0], { parent: bodyG }); k.ball(0.6, cl, [0.02, 0.38, 0], { parent: bodyG, s: [0.75, 0.6, 1.02] }); k.ball(0.35, cl, [-0.1, -0.05, 0.56], { parent: bodyG, s: [1.1, 1.05, 0.5] }); k.tube([[0.9, 0.1, 0], [1.4, 0.15, 0], [1.65, 0.75, 0], [1.72, 1.25, 0]], 0.19, m, { parent: bodyG }); const head = k.group([1.8, 1.4, 0], bodyG); k.ball(0.28, m, [0.12, 0, 0], { parent: head, s: [1.45, 0.85, 0.8] }); for (const z of [-0.13, 0.13]) { k.cone(0.07, 0.2, m, [-0.12, 0.27, z], { parent: head }); k.ball(0.055, k.mat('#1a1020'), [0.2, 0.09, z * 1.7], { parent: head }); } k.tube([[-1.05, 0.15, 0], [-1.28, 0, 0], [-1.32, -0.4, 0]], 0.05, m, { parent: bodyG });
      const legs = [[0.62, 0.28], [0.62, -0.28], [-0.62, 0.28], [-0.62, -0.28]].map(([x, z]) => { const h = k.group([x, 1.45, z], g); k.cyl(0.13, 0.085, 1.42, m, [0, -0.66, 0], { parent: h, seg: 8 }); k.box(0.24, 0.12, 0.2, k.mat('wood'), [0.04, -1.38, 0], { parent: h }); return h; });
      const a = k.extra(kinds[i % kinds.length]); bodyG.add(a.group); a.group.position.set(0.02, 0.62, 0); a.group.rotation.y = 0.75; a.group.scale.setScalar(1.02); camels.push({ g, bodyG, legs, head, a, i, x: 3.4 - i * 4.4 + (n - 1) * 0.9, z: [0, 0.35, -0.3][i % 3], s });
    }
    for (let i = 0; i < n - 1; i++) { const A = camels[i], B = camels[i + 1]; k.tube([[A.x - 1.4 * A.s, 1.85 * A.s, A.z], [(A.x + B.x) / 2 + 0.2, 1.75, (A.z + B.z) / 2], [B.x + 1.95 * B.s, 2.85 * B.s, B.z]], 0.03, k.mat('wood'), { seg: 12 }); }
    const weed = k.group(), wm = k.mat('wood'); for (let i = 0; i < 5; i++) k.mesh(new THREE.TorusGeometry(0.4, 0.035, 5, 14), wm, [0, 0, 0], { parent: weed, rot: [i, i * 1.7, 0] });
    const top = sky.uTop.value, bot = sky.uBot.value, sc = sky.uSunC.value, D1 = k.c.bg2.clone(), D2 = k.c.bg.clone(), N1 = k.mixc('water', '#101040', 0.45), N2 = k.mixc('hot', 'water', 0.45);
    k.swarm(40, k.dot(0.07), k.mat('ground'), (o, i, u, q) => { const c = camels[i % n], f = i % 2 ? 0.62 : -0.62, t = fract(u * 14 + q[0]); o.position.set(c.x + f * c.s - t * 0.9, 0.12 + t * (1 - t) * 0.9 * q[1], c.z + (q[2] - 0.5) * 0.8); o.scale.setScalar((1 - t) * 1.4); });
    return {
      parts: { L, sky, base, camels, items, weed, gy: (x, z, u) => gy(wrap(x + L * u), z) },
      frame: { center: [0.4, 3.3, 0], w: 19.5, h: 10.8, story: { center: [0.4, 3.6, 0], w: 9.5, h: 14 }, square: { center: [0.4, 3.2, 0], w: 13.5, h: 13 }, portrait: { center: [0.4, 3.2, 0], w: 12, h: 13 } }, view: { el: 7, fov: 24 }, shadow: 15, depth: 60, sway: 0,
      update(u) {
        layers.forEach(([g, s]) => { g.position.x = -L * u * s; }); items.forEach(([g, x]) => (g.position.x = wrap(x - L * u)));
        const D = u + k.live.day, d = Math.sin(TAU * D + 0.6), day = smooth(-0.28, 0.3, d); top.copy(N1).lerp(D1, day); bot.copy(N2).lerp(D2, day); sc.copy(k.c.light).lerp(k.c.glow, 0.4 * day); const isDay = d > 0, a = fract((TAU * D + 0.6) / Math.PI); sky.uSun.value.set(lerp(-1.15, 1.15, a), -0.12 + 0.85 * Math.sin(a * Math.PI), isDay ? 0.2 : 0.12);
        k.key.position.set(-14 * Math.cos(TAU * D + 0.6), 5 + 12 * Math.sin(a * Math.PI), 9); k.key.intensity = k.pal.keyI * lerp(0.35, 1, day); k.hemi.intensity = k.pal.ambI * lerp(1.1, 1.6, day);
        camels.forEach(({ g, bodyG, legs, head, a: rider, i, x, z }) => { const w = u * 14 + i * 0.37; g.position.set(x, gy(wrap(x + L * u), z) + 0.04, z); legs.forEach((l, j) => { const ph = w + [0, 0.5, 0.25, 0.75][j]; l.rotation.z = Math.sin(ph * TAU) * 0.36; l.position.y = 1.47 + Math.max(0, Math.cos(ph * TAU)) * 0.1; }); bodyG.position.y = 1.75 + Math.sin(w * TAU * 2) * 0.05; bodyG.rotation.z = Math.sin(w * TAU) * 0.035; head.rotation.z = Math.sin(w * TAU + 1) * 0.1; rider.pose({ sit: 1, roll: -Math.sin(w * TAU) * 0.09, arms: i === 0 ? 0.15 + pulse(u, 0.4, 0.03, 0.12) : 0.15, wave: i === 1 && u > 0.12 && u < 0.26 ? u * 24 : null }); });
        const t = u; weed.position.set(lerp(-15, 15, fract(t * 1 + 0.0)) , 0.42 + Math.abs(Math.sin(t * TAU * 5)) * 0.6, 2.1); weed.rotation.z = -TAU * t * 7;
      },
    };
  },
};
