import { TAU, clamp, fract, lerp, pulse, smooth } from '../core/math.js';

// The big thing in the middle: about 4 tall, under 1.9 in radius. Each returns
//   update(u)          moves it; `s.live` adds what a visitor has done
//   toy: [text, group] what the page suggests doing with it
//   beats              sounds pinned to what it does
const face = (s, g, y, z, w = 0.42, size = 0.15) => { for (const x of [-w, w]) s.k.ball(size, s.m('#17131f'), [x, y, z], { parent: g, s: [1, 1.4, 0.6], detail: 2, cast: false }); };

export const LANDMARKS = {
  ferris(s) {
    const { k, m } = s, C = ['hot', 'glow', 'water', 'leaf2', 'light', 'leaf'], wheel = k.group([0, 2.75, 0]), pods = [];
    for (const z of [-0.45, 0.45]) { k.mesh(new k.THREE.TorusGeometry(2.05, 0.07, 6, 40), m('light'), [0, 0, z], { parent: wheel }); for (const x of [-1, 1]) k.cyl(0.09, 0.13, 3, m('stone'), [x * 0.75, 1.35, z * 1.6], { rot: [0, 0, x * 0.5] }); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.box(0.07, 4.1, 0.07, m('stone'), [0, 0, 0.45], { parent: wheel, rot: [0, 0, a / 2] }); const g = k.group([Math.cos(a) * 2.05, Math.sin(a) * 2.05, 0], wheel); k.cyl(0.4, 0.28, 0.45, m(C[i]), [0, -0.42, 0], { parent: g, seg: 12 }); k.cone(0.46, 0.25, m(C[i]), [0, 0.12, 0], { parent: g, seg: 12 }); k.cyl(0.03, 0.03, 0.5, m('light'), [0, -0.1, 0], { parent: g, seg: 5 }); pods.push(g); }
    k.cyl(0.25, 0.25, 1.2, m('glow'), [0, 2.75, 0], { rot: [Math.PI / 2, 0, 0] });
    return { update(u) { wheel.rotation.z = TAU * u + s.live.spin; pods.forEach((g) => { g.rotation.z = -wheel.rotation.z + 0.12 * Math.sin(TAU * u * 3); }); }, toy: ['Spin the big wheel', wheel], beats: [[0.1, 'ratchet']] };
  },
  rocket(s) {
    const { k, m } = s, g = k.group(), fly = (u) => smooth(0.36, 0.52, u) * smooth(0.86, 0.7, u);
    k.lathe([[0.55, 0.5], [0.85, 1.1], [0.95, 2], [0.72, 3], [0.3, 3.7], [0, 4]], m('light'), [0, 0, 0], { parent: g, seg: 24 });
    k.lathe([[0.73, 2.98], [0.31, 3.68], [0, 4.02]], m('hot'), [0, 0.01, 0], { parent: g, seg: 24 }); k.ball(0.36, m('water', { glow: 0.5 }), [0, 2.25, 0.75], { parent: g, s: [1, 1, 0.5] }); k.mesh(new k.THREE.TorusGeometry(0.38, 0.08, 6, 20), m('glow'), [0, 2.25, 0.86], { parent: g });
    for (let i = 0; i < 3; i++) { const f = k.group([0, 0, 0], g); f.rotation.y = i * TAU / 3 + 0.5; k.box(0.9, 1, 0.12, m('hot'), [0.95, 0.75, 0], { parent: f, rot: [0, 0, -0.35] }); }
    const fire = k.cone(0.45, 1.6, k.lit('glow', 1.7), [0, -0.3, 0], { parent: g, rot: [Math.PI, 0, 0], cast: false }); k.cyl(1.35, 1.5, 0.22, m('stone'), [0, 0.1, 0], { seg: 24 });
    k.swarm(34, k.dot(0.3), m('light', { glow: 0.35 }), (o, i, u, q) => { const p = pulse(u, 0.4, 0.05, 0.22) + pulse(u, 0.84, 0.05, 0.14); if (p < 0.03) return false; const a = q[0] * TAU, d = (1 - p) * 2.6 * (0.5 + q[1]) + 0.7; o.position.set(Math.cos(a) * d, 0.3 + q[2] * 0.7 * (1 - p), Math.sin(a) * d); o.scale.setScalar(p * (0.6 + q[3] * 0.9)); });
    return { update(u) { const f = fly(u) + s.live.jump * 0.25; g.position.y = 0.2 + f * 9; g.position.x = u > 0.3 && u < 0.4 ? 0.05 * Math.sin(u * TAU * 60) : 0; fire.scale.setScalar(clamp(smooth(0.33, 0.38, u) * smooth(0.9, 0.84, u) + s.live.jump) * (1 + 0.15 * Math.sin(TAU * u * 30)) + 0.001); }, toy: ['Tap the rocket to boost it', g], beats: [[0.36, 'rocket'], [0.86, 'land']] };
  },
  carousel(s) {
    const { k, m } = s, C = ['hot', 'glow', 'water', 'leaf2', 'light', 'leaf'], g = k.group(), rides = [];
    k.cyl(1.9, 2, 0.3, m('hot'), [0, 0.15, 0], { seg: 32 }); k.cyl(0.32, 0.32, 2.6, m('glow'), [0, 1.5, 0]);
    for (let i = 0; i < 12; i++) k.mesh(new k.THREE.ConeGeometry(2.15, 1.1, 1, 1, true, i / 12 * TAU, TAU / 12), m(i % 2 ? 'light' : 'hot', { double: true }), [0, 3.35, 0], { parent: g }); k.ball(0.22, m('glow', { glow: 0.5 }), [0, 4, 0], { detail: 2 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, p = k.group([Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4], g); p.rotation.y = -a; k.cyl(0.04, 0.04, 2.6, m('light'), [0, 1.55, 0], { parent: p, seg: 6 }); const h = k.group([0, 1.1, 0], p); k.ball(0.32, m(C[i]), [0, 0, 0], { parent: h, s: [0.7, 0.75, 1.25], detail: 2 }); k.ball(0.19, m(C[i]), [0, 0.32, 0.36], { parent: h, s: [0.8, 1.2, 1], detail: 2 }); for (const z of [-0.2, 0.2]) k.cyl(0.05, 0.05, 0.35, m('light'), [0, -0.33, z], { parent: h, seg: 5 }); rides.push(h); }
    return { update(u) { g.rotation.y = -TAU * u - s.live.spin; rides.forEach((h, i) => { h.position.y = 1.15 + 0.3 * Math.sin(TAU * (u * 5 + i / 3)); }); }, toy: ['Spin the carousel', g], beats: [[0.05, 'chest']] };
  },
  teapot(s) {
    const { k, m } = s, g = k.group(), lid = k.group([0, 2.35, 0], g);
    k.lathe([[0.9, 0], [1.5, 0.5], [1.7, 1.2], [1.45, 1.9], [0.95, 2.35]], m('water'), [0, 0, 0], { parent: g, seg: 32 }); k.cyl(1.72, 1.72, 0.18, m('light'), [0, 1.2, 0], { parent: g, seg: 32 });
    k.tube([[1.4, 0.8, 0], [2.1, 1.2, 0], [2.2, 1.9, 0], [2.6, 2.3, 0]], 0.24, m('water'), { parent: g }); k.mesh(new k.THREE.TorusGeometry(0.72, 0.17, 8, 20, Math.PI * 1.1), m('water'), [-1.55, 1.3, 0], { parent: g, rot: [0, 0, 1.45] });
    k.lathe([[0.98, 0], [0.7, 0.3], [0, 0.42]], m('light'), [0, 0, 0], { parent: lid, seg: 28 }); k.ball(0.22, m('hot'), [0, 0.55, 0], { parent: lid, detail: 2 }); face(s, g, 1.62, 1.5);
    k.swarm(22, k.dot(0.24), m('light', { glow: 0.5 }), (o, i, u, q) => { const t = fract(u * 2 + q[0]); o.position.set(2.65 + t * 0.7 + Math.sin(TAU * (t + q[1])) * 0.2, 2.4 + t * 2.2, (q[2] - 0.5) * 0.3); o.scale.setScalar(Math.sin(Math.PI * t) * (0.5 + q[3] * 0.7)); });
    return { update(u) { const b = pulse(u, 0.25, 0.02, 0.12) + pulse(u, 0.75, 0.02, 0.12) + s.live.jump; lid.position.y = 2.35 + b * 0.55; lid.rotation.z = b * 0.35 * Math.sin(TAU * u * 24); }, toy: ['Tap the teapot to pop its lid', g], beats: [[0.25, 'puff'], [0.75, 'ding']] };
  },
  donut(s) {
    const { k, m, r } = s, g = k.group([0, 2.1, 0]), T = k.THREE.TorusGeometry, C = ['light', 'water', 'leaf2', 'glow'];
    k.mesh(new T(1.35, 0.68, 14, 40), m(k.mixc('wood', 'glow', 0.45)), [0, 0, 0], { parent: g }); k.mesh(new T(1.35, 0.7, 14, 40), m('hot'), [0, 0, 0.09], { parent: g, s: [1, 1, 0.95] });
    for (let i = 0; i < 46; i++) { const a = r() * TAU, b = r.range(0.2, Math.PI - 0.2), d = 1.35 + Math.cos(b) * 0.7; k.box(0.24, 0.08, 0.08, m(C[i % 4]), [Math.cos(a) * d, Math.sin(a) * d, 0.1 + Math.sin(b) * 0.68], { parent: g, rot: [0, 0, r() * 3], cast: false }); }
    k.cyl(1, 1.2, 0.25, m('stone'), [0, 0.12, 0], { seg: 24 });
    return { update(u) { g.rotation.z = TAU * u + s.live.spin; g.position.y = 2.2 + 0.12 * Math.sin(TAU * u * 2); }, toy: ['Roll the donut', g], beats: [[0.3, 'slide']] };
  },
  toadstool(s) {
    const { k, m } = s, g = k.group(), smoke = m('light', { glow: 0.4 });
    k.lathe([[1.15, 0], [0.95, 0.8], [0.9, 1.7], [1.1, 2.2]], m('light'), [0, 0, 0], { parent: g, seg: 26 }); k.lathe([[1.0, 1.95], [2.3, 1.9], [2.35, 2.2], [1.9, 3.1], [1.05, 3.75], [0, 3.95]], m('hot'), [0, 0, 0], { parent: g, seg: 32 });
    for (const [a, y, q] of [[0.3, 2.9, 0.4], [1.3, 2.6, 0.5], [2.4, 2.9, 0.36], [3.6, 2.6, 0.45], [5, 2.8, 0.4], [1.0, 3.55, 0.3]]) { const d = lerp(2.32, 1.0, clamp((y - 2.2) / 1.4)); k.ball(q, m('light'), [Math.cos(a) * d, y, Math.sin(a) * d], { parent: g, s: [1, 0.8, 1], detail: 2 }); }
    k.box(0.62, 1.05, 0.15, m('wood'), [0, 0.5, 1.02], { parent: g }); k.ball(0.07, m('glow'), [0.18, 0.5, 1.13], { parent: g, detail: 1 }); k.ball(0.24, k.lit('glow', 1.5), [0, 1.5, 0.86], { parent: g, s: [1, 1, 0.4] }); k.cyl(0.2, 0.2, 0.8, m('stone'), [1.1, 3.65, -0.3], { parent: g });
    k.swarm(14, k.dot(0.24), smoke, (o, i, u, q) => { const t = fract(u * 2 + i / 14); o.position.set(1.1 + t * 0.9, 4.1 + t * 1.6, -0.3); o.scale.setScalar(Math.sin(Math.PI * t) * (0.7 + q[0] * 0.5)); });
    return { update(u) { g.scale.y = 1 + 0.03 * Math.sin(TAU * u * 4) - s.live.jump * 0.2; }, toy: ['Bounce the mushroom house', g], beats: [[0.4, 'door']] };
  },
  windmill(s) {
    const { k, m } = s, sails = k.group([0, 3.05, 0.95]);
    k.cyl(0.75, 1.25, 3.1, m('light'), [0, 1.55, 0], { seg: 14 }); k.cone(1, 1, m('hot'), [0, 3.6, 0], { seg: 14 }); k.box(0.55, 0.95, 0.15, m('wood'), [0, 0.48, 1.15]); k.box(0.4, 0.4, 0.1, k.lit('glow', 1.4), [0, 1.9, 0.98]);
    for (let i = 0; i < 4; i++) { const b = k.group([0, 0, 0], sails); b.rotation.z = i * TAU / 4; k.box(0.1, 2.1, 0.08, m('wood'), [0, 1.05, 0], { parent: b }); k.box(0.55, 1.5, 0.05, m('glow'), [0.3, 1.25, 0], { parent: b }); } k.ball(0.18, m('hot'), [0, 0, 0.1], { parent: sails, detail: 2 });
    return { update(u) { sails.rotation.z = -TAU * u * 2 - s.live.spin; }, toy: ['Spin the windmill', sails], beats: [[0.5, 'whoosh']] };
  },
  candle(s) {
    const { k, m } = s, C = ['hot', 'water', 'glow', 'leaf2', 'light'], fl = [], g = k.group();
    [[0, 0, 3.2, 0.5], [-1.15, 0.35, 2.2, 0.36], [1.15, 0.3, 2.5, 0.36], [-0.6, -1.1, 2.7, 0.34], [0.7, -1.05, 2.0, 0.34]].forEach(([x, z, h, q], i) => { k.cyl(q, q, h, m(C[i]), [x, h / 2, z], { parent: g, seg: 20 }); for (let j = 0; j < 4; j++) k.mesh(new k.THREE.TorusGeometry(q + 0.02, 0.05, 5, 20), m('light'), [x, h * (0.2 + j * 0.2), z], { parent: g, rot: [Math.PI / 2 - 0.35, 0, 0] }); const f = k.group([x, h + 0.12, z], g); k.ball(0.27, k.lit('glow', 1.8), [0, 0.32, 0], { parent: f, s: [0.8, 1.6, 0.8], cast: false }); fl.push(f); });
    const lamp = k.point('glow', 1.2, 9, [0, 4, 1]);
    return { update(u) { const out = clamp(s.live.jump * 1.6); fl.forEach((f, i) => { f.scale.set(1 - out, (1 + 0.2 * Math.sin(TAU * (u * (9 + i * 2) + i / 5))) * (1 - out) + 0.001, 1 - out); f.rotation.z = 0.14 * Math.sin(TAU * (u * 5 + i / 3)); }); lamp.intensity = (10 + 1.5 * Math.sin(TAU * u * 13)) * (1 - out); }, toy: ['Blow out the candles', g], beats: [[0.6, 'puff']] };
  },
  ufo(s) {
    const { k, m } = s, g = k.group(), cow = k.group(), beam = k.mesh(new k.THREE.CylinderGeometry(0.55, 1.5, 3.5, 28, 1, true), k.lit('glow', 1, { opacity: 0.32, double: true }), [0, 1.75, 0], { cast: false });
    k.lathe([[0, -0.25], [1, -0.25], [1.95, 0.1], [1.0, 0.45], [0, 0.5]], m('stone'), [0, 0, 0], { parent: g, seg: 36 }); k.ball(0.85, m('water', { glow: 0.4 }), [0, 0.42, 0], { parent: g, s: [1, 0.85, 1] }); const bulbs = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; bulbs.push(k.ball(0.15, k.lit('hot', 1.6), [Math.cos(a) * 1.55, 0.12, Math.sin(a) * 1.55], { parent: g, detail: 1, cast: false })); }
    k.ball(0.55, m('light'), [0, 0.5, 0], { parent: cow, s: [1.25, 0.85, 0.85], detail: 2 }); k.ball(0.32, m('light'), [0.72, 0.72, 0], { parent: cow, detail: 2 }); k.ball(0.2, m('hot'), [0.95, 0.62, 0], { parent: cow, detail: 2 }); for (const [x, z] of [[-0.35, 0.25], [0.35, 0.25], [-0.35, -0.25], [0.35, -0.25]]) k.cyl(0.08, 0.08, 0.35, m('light'), [x, 0.1, z], { parent: cow, seg: 6 }); for (const [x, y, z] of [[-0.2, 0.75, 0.35], [0.2, 0.45, 0.44], [-0.5, 0.45, 0.25]]) k.ball(0.17, m('#26212b'), [x, y, z], { parent: cow, detail: 1 });
    return { update(u) { const t = 0.5 - 0.5 * Math.cos(TAU * u); g.position.set(0.3 * Math.sin(TAU * u), 3.7 + 0.15 * Math.sin(TAU * u * 3) + s.live.jump, 0); g.rotation.y = TAU * u + s.live.spin; g.rotation.z = 0.1 * Math.sin(TAU * u * 2); cow.position.set(0, 0.05 + t * 2.1, 0); cow.rotation.set(0.5 * Math.sin(TAU * u * 2) * t, TAU * u, 0.4 * t); beam.scale.x = beam.scale.z = 1 + 0.05 * Math.sin(TAU * u * 11); bulbs.forEach((b, i) => { b.scale.setScalar(fract(u * 6 + i / 8) < 0.5 ? 1.2 : 0.7); }); }, toy: ['Spin the flying saucer', g], beats: [[0.2, 'boing'], [0.7, 'whoosh']] };
  },
  popcorn(s) {
    const { k, m } = s, g = k.group();
    k.box(2.3, 1.1, 1.8, m('hot'), [0, 0.55, 0], { parent: g }); for (let i = 0; i < 5; i++) k.box(0.23, 1.12, 1.82, m('light'), [-0.92 + i * 0.46, 0.55, 0], { parent: g }); k.box(2.5, 0.25, 2, m('glow'), [0, 1.2, 0], { parent: g }); k.box(2.5, 0.3, 2, m('hot'), [0, 3.3, 0], { parent: g }); k.box(1.6, 0.5, 0.2, k.lit('glow', 1.3), [0, 3.7, 0.7], { parent: g });
    for (const [x, z] of [[-1.1, 0.8], [1.1, 0.8], [-1.1, -0.8], [1.1, -0.8]]) k.cyl(0.07, 0.07, 2, m('glow'), [x, 2.25, z], { parent: g, seg: 6 }); k.ball(1, m('light'), [0, 1.45, 0], { parent: g, s: [1, 0.45, 0.75] });
    k.swarm(60, k.rockGeo(0.17, 1, 0.5), m('light', { glow: 0.3 }), (o, i, u, q) => { const t = fract(u * 3 + q[0]), a = q[1] * TAU, big = q[5] < 0.35 ? 1 : 0, d = (big ? 2.6 : 0.8) * t * (0.4 + q[2] * 0.7); o.position.set(Math.cos(a) * d, 1.6 + (big ? 11 : 5) * t * (1 - t) * (0.6 + q[3] * 0.5) - (big ? t * t * 1.5 : 0), Math.sin(a) * d * 0.9 + (big ? t * 0.8 : 0)); o.rotation.set(t * 9, q[4] * 6, 0); o.scale.setScalar(smooth(0, 0.08, t) * smooth(1, 0.92, t)); }, { line: true });
    return { update(u) { g.scale.y = 1 + 0.025 * Math.sin(TAU * u * 12) + s.live.jump * 0.15; }, toy: ['Tap the popcorn machine', g], beats: [[0.12, 'pop'], [0.45, 'pop3'], [0.8, 'pop5']] };
  },
  gramophone(s) {
    const { k, m } = s, g = k.group(), horn = k.group([0.1, 1.6, -0.2], g), disc = k.cyl(0.95, 0.95, 0.08, m('#1b1822'), [0, 1.15, 0.2], { parent: g, seg: 30 });
    k.box(2.4, 1, 2.2, m('wood'), [0, 0.5, 0], { parent: g }); k.box(2.6, 0.15, 2.4, m('glow'), [0, 1.02, 0], { parent: g }); k.box(0.5, 0.02, 0.1, m('hot'), [0.4, 0.06, 0], { parent: disc }); k.cyl(0.35, 0.35, 0.1, m('hot'), [0, 0.01, 0], { parent: disc, seg: 20 });
    k.lathe([[0.1, 0], [0.16, 0.9], [0.45, 1.7], [1.1, 2.25], [1.65, 2.4]], m('glow', { double: true, glow: 0.45 }), [0, 0, 0], { parent: horn, seg: 28 }); k.cyl(0.3, 0.12, 0.5, m('hot'), [0, 1.2, 0], { parent: horn }); horn.rotation.set(0.3, 0, 0.85);
    k.swarm(12, k.dot(0.2), m('hot', { glow: 0.3 }), (o, i, u, q) => { const t = fract(u * 2 + i / 12); o.position.set((q[0] - 0.5) * 3 * t + 0.1, 3.4 + t * 1.9, 1.4 + t * 1.2); o.scale.set(0.9, 0.7, 0.9).multiplyScalar(Math.sin(Math.PI * t) * 1.2); });
    return { update(u) { disc.rotation.y = -TAU * u * 6 - s.live.spin * 2; const b = 0.05 * Math.sin(TAU * u * 8) + s.live.jump * 0.2; horn.scale.set(1 + b, 1 - b * 0.4, 1 + b); }, toy: ['Scratch the record', g], beats: [[0.5, 'shake']] };
  },
  jackbox(s) {
    const { k, m } = s, g = k.group(), up = k.group([0, 1.6, 0], g), lid = k.group([0, 1.7, -0.85], g), coils = [];
    k.box(1.7, 1.7, 1.7, m('hot'), [0, 0.85, 0], { parent: g }); for (const x of [-0.85, 0.85]) for (const z of [-0.85, 0.85]) k.box(0.2, 1.75, 0.2, m('glow'), [x, 0.86, z], { parent: g }); k.ball(0.45, m('light'), [0, 0.85, 0.86], { parent: g, s: [1, 1, 0.2] }); k.box(1.8, 0.15, 1.8, m('glow'), [0, 0, 0.85], { parent: lid });
    for (let i = 0; i < 6; i++) coils.push(k.mesh(new k.THREE.TorusGeometry(0.42, 0.08, 6, 20), m('light'), [0, 0, 0], { parent: up, rot: [Math.PI / 2, 0, 0] })); const head = k.group([0, 0, 0], up); k.ball(0.62, m('light'), [0, 0.4, 0], { parent: head }); face(s, head, 0.5, 0.55, 0.22, 0.09); k.ball(0.15, m('hot'), [0, 0.32, 0.62], { parent: head, detail: 2 }); for (const x of [-1, 1]) { k.cone(0.28, 0.9, m(x > 0 ? 'water' : 'hot'), [x * 0.42, 1.1, 0], { parent: head, rot: [0, 0, -x * 0.6] }); k.ball(0.13, m('glow'), [x * 0.7, 1.5, 0], { parent: head, detail: 2 }); }
    return { update(u) { const w = smooth(0.4, 0.43, u) * smooth(0.93, 0.8, u), wob = pulse(u, 0.43, 0.01, 0.35) * Math.sin(TAU * u * 15), h = clamp(w * (1 + wob * 0.35) + s.live.jump * 0.8, 0, 1.6); lid.rotation.x = -1.9 * clamp(h * 1.6); coils.forEach((c, i) => { c.position.set(wob * 0.25 * i / 5, -0.8 + (0.8 + h * 1.5) * i / 5, 0); }); head.position.set(wob * 0.3, -1.45 + h * 2.3, 0); head.visible = h > 0.05; g.rotation.z = u > 0.3 && u < 0.4 ? 0.04 * Math.sin(TAU * u * 50) : 0; }, toy: ['Tap the box. You know what happens', g], beats: [[0.34, 'ratchet'], [0.42, 'boing']] };
  },
  cactus(s) {
    const { k, m } = s, g = k.group(), c = m('leaf');
    k.cyl(1.25, 0.95, 1, m('hot'), [0, 0.5, 0], { seg: 20 }); k.cyl(1.38, 1.38, 0.28, m('hot'), [0, 1, 0], { seg: 20 }); const b = k.group([0, 1, 0], g); k.mesh(new k.THREE.CapsuleGeometry(0.82, 1.7, 8, 20), c, [0, 1.35, 0], { parent: b });
    const arms = [-1, 1].map((x) => { const a = k.group([x * 0.75, 1.3 + x * 0.2, 0], b); k.mesh(new k.THREE.CapsuleGeometry(0.28, 0.5, 6, 12), c, [x * 0.4, 0, 0], { parent: a, rot: [0, 0, Math.PI / 2] }); k.mesh(new k.THREE.CapsuleGeometry(0.28, 0.7, 6, 12), c, [x * 0.78, 0.45, 0], { parent: a }); return a; });
    for (const x of [-0.33, 0.33]) k.box(0.5, 0.34, 0.12, m('#17131f'), [x, 1.95, 0.8], { parent: b }); k.box(0.25, 0.08, 0.1, m('#17131f'), [0, 2.02, 0.82], { parent: b }); k.ball(0.25, m('hot'), [0.2, 3.1, 0.1], { parent: b, detail: 2, s: [1.3, 0.8, 1.3] }); k.tube([[-0.22, 1.5, 0.84], [0, 1.42, 0.88], [0.22, 1.52, 0.84]], 0.045, m('#17131f'), { parent: b });
    return { update(u) { const t = Math.sin(TAU * u * 8); b.rotation.z = 0.09 * t; b.scale.y = 1 + 0.04 * Math.cos(TAU * u * 16) + s.live.jump * 0.2; arms.forEach((a, i) => { a.rotation.z = 0.25 * Math.sin(TAU * u * 8 + i * 2); }); }, toy: ['Boop the cactus', g], beats: [[0.25, 'shake'], [0.75, 'shake3']] };
  },
  crystal(s) {
    const { k, m, r } = s, g = k.group(), C = ['water', 'glow', 'hot'], cs = [];
    [[0, 0, 4, 0.75, 0], [-0.95, 0.3, 2.6, 0.5, 0.35], [0.95, 0.2, 2.9, 0.52, -0.3], [0.35, 0.95, 1.7, 0.4, -0.1], [-0.4, -0.9, 2.4, 0.5, 0.15], [-0.75, 1.0, 1.1, 0.3, 0.3]].forEach(([x, z, h, q, a], i) => { const c = k.group([x, 0, z], g); c.rotation.set(z * 0.18, r() * 3, a); const mt = k.mat(C[i % 3], { glow: 0.7 }); k.cyl(q, q * 0.75, h * 0.72, mt, [0, h * 0.36, 0], { parent: c, seg: 6 }); k.cone(q, h * 0.28, mt, [0, h * 0.86, 0], { parent: c, seg: 6 }); cs.push(mt); });
    return { update(u) { cs.forEach((c, i) => { c.emissiveIntensity = 0.55 + 0.4 * Math.sin(TAU * (u * 2 + i / 6)) + s.live.jump; }); }, toy: ['Tap the crystals to light them up', g], beats: [[0.2, 'bell'], [0.7, 'ding']] };
  },
  cone(s) {
    const { k, m } = s, g = k.group();
    k.cone(1.15, 2.7, m('wood', { flat: true }), [0, 1.35, 0], { parent: g, seg: 14, rot: [Math.PI, 0, 0] }); for (let i = 1; i < 4; i++) k.mesh(new k.THREE.TorusGeometry(0.36 * i - 0.05, 0.04, 4, 24), m('glow'), [0, 0.8 * i - 0.05, 0], { parent: g, rot: [Math.PI / 2, 0, 0] });
    const sc = [['hot', 2.9, 1.2], ['light', 3.9, 0.98], ['water', 4.65, 0.72]].map(([c, y, q]) => k.ball(q, m(c), [0, y, 0], { parent: g })); k.ball(0.24, m('hot'), [0, 5.45, 0], { parent: sc[2], detail: 2 }).position.set(0, 0.85, 0); k.cyl(1.0, 1.3, 0.35, m('stone'), [0, 0.15, 0], { seg: 20 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; k.ball(0.26, m('hot'), [Math.cos(a) * 1.02, 2.45 - (i % 3) * 0.2, Math.sin(a) * 1.02], { parent: g, s: [0.9, 1.5, 0.9], detail: 2 }); }
    return { update(u) { sc.forEach((b, i) => { b.position.x = 0.1 * (i + 1) * Math.sin(TAU * u * 3 + i * 0.8) * (1 + s.live.jump * 3); }); }, toy: ['Wobble the ice cream', g], beats: [[0.55, 'drip']] };
  },
  clock(s) {
    const { k, m } = s, g = k.group(), big = k.group([0, 2.7, 0.86], g), small = k.group([0, 2.7, 0.88], g), bird = k.group([0, 3.95, 0], g);
    k.box(1.6, 3.6, 1.5, m('wood'), [0, 1.8, 0], { parent: g }); k.box(1.9, 0.25, 1.8, m('glow'), [0, 0.12, 0], { parent: g }); k.box(1.9, 0.22, 1.8, m('glow'), [0, 3.6, 0], { parent: g }); k.cone(1.45, 1.2, m('hot'), [0, 4.75, 0], { parent: g, seg: 4, rot: [0, Math.PI / 4, 0] }); for (const x of [-0.75, 0.75]) k.box(0.2, 0.6, 1.4, m('wood'), [x, 3.9, 0], { parent: g });
    k.cyl(0.72, 0.72, 0.12, m('light'), [0, 2.7, 0.78], { parent: g, rot: [Math.PI / 2, 0, 0], seg: 32 }); k.box(0.1, 0.55, 0.04, m('#17131f'), [0, 0.24, 0], { parent: big }); k.box(0.12, 0.38, 0.04, m('hot'), [0, 0.15, 0], { parent: small }); const pen = k.group([0, 1.8, 0.8], g); k.box(0.06, 1, 0.05, m('glow'), [0, -0.5, 0], { parent: pen }); k.cyl(0.22, 0.22, 0.08, m('glow', { glow: 0.4 }), [0, -1.05, 0], { parent: pen, rot: [Math.PI / 2, 0, 0] });
    k.ball(0.3, m('water'), [0, 0, 0], { parent: bird, detail: 2 }); k.cone(0.1, 0.25, m('glow'), [0, 0, 0.35], { parent: bird, rot: [Math.PI / 2, 0, 0], seg: 6 }); face(s, bird, 0.1, 0.24, 0.12, 0.05);
    return { update(u) { big.rotation.z = -TAU * u * 3 - s.live.spin; small.rotation.z = -TAU * u - s.live.spin / 3; pen.rotation.z = 0.35 * Math.sin(TAU * u * 6); const o = clamp(smooth(0.46, 0.49, u) * smooth(0.64, 0.6, u) + s.live.jump); bird.position.z = 0.2 + o * 1.1; bird.position.y = 3.95 + 0.06 * Math.sin(TAU * u * 24) * o; }, toy: ['Call the cuckoo', g], beats: [[0.49, 'owl'], [0.1, 'clank']] };
  },
  fountain(s) {
    const { k, m } = s, g = k.group(), w = m('water', { glow: 0.35 });
    k.lathe([[1.8, 0], [1.95, 0.6], [1.75, 0.6], [1.65, 0.4], [0, 0.4]], m('stone'), [0, 0, 0], { parent: g, seg: 32 }); k.cyl(1.68, 1.68, 0.06, w, [0, 0.46, 0], { parent: g, seg: 32, cast: false }); k.cyl(0.25, 0.4, 1.9, m('stone'), [0, 1.2, 0], { parent: g }); k.lathe([[0.2, 1.9], [1.05, 2.25], [1.05, 2.4], [0, 2.3]], m('stone'), [0, 0, 0], { parent: g, seg: 28 }); k.cyl(0.12, 0.2, 0.7, m('stone'), [0, 2.6, 0], { parent: g }); k.ball(0.2, m('glow'), [0, 3, 0], { parent: g, detail: 2 });
    k.swarm(170, k.dot(0.085), m('foam', { glow: 0.5 }), (o, i, u, q) => { const t = fract(u * 5 + q[0]), a = Math.floor(q[1] * 10) / 10 * TAU, top = q[2] < 0.5, d = top ? t * 1.0 : 1.0 + t * 0.5, j = 1 + s.live.jump * 1.2; o.position.set(Math.cos(a) * d, top ? 3 + (3.4 * t * (1 - t) - 0.7 * t) * j : 2.35 - 1.9 * t * t, Math.sin(a) * d); o.scale.setScalar(0.7 + q[3] * 0.7); });
    return { update() {}, toy: ['Turn the fountain up', g], beats: [[0.3, 'spout']] };
  },
  disco(s) {
    const { k, m, r } = s, g = k.group([0, 3.1, 0]), C = ['hot', 'glow', 'water', 'leaf2'];
    k.ball(1.15, m('stone', { glow: 0.1 }), [0, 0, 0], { parent: g }); for (let i = 0; i < 90; i++) { const y = 1 - (i + 0.5) / 45, a = i * 2.39996, q = Math.sqrt(1 - y * y); const t = k.box(0.24, 0.24, 0.06, k.lit(i % 3 ? 'light' : C[i % 4], 0.75 + r() * 0.6), [Math.cos(a) * q * 1.15, y * 1.15, Math.sin(a) * q * 1.15], { parent: g, cast: false }); t.lookAt(t.position.clone().multiplyScalar(2)); }
    k.cyl(0.07, 0.07, 1.4, m('light'), [0, 4.9, 0]); k.tube([[-1.9, 0, -0.6], [-1.9, 3.6, -0.6], [-1.2, 5.4, -0.3], [0, 5.6, 0]], 0.13, m('glow')); k.cyl(0.6, 0.7, 0.2, m('glow'), [-1.9, 0.1, -0.6]);
    k.swarm(32, new k.THREE.CircleGeometry(0.24, 14), k.lit('glow', 1.3), (o, i, u, q) => { const a = q[0] * TAU + TAU * u * (i % 2 ? 1 : -1), d = 1.6 + q[1] * 3; o.position.set(Math.cos(a) * d, 0.07, Math.sin(a) * d); o.rotation.x = -Math.PI / 2; o.scale.setScalar(0.5 + q[2] * 0.8); });
    return { update(u) { g.rotation.y = TAU * u * 2 + s.live.spin; }, toy: ['Spin the disco ball', g], beats: [[0.25, 'shake'], [0.5, 'ding'], [0.75, 'shake2']] };
  },
  egg(s) {
    const { k, m } = s, g = k.group(), top = k.group([0, 1.75, 0], g), chick = k.group([0, 0.9, 0], g), shell = m('light', { double: true }), E = [];
    for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + (i / 14) * Math.PI; E.push([Math.cos(a) * 1.35 * (1 - Math.sin(a) * 0.12), 1.75 + Math.sin(a) * 1.75]); } E[0][0] = 0; E[14][0] = 0; k.lathe(E.slice(0, 9), shell, [0, 0, 0], { parent: g, seg: 14 }); k.lathe(E.slice(8).map(([x, y]) => [x, y - 1.75]), shell, [0, 0, 0], { parent: top, seg: 14 });
    for (const [x, y, z] of [[-0.8, 1.2, 0.95], [0.7, 0.9, 1.05], [0.1, 1.45, 1.35]]) k.ball(0.24, m('hot'), [x, y, z], { parent: g, detail: 2, s: [1, 1, 0.5] });
    k.ball(0.95, m('glow'), [0, 0.2, 0], { parent: chick }); face(s, chick, 0.5, 0.82, 0.3, 0.11); k.cone(0.17, 0.35, m('hot'), [0, 0.28, 1.02], { parent: chick, rot: [Math.PI / 2, 0, 0], seg: 6 }); for (const x of [-1, 1]) k.ball(0.35, m('glow'), [x * 0.92, 0.15, 0], { parent: chick, s: [0.4, 0.9, 0.8], detail: 2 }); for (let i = 0; i < 3; i++) k.cone(0.08, 0.4, m('hot'), [(i - 1) * 0.14, 1.25, 0], { parent: chick, rot: [0, 0, (1 - i) * 0.4], seg: 5 });
    return { update(u) { const o = clamp(smooth(0.3, 0.36, u) * smooth(0.88, 0.8, u) + s.live.jump); top.position.y = 1.75 + o * 1.35; top.rotation.z = -0.25 * o; chick.position.y = 0.85 + o * 0.85 + 0.05 * Math.sin(TAU * u * 10) * o; chick.rotation.y = 0.5 * Math.sin(TAU * u * 3) * o; g.rotation.z = u > 0.18 && u < 0.3 ? 0.07 * Math.sin(TAU * u * 33) : 0; }, toy: ['Tap the egg to see who’s home', g], beats: [[0.2, 'tumble'], [0.33, 'pop'], [0.5, 'bird']] };
  },
  robot(s) {
    const { k, m } = s, g = k.group(), head = k.group([0, 3.05, 0], g), arms = [];
    k.box(1.8, 1.6, 1.3, m('water'), [0, 1.55, 0], { parent: g }); for (const x of [-0.5, 0.5]) k.box(0.5, 0.8, 0.7, m('stone'), [x, 0.4, 0], { parent: g }); k.box(1.1, 0.6, 0.1, m('light'), [0, 1.6, 0.68], { parent: g }); const dials = [-0.3, 0, 0.3].map((x, i) => k.ball(0.12, k.lit(['hot', 'glow', 'leaf2'][i], 1.4), [x, 1.6, 0.75], { parent: g, detail: 1, cast: false }));
    k.box(1.6, 1.15, 1.2, m('light'), [0, 0, 0], { parent: head }); k.box(1.3, 0.62, 0.1, m('#17131f'), [0, 0.08, 0.6], { parent: head }); const eyes = [-0.3, 0.3].map((x) => k.ball(0.17, k.lit('glow', 1.7), [x, 0.1, 0.66], { parent: head, s: [1, 1, 0.5], cast: false })); k.cyl(0.04, 0.04, 0.6, m('stone'), [0, 0.85, 0], { parent: head }); k.ball(0.17, m('hot', { glow: 0.6 }), [0, 1.2, 0], { parent: head, detail: 2 });
    for (const x of [-1, 1]) { const a = k.group([x * 1.05, 2.1, 0], g); k.cyl(0.17, 0.17, 1.3, m('stone'), [0, -0.6, 0], { parent: a }); k.ball(0.32, m('hot'), [0, -1.3, 0], { parent: a, detail: 2 }); arms.push(a); }
    return { update(u) { const b = Math.sin(TAU * u * 4); g.position.y = Math.abs(b) * 0.12 + s.live.jump * 0.8; head.rotation.y = 0.45 * Math.sin(TAU * u * 2); head.rotation.z = 0.08 * b; arms[0].rotation.z = -0.5 - 0.5 * Math.sin(TAU * u * 4); arms[1].rotation.z = 2.4 + 0.45 * Math.sin(TAU * u * 8); eyes.forEach((e) => { e.scale.y = fract(u * 3) < 0.05 ? 0.15 : 1; }); dials.forEach((d, i) => { d.scale.setScalar(fract(u * 6 + i / 3) < 0.4 ? 1.3 : 0.8); }); }, toy: ['Make the robot jump', g], beats: [[0.3, 'clank'], [0.8, 'clank4']] };
  },
  washer(s) {
    const { k, m, r } = s, g = k.group(), drum = k.group([0, 1.75, 0.95], g), C = ['hot', 'glow', 'water', 'leaf2', 'light'];
    k.box(2.9, 3.4, 2.1, m('light'), [0, 1.7, 0], { parent: g }); k.box(2.9, 0.5, 0.1, m('stone'), [0, 3.1, 1.06], { parent: g }); for (let i = 0; i < 3; i++) k.cyl(0.14, 0.14, 0.12, m(C[i]), [0.4 + i * 0.4, 3.1, 1.14], { parent: g, rot: [Math.PI / 2, 0, 0] }); k.mesh(new k.THREE.TorusGeometry(1.05, 0.17, 10, 40), m('stone'), [0, 1.75, 1.08], { parent: g }); k.cyl(1, 1, 0.08, m('#232a3a'), [0, 1.75, 1.03], { parent: g, rot: [Math.PI / 2, 0, 0], seg: 36 });
    for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r.range(0.25, 0.75); k.ball(0.24, m(C[i % 5]), [Math.cos(a) * d, Math.sin(a) * d, 0.2], { parent: drum, s: [1.3, 0.7, 0.5], detail: 2, rot: [0, 0, r() * 3] }); }
    k.swarm(26, k.dot(0.16), m('foam', { glow: 0.5 }), (o, i, u, q) => { const t = fract(u * 2 + q[0]); o.position.set((q[1] - 0.5) * 2.6 + Math.sin(TAU * (t + q[2])) * 0.2, 3.4 + t * 1.8, (q[3] - 0.5) * 1.6); o.scale.setScalar(Math.sin(Math.PI * t) * (0.5 + q[4])); });
    return { update(u) { drum.rotation.z = -TAU * u * 5 - s.live.spin * 2; const f = smooth(0.5, 0.6, u) * smooth(0.95, 0.85, u) + s.live.jump; g.position.x = f * 0.06 * Math.sin(TAU * u * 40); g.rotation.z = f * 0.035 * Math.sin(TAU * u * 30); }, toy: ['Set the washing machine to max', g], beats: [[0.1, 'bubble'], [0.6, 'rumble']] };
  },
  dino(s) {
    const { k, m } = s, g = k.group(), neck = [], skin = m('leaf2'), spike = m('hot');
    k.ball(1.25, skin, [0, 1.35, 0], { parent: g, s: [1.25, 0.95, 0.95] }); for (const [x, z] of [[-0.8, 0.6], [0.8, 0.6], [-0.8, -0.6], [0.8, -0.6]]) k.cyl(0.33, 0.38, 1, skin, [x, 0.5, z], { parent: g }); for (let i = 0; i < 6; i++) k.ball(0.55 - i * 0.08, skin, [-1.35 - i * 0.36, 1.15 - i * 0.12, 0], { parent: g, detail: 2 }); for (let i = 0; i < 5; i++) k.cone(0.2, 0.5, spike, [-1.1 + i * 0.5, 2.55 - Math.abs(i - 2) * 0.12, 0], { parent: g, seg: 4 });
    for (let i = 0; i < 7; i++) neck.push(k.ball(0.55 - i * 0.03, skin, [0, 0, 0], { parent: g, detail: 2 })); const head = k.group([0, 0, 0], g); k.ball(0.62, skin, [0.25, 0, 0], { parent: head, s: [1.25, 0.8, 0.9], detail: 3 }); for (const z of [-0.4, 0.42]) k.ball(0.12, m('#17131f'), [0.35, 0.28, z], { parent: head, detail: 1, s: [1, 1.3, 1] }); const jaw = k.ball(0.3, m('leaf'), [0.95, -0.18, 0], { parent: head, s: [1.4, 0.6, 1.2], detail: 1 });
    return { update(u) { const a = Math.sin(TAU * u * 2) * 0.35 + s.live.jump * 0.8; for (let i = 0; i < 7; i++) { const t = i / 6; neck[i].position.set(1.1 + t * 0.9 - Math.sin(a) * t * t * 0.9, 1.7 + t * 2.1, 0.25 * Math.sin(TAU * u + t) * t); } head.position.copy(neck[6].position); head.position.y += 0.25; head.rotation.z = -a * 0.4; jaw.position.y = -0.18 - 0.07 * Math.sin(TAU * u * 14); }, toy: ['Pat the dinosaur', g], beats: [[0.25, 'whale']] };
  },
  octopus(s) {
    const { k, m } = s, g = k.group(), skin = m('hot'), legs = [];
    k.ball(1.3, skin, [0, 2.3, 0], { parent: g, s: [1, 1.2, 1] }); face(s, g, 2.05, 1.2, 0.45, 0.2); k.ball(0.2, m('#17131f'), [0, 1.5, 1.12], { parent: g, detail: 2, s: [1, 0.7, 0.5] }); for (const [x, y] of [[-0.6, 3.2], [0.5, 3.35], [0, 2.95]]) k.ball(0.17, m('light'), [x, y, 0.85], { parent: g, detail: 1, s: [1, 1, 0.5] });
    for (let j = 0; j < 8; j++) { const a = (j / 8) * TAU + 0.2, row = []; for (let i = 0; i < 9; i++) row.push(k.ball(0.38 - i * 0.03, i > 6 ? m('light') : skin, [0, 0, 0], { parent: g, detail: 1 })); legs.push([a, row]); }
    return { update(u) { g.position.y = 0.1 * Math.sin(TAU * u * 2) + s.live.jump * 0.8; legs.forEach(([a, row], j) => row.forEach((b, i) => { const t = i / 8, w = Math.sin(TAU * (u * 2 + j / 8) - t * 4), d = 0.6 + t * 1.35; b.position.set(Math.cos(a + w * 0.25 * t) * d, 1.2 - 1.0 * Math.sin(t * 2.2) + t * t * (1.0 + w * 0.65), Math.sin(a + w * 0.25 * t) * d); })); }, toy: ['High-five the octopus', g], beats: [[0.3, 'bubble'], [0.65, 'plunge']] };
  },
  luckycat(s) {
    const { k, m } = s, g = k.group(), arm = k.group([0.95, 2.2, 0.2], g);
    k.ball(1.25, m('light'), [0, 1.2, 0], { parent: g, s: [1, 1, 0.9] }); k.ball(1.1, m('light'), [0, 2.95, 0], { parent: g, s: [1.1, 0.92, 0.95] }); for (const x of [-1, 1]) { k.cone(0.36, 0.6, m('light'), [x * 0.72, 3.9, 0], { parent: g, seg: 4, rot: [0, 0, -x * 0.3] }); k.cone(0.2, 0.35, m('hot'), [x * 0.71, 3.86, 0.16], { parent: g, seg: 4, rot: [0, 0, -x * 0.3] }); k.ball(0.38, m('light'), [x * 0.7, 0.25, 0.75], { parent: g, detail: 2 }); }
    face(s, g, 3.05, 0.98, 0.42, 0.13); k.ball(0.09, m('hot'), [0, 2.85, 1.08], { parent: g, detail: 1 }); k.mesh(new k.THREE.TorusGeometry(0.85, 0.13, 8, 28), m('hot'), [0, 2.15, 0], { parent: g, rot: [Math.PI / 2, 0, 0] }); k.ball(0.24, m('glow', { glow: 0.4 }), [0, 1.98, 0.9], { parent: g, detail: 2 }); k.ball(0.62, m('glow', { glow: 0.2 }), [-0.35, 1.1, 1.05], { parent: g, s: [0.75, 1.05, 0.3] });
    k.mesh(new k.THREE.CapsuleGeometry(0.3, 0.9, 6, 14), m('light'), [0, 0.6, 0], { parent: arm }); k.ball(0.38, m('light'), [0, 1.25, 0.05], { parent: arm, detail: 2 });
    return { update(u) { arm.rotation.x = 0.5 + 0.55 * Math.sin(TAU * u * (6)) ; g.rotation.z = 0.03 * Math.sin(TAU * u * 6) + s.live.jump * 0.2; }, toy: ['Tap the lucky cat for luck', g], beats: [[0.15, 'chest'], [0.65, 'bell']] };
  },
  toaster(s) {
    const { k, m } = s, g = k.group(), toast = [], bread = m(k.mixc('wood', 'glow', 0.5));
    k.box(3.1, 1.9, 2, m('water'), [0, 1.1, 0], { parent: g }); for (const x of [-1.55, 1.55]) k.cyl(1, 1, 0.18, m('light'), [x, 1.15, 0], { parent: g, rot: [0, 0, Math.PI / 2], seg: 26 }); for (const z of [-0.45, 0.45]) k.box(2.3, 0.06, 0.45, m('#17131f'), [0, 2.06, z], { parent: g });
    for (const x of [-1.1, 1.1]) for (const z of [-0.7, 0.7]) k.cyl(0.14, 0.14, 0.2, m('#17131f'), [x, 0.08, z], { parent: g, seg: 8 }); face(s, g, 1.35, 1.02, 0.5, 0.17); const lever = k.box(0.35, 0.18, 0.4, m('hot'), [1.8, 1.7, 0], { parent: g });
    for (const z of [-0.45, 0.45]) { const t = k.group([0, 1.6, z], g); k.box(1.7, 1.3, 0.3, bread, [0, 0, 0], { parent: t }); k.ball(0.55, bread, [-0.42, 0.62, 0], { parent: t, s: [1, 0.75, 0.27], detail: 2 }); k.ball(0.55, bread, [0.42, 0.62, 0], { parent: t, s: [1, 0.75, 0.27], detail: 2 }); k.box(1.35, 1, 0.33, m('light'), [0, 0.05, 0], { parent: t }); if (z > 0) k.box(0.45, 0.4, 0.4, m('glow'), [0.1, 0.15, 0], { parent: t }); toast.push(t); }
    return { update(u) { const j = s.live.jump, a = u < 0.4 ? 0 : clamp((u - 0.4) / 0.3), y = a > 0 && a < 1 ? 4 * a * (1 - a) * 2.6 : 0; toast.forEach((t, i) => { t.position.y = 1.35 + y * (i ? 1 : 0.8) + j * 1.6; t.rotation.z = a > 0 && a < 1 ? (i ? 1 : -1) * TAU * a : 0; }); lever.position.y = 0.9 + 0.8 * clamp(smooth(0.39, 0.41, u) * smooth(0.9, 0.8, u) + j); g.position.x = u > 0.3 && u < 0.4 ? 0.04 * Math.sin(TAU * u * 50) : 0; }, toy: ['Pop the toast', g], beats: [[0.4, 'boing'], [0.7, 'land']] };
  },
  rubberduck(s) {
    const { k, m } = s, g = k.group(), y = m('glow'), dark = m('#17131f');
    k.ball(1.75, y, [0, 1.35, 0], { parent: g, s: [1, 0.8, 1.15] }); k.cone(0.7, 1.2, y, [0, 2.0, -1.7], { parent: g, rot: [-0.9, 0, 0] }); const head = k.group([0, 2.7, 0.65], g); k.ball(1.12, y, [0, 0.35, 0], { parent: head }); k.ball(0.55, m('hot'), [0, 0.15, 1.1], { parent: head, s: [1, 0.38, 0.9], detail: 2 }); for (const x of [-0.45, 0.45]) { k.ball(0.17, dark, [x, 0.65, 0.93], { parent: head, detail: 2 }); } for (const x of [-1, 1]) k.ball(0.8, y, [x * 1.55, 1.5, -0.1], { parent: g, s: [0.35, 0.6, 1.15] });
    k.cyl(0.75, 0.75, 0.12, m('hot'), [0, 1.35, 0], { parent: head, seg: 24 }); k.cyl(0.48, 0.5, 0.8, m('hot'), [0, 1.75, 0], { parent: head, seg: 24 });
    k.swarm(20, k.dot(0.24), m('foam', { glow: 0.5 }), (o, i, u, q) => { const t = fract(u * 2 + q[0]), a = q[1] * TAU; o.position.set(Math.cos(a) * 2.1, 0.2 + t * 2.2, Math.sin(a) * 2.1); o.scale.setScalar(Math.sin(Math.PI * t) * (0.5 + q[2])); });
    return { update(u) { const b = Math.sin(TAU * u * 3); g.rotation.z = 0.07 * b; g.position.y = 0.08 * Math.cos(TAU * u * 6) + 0.05; g.scale.y = 1 - s.live.jump * 0.35; head.rotation.y = 0.3 * Math.sin(TAU * u * 2); }, toy: ['Squeak the duck', g], beats: [[0.3, 'drip'], [0.75, 'bubble']] };
  },
  lavalamp(s) {
    const { k, m } = s, g = k.group(), wax = m('hot', { glow: 0.9 });
    k.lathe([[1.15, 0], [1.05, 0.2], [0.72, 0.95], [0, 0.95]], m('stone'), [0, 0, 0], { parent: g, seg: 28 }); k.lathe([[0.62, 0], [0.42, 0.5], [0, 0.6]], m('stone'), [0, 4.2, 0], { parent: g, seg: 28 });
    const blobs = Array.from({ length: 8 }, (_, i) => k.ball(0.42 - (i % 3) * 0.07, wax, [0, 1, 0], { parent: g })); k.lathe([[0.72, 0.95], [1.12, 1.9], [1.0, 3], [0.62, 4.25]], m('water', { glow: 0.5, opacity: 0.42 }), [0, 0, 0], { parent: g, seg: 28 });
    const lamp = k.point('hot', 1, 8, [0, 2.5, 1.6]);
    return { update(u) { blobs.forEach((b, i) => { const t = 0.5 - 0.5 * Math.cos(TAU * (u * (1 + (i % 2)) + i / 8)); b.position.set(0.32 * Math.sin(i * 2.4 + TAU * u), 1.35 + t * 2.3, 0.32 * Math.cos(i * 2.4 + TAU * u)); const q = Math.sin(TAU * (u * 2 + i / 5)) * 0.2; b.scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5); }); lamp.intensity = 8 + 8 * s.live.jump; g.rotation.z = 0.12 * s.live.jump; }, toy: ['Tap the lava lamp', g], beats: [[0.2, 'bubble'], [0.65, 'drip']] };
  },
  gumball(s) {
    const { k, m, r } = s, g = k.group(), C = ['hot', 'glow', 'water', 'leaf2', 'light', 'leaf'];
    k.lathe([[1.2, 0], [1.15, 0.25], [0.8, 0.4], [0.95, 1.6], [1.1, 1.75], [0, 1.75]], m('hot'), [0, 0, 0], { parent: g, seg: 24 }); const knob = k.cyl(0.32, 0.32, 0.25, m('glow'), [0, 1.15, 0.95], { parent: g, rot: [Math.PI / 2, 0, 0], seg: 8 }); k.box(0.5, 0.35, 0.3, m('#17131f'), [0, 0.6, 0.85], { parent: g });
    const inside = k.group([0, 2.95, 0], g); for (let i = 0; i < 44; i++) { const y = -0.95 + r() * 1.35, a = r() * TAU, d = Math.sqrt(Math.max(0, 1.12 - y * y)) * Math.sqrt(r()); k.ball(0.25, m(C[i % 6]), [Math.cos(a) * d, y, Math.sin(a) * d], { parent: inside, detail: 1, cast: false }); } k.ball(1.4, m('foam', { opacity: 0.22, glow: 0.3 }), [0, 2.95, 0], { parent: g }); k.lathe([[0.75, 0], [0.55, 0.3], [0, 0.4]], m('hot'), [0, 4.2, 0], { parent: g, seg: 20 });
    const roll = k.ball(0.27, m('water'), [0, 0.4, 1], { detail: 2 });
    return { update(u) { knob.rotation.y = TAU * smooth(0.3, 0.45, u); inside.rotation.y = 0.5 * Math.sin(TAU * u); const t = clamp((u - 0.45) / 0.4); roll.visible = t > 0 && t < 1; roll.position.set(0.8 * t, 0.27 + Math.abs(Math.cos(t * 9)) * 0.7 * (1 - t), 1 + t * 1.5); roll.scale.setScalar(smooth(1, 0.85, t) + 0.001); g.rotation.z = 0.12 * s.live.jump * Math.sin(TAU * u * 30); }, toy: ['Shake the gumball machine', g], beats: [[0.32, 'ratchet'], [0.47, 'hop'], [0.6, 'hop4']] };
  },
  moai(s) {
    const { k, m } = s, g = k.group(), st = m('stone', { flat: true });
    k.box(1.9, 3, 1.6, st, [0, 1.9, 0], { parent: g }); k.box(2.1, 0.6, 1.9, st, [0, 3.1, 0.15], { parent: g }); k.box(2.2, 0.8, 1.7, st, [0, 0.4, 0], { parent: g }); k.box(0.5, 1.35, 0.65, st, [0, 2.3, 0.95], { parent: g, rot: [-0.15, 0, 0] }); k.box(1.15, 0.2, 0.25, st, [0, 1.35, 0.88], { parent: g }); for (const x of [-1, 1]) { k.box(0.28, 1.4, 0.6, st, [x * 1.05, 2.3, -0.1], { parent: g }); k.ball(0.2, m('#17131f'), [x * 0.52, 2.62, 0.83], { parent: g, s: [1.4, 0.8, 0.5], detail: 2 }); }
    const glasses = k.group([0, 2.65, 1.2], g); for (const x of [-0.52, 0.52]) k.box(0.85, 0.5, 0.12, m('#17131f'), [x, 0, 0], { parent: glasses }); k.box(0.4, 0.1, 0.1, m('#17131f'), [0, 0.12, 0], { parent: glasses }); k.cone(0.9, 1.1, m('hot'), [0, 4.0, 0], { parent: g }); k.ball(0.18, m('glow'), [0, 4.6, 0], { parent: g, detail: 2 }); k.mesh(new k.THREE.TorusGeometry(1.25, 0.2, 8, 20), m('leaf2'), [0, 0.95, 0.1], { parent: g, rot: [Math.PI / 2, 0, 0] });
    return { update(u) { const b = Math.sin(TAU * u * 8); g.rotation.z = 0.05 * b; g.position.y = Math.abs(b) * 0.06 + s.live.jump * 0.9; const d = clamp(smooth(0.45, 0.55, u) * smooth(0.98, 0.9, u)); glasses.position.y = 3.9 - 1.25 * d; glasses.rotation.x = (1 - d) * -0.9; glasses.position.z = 1.2 - (1 - d) * 0.35; }, toy: ['Get a reaction out of the statue', g], beats: [[0.5, 'clank'], [0.1, 'shake']] };
  },
  rubik(s) {
    const { k, m } = s, g = k.group([0, 2.2, 0]), C = ['hot', 'glow', 'water', 'leaf2', 'light', 'leaf'], black = m('#1b1822'), rows = [-1, 0, 1].map((y) => { const q = k.group([0, y * 0.98, 0], g); k.box(2.9, 0.94, 2.9, black, [0, 0, 0], { parent: q }); for (let f = 0; f < 4; f++) for (let i = -1; i < 2; i++) { const a = f * Math.PI / 2; k.box(0.8, 0.8, 0.08, m(C[(f + (i + 1) * 2 + (y + 1) * 3) % 6]), [Math.sin(a) * 1.46 + Math.cos(a) * i * 0.96, 0, Math.cos(a) * 1.46 - Math.sin(a) * i * 0.96], { parent: q, rot: [0, a, 0] }); } if (y) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) k.box(0.8, 0.08, 0.8, m(C[(i * 2 + j + 7) % 6]), [i * 0.96, y * 0.48, j * 0.96], { parent: q }); return q; });
    k.cyl(1, 1.3, 0.3, m('stone'), [0, 0.15, 0], { seg: 24 }); g.rotation.z = 0.16;
    return { update(u) { g.rotation.y = TAU * u; const q = (a, b) => smooth(a, b, u); rows[2].rotation.y = TAU * q(0.1, 0.35) + s.live.spin; rows[1].rotation.y = -TAU * q(0.4, 0.65); rows[0].rotation.y = TAU * q(0.7, 0.95) - s.live.spin; g.position.y = 2.25 + 0.1 * Math.sin(TAU * u * 2); }, toy: ['Spin the puzzle cube', g], beats: [[0.12, 'ratchet'], [0.42, 'ratchet3'], [0.72, 'ratchet5']] };
  },
  sunflower(s) {
    const { k, m } = s, stem = k.group(), head = k.group([0, 3.3, 0.2], stem), pet = [];
    k.cyl(0.16, 0.22, 3.3, m('leaf'), [0, 1.65, 0], { parent: stem, seg: 10 }); for (const x of [-1, 1]) k.ball(0.8, m('leaf2'), [x * 0.75, 1.2 + x * 0.2, 0], { parent: stem, s: [1, 0.18, 0.5], rot: [0, 0, x * 0.5], detail: 2 }); k.cyl(1.2, 0.95, 0.5, m('wood'), [0, 0.25, 0], { seg: 22 });
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, p = k.group([0, 0, 0], head); p.rotation.z = a; k.ball(0.55, m(i % 2 ? 'glow' : 'hot'), [0, 1.35, 0], { parent: p, s: [0.55, 1.1, 0.25], detail: 2 }); pet.push(p); } k.ball(1.02, m('wood'), [0, 0, 0.05], { parent: head, s: [1, 1, 0.45] }); face(s, head, 0.2, 0.46, 0.35, 0.13); k.ball(0.12, m('#17131f'), [0, -0.25, 0.5], { parent: head, detail: 2, s: [1.6, 0.8, 0.5] });
    return { update(u) { stem.rotation.z = 0.13 * Math.sin(TAU * u * 2); head.rotation.set(-0.12, 0.35 * Math.sin(TAU * u), 0.1 * Math.sin(TAU * u * 4)); pet.forEach((p, i) => { p.scale.setScalar(1 + 0.09 * Math.sin(TAU * (u * 4 + i / 7)) + s.live.jump * 0.3); }); }, toy: ['Tickle the sunflower', head], beats: [[0.25, 'bird'], [0.7, 'shake']] };
  },
  hourglass(s) {
    const { k, m } = s, g = k.group([0, 2.1, 0]), sand = m('glow', { glow: 0.3 }), glass = m('foam', { opacity: 0.3, glow: 0.3 });
    for (const y of [-1.9, 1.9]) k.cyl(1.4, 1.4, 0.3, m('wood'), [0, y, 0], { parent: g, seg: 26 }); for (let i = 0; i < 4; i++) k.cyl(0.09, 0.09, 3.6, m('wood'), [Math.cos(i * TAU / 4 + 0.78) * 1.2, 0, Math.sin(i * TAU / 4 + 0.78) * 1.2], { parent: g, seg: 7 });
    const top = k.cone(0.92, 1.4, sand, [0, 0.8, 0], { parent: g, rot: [Math.PI, 0, 0], seg: 24 }), low = k.cone(0.98, 1.4, sand, [0, -1.05, 0], { parent: g, seg: 24 }), thread = k.cyl(0.05, 0.05, 1.5, sand, [0, -0.6, 0], { parent: g, seg: 6 }); k.lathe([[0.98, -1.75], [1, -1], [0.5, -0.35], [0.12, 0], [0.5, 0.35], [1, 1], [0.98, 1.75]], glass, [0, 0, 0], { parent: g, seg: 28 });
    return { update(u) { const t = clamp(u / 0.82), f = smooth(0.84, 0.98, u); g.rotation.z = Math.PI * f + s.live.spin; const a = Math.max(0.02, 1 - t), b = Math.max(0.02, t); top.scale.set(a ** 0.4, a, a ** 0.4); top.position.y = 0.1 + 0.7 * a; low.scale.set(1, b, 1); low.position.y = -1.75 + 0.7 * b; thread.visible = t < 0.98; }, toy: ['Spin the hourglass', g], beats: [[0.85, 'whoosh'], [0.4, 'stir']] };
  },
  trophy(s) {
    const { k, m } = s, g = k.group([0, 0.9, 0]), gold = m('glow', { glow: 0.35 });
    k.box(2, 0.6, 2, m('wood'), [0, 0.3, 0]); k.box(1.6, 0.35, 1.6, m('#2a2536'), [0, 0.75, 0]); k.lathe([[0.75, 0], [0.7, 0.2], [0.2, 0.5], [0.2, 1.0], [0.9, 1.45], [1.3, 2.3], [1.38, 3], [1.25, 3], [1.0, 2.2], [0, 1.6]], gold, [0, 0, 0], { parent: g, seg: 30 });
    for (const x of [-1, 1]) k.mesh(new k.THREE.TorusGeometry(0.55, 0.12, 8, 20, Math.PI * 1.25), gold, [x * 1.35, 2.25, 0], { parent: g, rot: [0, x > 0 ? 0 : Math.PI, -0.65 - Math.PI * 0.12] }); for (let i = 0; i < 5; i++) k.box(0.2, 0.62, 0.1, m('hot'), [Math.sin(i * TAU / 5) * 0.2, 2.2 + Math.cos(i * TAU / 5) * 0.2, 1.22], { parent: g, rot: [0.2, 0, -i * TAU / 5] });
    k.swarm(44, new k.THREE.BoxGeometry(0.2, 0.04, 0.14), m('#ffffff', { glow: 0.25 }), (o, i, u, q) => { const t = fract(u * 2 + (i % 4) / 40 + q[0] * 0.08); const a = q[1] * TAU, d = t * (0.6 + q[2] * 2.3); o.position.set(Math.cos(a) * d, 3.7 + 9.5 * t * (1 - t) * (0.6 + q[3] * 0.5) - t * 3.2, Math.sin(a) * d); o.rotation.set(t * 14, t * 9, 0); o.scale.setScalar(smooth(0, 0.05, t) * smooth(1, 0.85, t)); }, { line: true, colors: ['hot', 'glow', 'water', 'leaf2', 'light'] });
    return { update(u) { g.rotation.y = 0.5 * Math.sin(TAU * u); const p = pulse(u, 0.02, 0.01, 0.12) + pulse(u, 0.52, 0.01, 0.12) + s.live.jump; g.scale.set(1 + p * 0.06, 1 - p * 0.08, 1 + p * 0.06); g.position.y = 0.9 + s.live.jump * 0.5; }, toy: ['Tap the trophy to celebrate', g], beats: [[0.02, 'pop'], [0.52, 'pop4']] };
  },
  boombox(s) {
    const { k, m } = s, g = k.group(), cones = [], bars = [];
    k.box(3.9, 2.3, 1.2, m('hot'), [0, 1.35, 0], { parent: g }); k.box(3.7, 0.5, 0.1, m('#1b1822'), [0, 2.15, 0.6], { parent: g }); for (const x of [-1.2, 1.2]) { k.cyl(0.82, 0.82, 0.1, m('#1b1822'), [x, 1.05, 0.6], { parent: g, rot: [Math.PI / 2, 0, 0], seg: 28 }); cones.push(k.cyl(0.62, 0.35, 0.2, m('light'), [x, 1.05, 0.7], { parent: g, rot: [Math.PI / 2, 0, 0], seg: 28 })); } k.box(0.65, 0.9, 0.12, m('glow'), [0, 1.0, 0.62], { parent: g });
    for (let i = 0; i < 8; i++) bars.push(k.box(0.24, 0.36, 0.08, k.lit(i % 2 ? 'glow' : 'water', 1.4), [-1.2 + i * 0.34, 2.15, 0.68], { parent: g, cast: false })); for (const x of [-1.4, 1.4]) k.box(0.18, 0.9, 0.2, m('stone'), [x, 2.85, 0], { parent: g }); k.box(3, 0.2, 0.25, m('stone'), [0, 3.3, 0], { parent: g }); k.cyl(0.03, 0.03, 1.9, m('light'), [1.75, 3.4, -0.4], { parent: g, rot: [0, 0, -0.4], seg: 5 });
    k.swarm(10, new k.THREE.TorusGeometry(1, 0.05, 5, 26), k.lit('glow', 1.3), (o, i, u) => { const t = fract(u * 8 + Math.floor(i / 2) / 5); o.position.set(i % 2 ? 1.2 : -1.2, 1.05, 0.8 + t * 1.8); o.scale.setScalar((0.5 + t * 0.9) * smooth(1, 0.7, t)); });
    return { update(u) { const b = Math.max(0, Math.sin(TAU * u * 16)); g.position.y = b * 0.12 + s.live.jump * 0.6; g.rotation.z = 0.05 * Math.sin(TAU * u * 8); cones.forEach((c) => { c.scale.setScalar(1 + b * 0.13); }); bars.forEach((q, i) => { q.scale.y = 0.2 + Math.abs(Math.sin(TAU * (u * (7 + i) + i / 8))); }); }, toy: ['Turn the boombox up', g], beats: [[0.05, 'shake'], [0.55, 'shake4']] };
  },
  snowman(s) {
    const { k, m } = s, g = k.group(), w = m('light'), head = k.group([0, 3.15, 0], g), arms = [], dark = m('#17131f');
    k.ball(1.4, w, [0, 1.15, 0], { parent: g, s: [1, 0.9, 1] }); k.ball(1, w, [0, 2.35, 0], { parent: g }); k.ball(0.75, w, [0, 0.35, 0], { parent: head }); face(s, head, 0.5, 0.68, 0.25, 0.1); k.cone(0.14, 0.7, m('hot'), [0, 0.32, 1], { parent: head, rot: [Math.PI / 2, 0, 0], seg: 8 }); for (let i = 0; i < 3; i++) k.ball(0.11, dark, [0, 1.95 + i * 0.35, 0.93 + (i === 1 ? 0.06 : 0)], { parent: g, detail: 1 });
    k.mesh(new k.THREE.TorusGeometry(0.72, 0.2, 8, 24), m('hot'), [0, 3.0, 0], { parent: g, rot: [Math.PI / 2, 0, 0] }); k.box(0.35, 1, 0.16, m('hot'), [0.55, 2.55, 0.85], { parent: g, rot: [0, 0.3, 0.15] }); const hat = k.group([0, 0.95, 0], head); k.cyl(0.85, 0.85, 0.12, dark, [0, 0, 0], { parent: hat, seg: 24 }); k.cyl(0.55, 0.55, 0.85, dark, [0, 0.45, 0], { parent: hat, seg: 24 }); k.cyl(0.57, 0.57, 0.2, m('glow'), [0, 0.18, 0], { parent: hat, seg: 24 });
    for (const x of [-1, 1]) { const a = k.group([x * 0.9, 2.5, 0], g); k.cyl(0.07, 0.09, 1.5, m('wood'), [x * 0.6, 0.35, 0], { parent: a, rot: [0, 0, -x * 1.05], seg: 6 }); arms.push(a); }
    return { update(u) { const b = Math.sin(TAU * u * 4); g.rotation.z = 0.06 * b; head.rotation.y = 0.5 * Math.sin(TAU * u * 2); arms[0].rotation.z = -0.3 * b; arms[1].rotation.z = 0.35 + 0.35 * Math.sin(TAU * u * 8); const t = clamp(pulse(u, 0.5, 0.05, 0.2) + s.live.jump); hat.position.y = 0.95 + t * 0.9; hat.rotation.z = t * 0.5; }, toy: ['Knock the snowman’s hat off', g], beats: [[0.46, 'hop'], [0.9, 'step']] };
  },
  pirateship(s) {
    const { k, m } = s, g = k.group([0, 3.8, 0]), W = m('wood');
    for (const z of [-0.95, 0.95]) for (const x of [-1, 1]) k.cyl(0.1, 0.14, 4.1, m('hot'), [x * 0.85, 1.95, z], { rot: [0, 0, x * 0.42], seg: 8 }); k.cyl(0.18, 0.18, 2.3, m('glow'), [0, 3.8, 0], { rot: [Math.PI / 2, 0, 0], seg: 14 }); for (const x of [-0.8, 0.8]) k.cyl(0.07, 0.07, 2.4, m('light'), [x * 0.6, -1.15, 0], { parent: g, rot: [0, 0, x * 0.3], seg: 6 });
    k.ball(1, W, [0, -2.5, 0], { parent: g, s: [1.95, 0.62, 0.72] }); k.box(3.1, 0.22, 1.25, m('light'), [0, -2.2, 0], { parent: g }); for (const x of [-1, 1]) k.cone(0.4, 1.1, W, [x * 1.75, -2.0, 0], { parent: g, rot: [0, 0, -x * 0.6], seg: 6 }); k.ball(0.22, m('glow'), [1.95, -1.5, 0], { parent: g, detail: 2 }); for (let i = 0; i < 4; i++) { k.ball(0.27, m(['leaf2', 'glow', 'water', 'hot'][i]), [-1.05 + i * 0.7, -1.85, 0], { parent: g, detail: 2 }); k.ball(0.05, m('#17131f'), [-1.12 + i * 0.7, -1.8, 0.25], { parent: g, detail: 1 }); k.ball(0.05, m('#17131f'), [-0.98 + i * 0.7, -1.8, 0.25], { parent: g, detail: 1 }); }
    return { update(u) { g.rotation.z = 0.85 * Math.sin(TAU * u * 2) + s.live.spin; }, toy: ['Spin the pirate ship right over', g], beats: [[0.12, 'whoosh'], [0.62, 'whoosh4']] };
  },
};
