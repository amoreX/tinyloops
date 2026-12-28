import { TAU, fract, lerp, smooth } from '../core/math.js';

// What a world stands on. The top is always y = 0 and about 5 units in radius, so any landmark
// and any story fits. `s` is the scene helper from index.js. Each may return update(u).

const ring = (s, n, r, fn) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; fn(Math.cos(a) * r, Math.sin(a) * r, a, i); } };

export const GROUNDS = {
  island({ k, m, r }) {
    const root = k.group();
    k.cyl(5.1, 5.0, 0.45, m('ground'), [0, -0.23, 0], { parent: root, seg: 44 });
    k.lathe([[0, -4.2], [0.9, -3.6], [2.2, -2.3], [4, -1.2], [4.95, 0]], m('stone', { flat: true }), [0, -0.4, 0], { parent: root, seg: 11 });
    for (let i = 0; i < 46; i++) { const a = r() * TAU, d = r.range(4.1, 4.95); k.cone(0.07, r.range(0.22, 0.42), m('leaf'), [Math.cos(a) * d, 0.14, Math.sin(a) * d], { seg: 4 }); }
    for (let i = 0; i < 4; i++) k.rock(r.range(0.25, 0.5), m('stone', { flat: true }), [r.range(-4, 4), r.range(-3.6, -2.6), r.range(1, 3)]);
  },
  cake(s) {
    const { k, m } = s;
    k.cyl(5, 5, 1.7, m('light'), [0, -0.85, 0], { seg: 48 });
    k.cyl(5.04, 5.04, 0.3, m('hot'), [0, -0.95, 0], { seg: 48 });
    k.cyl(5.12, 5.12, 0.3, m('glow'), [0, -0.12, 0], { seg: 48 });
    ring(s, 26, 5.05, (x, z, a, i) => k.ball(0.27, m('glow'), [x, -0.3 - (i % 3) * 0.16, z], { s: [1, 1.5 + (i % 3) * 0.5, 1], detail: 2 }));
    ring(s, 16, 4.6, (x, z, a, i) => { k.ball(0.32, m('light'), [x, 0.12, z], { detail: 2, s: [1, 0.8, 1] }); if (i % 2) k.ball(0.18, m('hot'), [x, 0.42, z], { detail: 2 }); });
    k.lathe([[0, -2.2], [3, -2.2], [6.1, -1.85], [6.15, -1.7], [5, -1.7], [0, -1.7]], m('water'), [0, 0, 0], { seg: 52 });
  },
  record(s) {
    const { k, m } = s, disc = k.group(), black = '#1b1822';
    k.box(12, 1.1, 11.4, m('wood'), [0.3, -0.95, 0]);
    k.cyl(5.25, 5.25, 0.2, m('light'), [0, -0.3, 0], { seg: 56 });
    k.cyl(5.05, 5.05, 0.2, m(black), [0, -0.1, 0], { parent: disc, seg: 56 });
    for (const q of [4.7, 4.2, 3.7, 3.2, 2.7]) k.mesh(new k.THREE.TorusGeometry(q, 0.025, 4, 72), m('stone', { glow: 0.3 }), [0, 0.01, 0], { parent: disc, rot: [Math.PI / 2, 0, 0], cast: false });
    k.cyl(2.1, 2.1, 0.03, m('hot'), [0, 0.01, 0], { parent: disc, seg: 40 });
    for (let i = 0; i < 3; i++) k.box(0.9, 0.02, 0.12, m('light', { glow: 0.3 }), [Math.cos(i * 2.1) * 3.5, 0.02, Math.sin(i * 2.1) * 3.5], { parent: disc, rot: [0, -i * 2.1 + 0.4, 0], cast: false });
    k.cyl(0.5, 0.6, 0.7, m('stone'), [5.5, -0.1, -4.6]);
    k.tube([[5.5, 0.4, -4.6], [5.7, 0.55, -2], [5.2, 0.45, 0.6], [4.5, 0.2, 1.6]], 0.1, m('light'));
    k.box(0.35, 0.22, 0.6, m('hot'), [4.4, 0.14, 1.75], { rot: [0, 0.7, 0] });
    k.cyl(0.3, 0.3, 0.3, m('glow'), [5.5, -0.3, 4.6]);
    return (u) => { disc.rotation.y = -TAU * u * 3; };
  },
  book(s) {
    const { k, m, r } = s;
    k.box(12.4, 0.25, 8.9, m('hot'), [0, -1.15, 0]);
    for (const side of [-1, 1]) {
      k.box(5.9, 0.9, 8.4, m('light'), [side * 3, -0.46, 0]);
      for (const y of [-0.2, -0.45, -0.7]) k.box(5.94, 0.03, 8.44, m('stone'), [side * 3, y, 0], { cast: false });
      for (let i = 0; i < 9; i++) { const z = -3.4 + i * 0.85; if (Math.abs(z) < 5) k.box(r.range(2.4, 4.4), 0.02, 0.13, m('stone'), [side * 3.2, 0.005, z], { cast: false, noLine: true }); }
    }
    k.box(0.1, 0.96, 8.42, m('stone'), [0, -0.46, 0]);
    k.box(0.5, 0.03, 3, m('hot'), [1.2, 0.01, 4.6], { rot: [0.0, 0, 0] });
    k.box(0.5, 1.6, 0.04, m('hot'), [1.2, -0.8, 6.0], { rot: [-0.25, 0, 0.05] });
  },
  drum(s) {
    const { k, m } = s;
    k.cyl(5, 5, 2.6, m('hot'), [0, -1.45, 0], { seg: 48 });
    k.cyl(4.9, 4.9, 0.1, m('light'), [0, -0.05, 0], { seg: 48 });
    for (const y of [-0.25, -2.7]) k.mesh(new k.THREE.TorusGeometry(5.05, 0.22, 8, 60), m('glow'), [0, y, 0], { rot: [Math.PI / 2, 0, 0] });
    const n = 14, at = (i, y) => { const a = (i / n) * TAU; return [Math.cos(a) * 5.12, y, Math.sin(a) * 5.12]; };
    for (let i = 0; i < n; i++) { k.tube([at(i, -0.4), at(i + 0.25, -1.45), at(i + 0.5, -2.55)], 0.06, m('light'), { seg: 6 }); k.tube([at(i + 0.5, -2.55), at(i + 0.75, -1.45), at(i + 1, -0.4)], 0.06, m('light'), { seg: 6 }); }
    for (const x of [-1, 1]) { k.cyl(0.12, 0.12, 5, m('wood'), [x * 5.6, -2.2, 3.4], { rot: [1.35, 0, x * 0.5] }); }
  },
  moon(s) {
    const { k, m, r } = s;
    k.lathe([[0, -5], [1.6, -4.75], [3.2, -3.9], [4.4, -2.6], [5, -1], [5.1, -0.3], [4.8, 0], [0, 0]], m('stone', { flat: true }), [0, 0, 0], { seg: 26 });
    for (const [a, d, q] of [[0.7, 4.0, 0.55], [2.4, 4.1, 0.7], [3.9, 3.9, 0.5], [5.3, 4.1, 0.6]]) { const p = [Math.cos(a) * d, 0.02, Math.sin(a) * d]; k.mesh(new k.THREE.TorusGeometry(q, 0.13, 6, 20), m('stone'), p, { rot: [Math.PI / 2, 0, 0] }); k.cyl(q, q, 0.02, m('ground2'), p, { seg: 20, cast: false }); }
    for (let i = 0; i < 9; i++) { const a = r() * TAU, y = r.range(-3.2, -1), d = Math.sqrt(Math.max(0.1, 26 - y * y)) * 0.93; k.ball(r.range(0.3, 0.7), m('ground2'), [Math.cos(a) * d * smooth(-5.4, -1.5, y), y, Math.sin(a) * d * smooth(-5.4, -1.5, y)], { detail: 2 }); }
  },
  pizza(s) {
    const { k, m, r } = s;
    k.cyl(6.1, 6.1, 0.2, m('wood'), [0, -0.75, 0], { seg: 50 }); k.box(4, 0.2, 1.3, m('wood'), [7, -0.75, 2.5], { rot: [0, -0.35, 0] });
    k.cyl(5, 4.9, 0.55, m('glow'), [0, -0.33, 0], { seg: 48 });
    k.mesh(new k.THREE.TorusGeometry(4.85, 0.38, 10, 60), m('wood', { glow: 0.25 }), [0, -0.12, 0], { rot: [Math.PI / 2, 0, 0] });
    ring(s, 11, 4.05, (x, z, a, i) => { if (i % 3 === 2) k.ball(0.3, m('leaf'), [x, 0, z], { s: [1.4, 0.2, 0.7], rot: [0, a, 0], detail: 2 }); else k.cyl(0.62, 0.62, 0.1, m('hot'), [x * r.range(0.9, 1), 0.0, z * r.range(0.9, 1)], { seg: 20 }); });
    for (let i = 0; i < 5; i++) { const a = i * 1.3; k.ball(0.3, m('glow'), [Math.cos(a) * 5.15, -0.75, Math.sin(a) * 5.15], { s: [0.8, 1.8, 0.8], detail: 2 }); }
  },
  rink(s) {
    const { k, m, r } = s;
    k.cyl(5.3, 5.7, 1, m('light'), [0, -0.62, 0], { seg: 40 });
    k.cyl(4.8, 4.8, 0.2, m(k.mixc('water', 'foam', 0.55)), [0, -0.09, 0], { seg: 48 });
    ring(s, 22, 5.05, (x, z) => k.ball(r.range(0.35, 0.6), m('light'), [x, -0.05, z], { s: [1.2, 0.7, 1.2], detail: 2 }));
    for (let i = 0; i < 9; i++) { const q = r.range(1.6, 4.3), a = r() * TAU; k.mesh(new k.THREE.TorusGeometry(q, 0.022, 4, 30, r.range(0.6, 1.8)), m('foam', { glow: 0.5 }), [0, 0.02, 0], { rot: [Math.PI / 2, 0, a], cast: false, noLine: true }); }
  },
  stump(s) {
    const { k, m } = s;
    k.lathe([[6.4, -3], [5.3, -2.3], [4.95, -1.2], [5.05, -0.1], [4.7, 0], [0, 0]], m('wood', { flat: true }), [0, 0, 0], { seg: 22 });
    k.cyl(4.7, 4.7, 0.06, m(k.mixc('wood', 'light', 0.62)), [0, 0, 0], { seg: 44 });
    for (const q of [4.2, 3.5, 2.8, 2.0, 1.2]) k.mesh(new k.THREE.TorusGeometry(q, 0.035, 4, 60), m('wood'), [0.12, 0.035, 0.05], { rot: [Math.PI / 2, 0, 0], cast: false });
    ring(s, 6, 5.6, (x, z, a) => k.ball(0.9, m('wood', { flat: true }), [x, -2.7, z], { s: [1.5, 0.8, 0.7], rot: [0, -a, 0], detail: 1 }));
    k.mushroom([-4.9, -1.7, 2.5], 0.7, 'hot'); k.mushroom([4.6, -1.9, 3.1], 0.55, 'glow');
  },
  sandbox(s) {
    const { k, m, r } = s;
    k.terrain(9.4, 9.4, 40, 40, (x, z) => 0.09 * Math.sin(x * 1.3) * Math.cos(z * 1.1) - 0.08, m('ground'));
    for (const q of [-1, 1]) { k.box(10.4, 1.2, 0.5, m('hot'), [0, -0.3, q * 4.95]); k.box(0.5, 1.2, 9.4, m('glow'), [q * 4.95, -0.3, 0]); }
    ring(s, 4, 7, (x, z, a) => k.cyl(0.42, 0.42, 1.5, m('light'), [Math.sign(Math.cos(a + 0.7)) * 4.95, -0.25, Math.sign(Math.sin(a + 0.7)) * 4.95], { seg: 14 }));
    k.cyl(0.5, 0.36, 0.7, m('water'), [3.9, 0.3, 3.9], { seg: 16 }); k.box(0.12, 0.05, 1.5, m('hot'), [-3.7, 0.12, 4], { rot: [0.2, 0.8, 0] });
    for (let i = 0; i < 3; i++) { const x = -3.9 + i * 0.75; k.cyl(0.24, 0.32, 0.5, m('ground2'), [x, 0.2, 3.1 + r() * 0.3], { seg: 10 }); }
  },
  bed(s) {
    const { k, m } = s, C = ['hot', 'light', 'water', 'glow'];
    k.box(10.2, 1, 10, m('light'), [0, -0.75, 0]); k.box(10.6, 0.7, 10.4, m('wood'), [0, -1.6, 0]);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) k.box(1.66, 0.3, 1.66, m(C[(i * 3 + j * 2 + ((i * j) % 2)) % 4]), [-4.25 + i * 1.7, -0.16, -2.6 + j * 1.7]);
    for (const x of [-2.5, 2.5]) k.ball(1, m('light'), [x, 0.25, -4.3], { s: [2.1, 0.55, 0.95] });
    k.box(10.6, 3.4, 0.5, m('wood'), [0, -0.1, -5.4]); for (const x of [-5, 5]) { k.ball(0.45, m('glow'), [x, 1.8, -5.4], { detail: 2 }); k.cyl(0.25, 0.2, 0.8, m('wood'), [x, -2.2, 4.8]); }
  },
  pancakes(s) {
    const { k, m, r } = s;
    for (let i = 0; i < 4; i++) { const q = r.range(-0.18, 0.18); k.lathe([[0, -0.62], [4.8, -0.62], [5.1, -0.32], [4.8, 0], [0, 0]], m(i % 2 ? 'wood' : k.mixc('wood', 'glow', 0.55)), [q, -i * 0.64, q], { seg: 40 }); }
    k.cyl(4.1, 4.1, 0.08, m('glow', { glow: 0.3 }), [0, 0, 0], { seg: 36 });
    ring(s, 9, 4.7, (x, z, a, i) => k.ball(0.38, m('glow', { glow: 0.3 }), [x, -0.3 - (i % 3) * 0.4, z], { s: [1, 1.6 + (i % 3) * 0.9, 1], detail: 2 }));
    k.lathe([[0, -3], [3.5, -3], [6.5, -2.6], [6.4, -2.45], [0, -2.6]], m('water'), [0, 0, 0], { seg: 48 });
    for (const [x, z] of [[-5.5, 2], [5.4, 2.4], [-5, 3.2]]) k.ball(0.4, m('hot'), [x, -2.2, z], { detail: 2 });
  },
  chess(s) {
    const { k, m } = s, dark = m('ground2'), pale = m('light');
    k.box(10.4, 0.9, 10.4, m('wood'), [0, -0.5, 0]);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) k.box(1.2, 0.12, 1.2, (i + j) % 2 ? dark : pale, [-4.2 + i * 1.2, -0.06, -4.2 + j * 1.2], { cast: false });
    const pawn = (x, z, c) => { k.lathe([[0.42, 0], [0.4, 0.16], [0.2, 0.32], [0.15, 0.85], [0.3, 0.95], [0, 1]], m(c), [x, 0, z], { seg: 16 }); k.ball(0.27, m(c), [x, 1.15, z], { detail: 2 }); };
    for (const x of [-4.2, -1.8, 1.8, 4.2]) pawn(x, -4.2, 'hot'); pawn(-4.2, 4.2, 'glow'); pawn(4.2, 4.2, 'glow');
  },
  cloud(s) {
    const { k, m, r } = s, w = m('light', { glow: 0.3 });
    k.cyl(4.7, 4.5, 0.6, w, [0, -0.3, 0], { seg: 40 });
    ring(s, 15, 4.5, (x, z) => k.ball(r.range(0.9, 1.35), w, [x, -0.75, z], { s: [1.1, 0.85, 1.1] }));
    ring(s, 9, 2.8, (x, z) => k.ball(r.range(1.2, 1.7), w, [x, -1.35, z], { s: [1.1, 0.8, 1.1] }));
    k.swarm(30, k.dot(0.09), m('water', { glow: 0.5 }), (o, i, u, q) => { const t = (u * 4 + q[0]) % 1, a = q[1] * TAU, d = q[2] * 3.6; o.position.set(Math.cos(a) * d, lerp(-1.8, -5, t), Math.sin(a) * d); o.scale.set(0.8, 1.8, 0.8).multiplyScalar(1 - t * 0.6); });
  },
  cheese(s) {
    const { k, m, r } = s, y = m('glow'), hole = m(k.mixc('glow', 'wood', 0.45));
    k.cyl(5, 5, 2, y, [0, -1, 0], { seg: 48 });
    ring(s, 15, 4.95, (x, z, a, i) => k.ball(r.range(0.22, 0.5), hole, [x, -0.5 - (i % 3) * 0.5, z], { s: [1, 1, 1], detail: 2, cast: false }));
    ring(s, 7, 4.2, (x, z) => k.cyl(0.4, 0.4, 0.02, hole, [x * r.range(0.9, 1.06), 0.01, z], { seg: 18, cast: false }));
    k.cyl(5.9, 5.9, 0.25, m('wood'), [0, -2.1, 0], { seg: 48 });
    k.cone(0.9, 0.5, m('glow'), [5.6, -1.75, 3.4], { seg: 3, rot: [0, 0.5, 0] });
  },
  pan(s) {
    const { k, m } = s, iron = m('#2c2a33');
    k.lathe([[0, -1], [4.8, -1], [5.5, 0.35], [5.3, 0.35], [4.7, -0.12], [0, -0.12]], iron, [0, 0, 0], { seg: 48 });
    k.ball(1, m('light'), [0, -0.12, 0], { s: [4.55, 0.13, 4.2] }); k.ball(1, m('light'), [-1.6, -0.12, 1.4], { s: [3, 0.12, 2.9] });
    k.box(5, 0.35, 1, m('wood'), [7.7, 0.35, 0], { rot: [0, 0, 0.12] }); k.cyl(0.25, 0.25, 0.4, iron, [9.6, 0.62, 0]);
    const flames = []; ring(s, 16, 4.1, (x, z) => flames.push(k.cone(0.34, 0.9, k.lit('hot', 1.3), [x, -1.5, z], { seg: 6, cast: false })));
    return (u) => flames.forEach((g, i) => { g.scale.y = 1 + 0.35 * Math.sin(TAU * (u * (9 + (i % 4)) + i / 5)); });
  },
  turtle(s) {
    const { k, m } = s, skin = m('leaf2'), all = k.group();
    k.lathe([[4.6, -1.7], [5.5, -1.3], [5.35, -0.7], [4.7, -0.1], [4.2, 0], [0, 0]], m('leaf', { flat: true }), [0, 0, 0], { parent: all, seg: 12 });
    k.cyl(4.6, 3.6, 0.7, m('glow'), [0, -1.95, 0], { parent: all, seg: 30 });
    const head = k.group([5.1, -1.2, 1.9], all); head.rotation.y = -0.35; k.ball(1.15, skin, [1, 0.35, 0], { parent: head, s: [1.15, 0.95, 0.95] }); k.cyl(0.6, 0.75, 1.4, skin, [0, 0, 0], { parent: head, rot: [0, 0, -1.3] });
    for (const z of [-0.62, 0.72]) { k.ball(0.2, m('#17131f'), [1.75, 0.65, z], { parent: head, detail: 2, s: [0.8, 1.2, 0.8] }); }
    const legs = [[3.2, 4.4, -0.7], [-3.4, 4.1, -2.4], [3.4, -4.4, 0.7], [-3.6, -4.1, 2.4]].map(([x, z, a]) => { const g = k.group([x, -1.7, z], all); g.rotation.y = a; k.ball(1, skin, [0.9, 0, 0], { parent: g, s: [1.7, 0.28, 0.75] }); return g; });
    k.cone(0.4, 1.2, skin, [-5.7, -1.6, 0], { parent: all, rot: [0, 0, 1.5] });
    return (u) => { legs.forEach((g, i) => { g.rotation.z = 0.32 * Math.sin(TAU * (u * 3 + (i % 2) * 0.5)); }); head.rotation.z = 0.1 * Math.sin(TAU * u * 2); };
  },
  burger(s) {
    const { k, m } = s;
    k.lathe([[0, -1], [5.1, -1], [5.35, -0.55], [5, -0.08], [4.4, 0], [0, 0]], m(k.mixc('wood', 'glow', 0.5)), [0, 0, 0], { seg: 44 });
    ring(s, 26, 4.75, (x, z, a, i) => k.ball(0.15, m('light'), [x * (i % 2 ? 1 : 0.94), i % 2 ? -0.02 : 0.03, z * (i % 2 ? 1 : 0.94)], { s: [0.8, 0.4, 1.4], rot: [0, -a, 0], detail: 1 }));
    ring(s, 22, 5.0, (x, z, a, i) => k.ball(0.85, m(i % 2 ? 'leaf' : 'leaf2'), [x, -1.1 + (i % 3) * 0.06, z], { s: [1, 0.22, 1], detail: 2 }));
    k.cyl(5.2, 5.2, 0.25, m('hot'), [0, -1.35, 0], { seg: 44 }); k.box(7.6, 0.16, 7.6, m('glow'), [0, -1.55, 0], { rot: [0, 0.5, 0] });
    k.cyl(5.25, 5.1, 0.8, m('wood', { flat: true }), [0, -2.05, 0], { seg: 26 }); k.lathe([[0, -3.5], [4.4, -3.5], [5.1, -3.1], [5.1, -2.5], [0, -2.5]], m(k.mixc('wood', 'glow', 0.5)), [0, 0, 0], { seg: 44 });
  },
  tophat(s) {
    const { k, m } = s, felt = m('#2a2536');
    k.lathe([[0, 0], [4.75, 0], [5, -0.15], [4.7, -2.9], [4.75, -3.3], [6.6, -3.35], [6.9, -3.05], [6.7, -3.55], [0, -3.6]], felt, [0, 0, 0], { seg: 48 });
    k.cyl(4.86, 4.8, 0.9, m('hot'), [0, -2.5, 0], { seg: 48 }); k.box(1, 1.1, 0.3, m('glow'), [1.4, -2.5, 4.65], { rot: [0, 0.3, 0] }); k.box(0.55, 0.6, 0.34, m('hot'), [1.4, -2.5, 4.68], { rot: [0, 0.3, 0] });
    k.cyl(4.6, 4.6, 0.03, m('#3a3349'), [0, 0, 0], { seg: 44 }); k.cone(0.5, 1.7, m('light'), [-5.2, -2.6, 2.6], { rot: [0.2, 0, 0.5], seg: 5 });
  },
  whale(s) {
    const { k, m } = s, all = k.group(), skin = m('water'), tail = k.group([-5.6, -1.3, 0], all);
    k.ball(1, skin, [0.3, -2.5, 0], { parent: all, s: [6.6, 2.55, 5.4] }); k.cyl(4.95, 5.2, 0.5, skin, [0, -0.26, 0], { parent: all, seg: 40 }); k.ball(1, m('light'), [0.8, -3.1, 0], { parent: all, s: [6.2, 2.2, 5.0] });
    for (const z of [-1, 1]) { k.ball(0.32, m('#17131f'), [5.4, -1.6, z * 2.5], { parent: all, s: [0.8, 1.2, 0.8], detail: 2 }); const f = k.ball(1, skin, [1.8, -2.8, z * 5.2], { parent: all, s: [1.1, 0.25, 1.9] }); f.rotation.x = z * 0.4; k.ball(1, skin, [-1.3, 0.35, z * 1.1], { parent: tail, s: [1.1, 0.25, 1.5] }).rotation.y = z * 0.5; }
    k.cone(1.4, 3, skin, [0.4, 0, 0], { parent: tail, rot: [0, 0, 1.45] });
    k.mesh(new k.THREE.RingGeometry(6, 7.6, 48), m('foam', { glow: 0.4, double: true, opacity: 0.6 }), [0.3, -3.2, 0], { rot: [-Math.PI / 2, 0, 0] });
    return (u) => { tail.rotation.z = 0.2 * Math.sin(TAU * u * 2); };
  },
  lily(s) {
    const { k, m } = s, leaf = m('leaf'), vein = m('leaf2');
    k.cyl(5.1, 4.9, 0.3, leaf, [0, -0.15, 0], { seg: 44 }); k.mesh(new k.THREE.TorusGeometry(5.05, 0.17, 8, 60), vein, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] });
    ring(s, 11, 2.5, (x, z, a) => k.box(4.7, 0.03, 0.1, vein, [x, 0.0, z], { rot: [0, -a, 0], cast: false }));
    k.cyl(7.6, 7.6, 0.1, m('water', { glow: 0.2 }), [0, -0.5, 0], { seg: 52, cast: false }); for (let i = 0; i < 3; i++) k.mesh(new k.THREE.TorusGeometry(5.8 + i * 0.6, 0.03, 4, 60), m('foam', { glow: 0.5 }), [0, -0.43, 0], { rot: [Math.PI / 2, 0, 0], cast: false });
    for (const [a, q] of [[0.75, 1.0], [2.5, 0.75], [4.0, 0.8]]) { const x = Math.cos(a) * 6.5, z = Math.sin(a) * 6.5; k.cyl(q, q, 0.1, leaf, [x, -0.38, z], { seg: 22 }); if (q > 0.76) for (let j = 0; j < 9; j++) k.ball(0.26, m(j % 2 ? 'hot' : 'light'), [x + Math.cos(j * 0.7) * 0.25, 0.0 + (j % 3) * 0.1, z + Math.sin(j * 0.7) * 0.25], { s: [0.6, 1.5, 0.6], rot: [Math.sin(j * 0.7) * 0.7, 0, -Math.cos(j * 0.7) * 0.7], detail: 1 }); }
  },
  keyboard(s) {
    const { k, m, r } = s, keys = [], C = ['light', 'light', 'light', 'stone', 'light', 'hot', 'light', 'glow', 'light', 'water'];
    k.box(11.6, 1, 10.6, m('stone'), [0, -1.05, 0]); k.box(11.8, 0.3, 10.8, m('#2a2838'), [0, -1.6, 0]);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) { const wide = j === 5 && i > 1 && i < 5; if (wide && i !== 3) continue; keys.push(k.box(wide ? 4.5 : 1.42, 0.5, 1.5, m(C[(i * 3 + j * 7) % 10]), [-4.65 + i * 1.55, -0.26, -4.1 + j * 1.64])); }
    const down = Array.from({ length: 14 }, () => [Math.floor(r() * keys.length), r()]);
    return (u) => { keys.forEach((q) => { q.position.y = -0.26; }); for (const [i, at] of down) { const d = Math.abs(fract(u - at + 0.5) - 0.5); if (d < 0.02) keys[i].position.y = -0.26 - 0.22 * (1 - d / 0.02); } };
  },
  cassette(s) {
    const { k, m } = s, C = m('hot'), reels = [];
    k.box(13, 1, 8.8, m('#2b2836'), [0, -0.55, 0]); k.box(11.8, 0.06, 7.2, C, [0, -0.04, -0.3]); k.box(11.8, 0.07, 1.1, m('glow'), [0, -0.035, -3]); k.box(11.8, 0.08, 0.4, m('light'), [0, -0.03, 2.3]);
    k.box(6.8, 0.09, 2.5, m('#1c1926'), [0, -0.02, 0]);
    for (const x of [-4.4, 4.4]) { const g = k.group([x, 0.03, 0]); k.cyl(1.05, 1.05, 0.09, m('light'), [0, 0, 0], { parent: g, seg: 28 }); k.cyl(0.62, 0.62, 0.1, m('#1c1926'), [0, 0.01, 0], { parent: g, seg: 24 }); for (let i = 0; i < 6; i++) k.box(0.25, 0.12, 0.14, m('light'), [Math.cos(i * TAU / 6) * 0.58, 0.02, Math.sin(i * TAU / 6) * 0.58], { parent: g, rot: [0, -i * TAU / 6, 0] }); reels.push(g); }
    for (const x of [-6, 6]) for (const z of [-4, 4]) k.cyl(0.2, 0.2, 0.1, m('stone'), [x, -0.03, z], { seg: 8 });
    k.box(8.2, 0.5, 0.7, m('stone'), [0, -0.5, 4.5]);
    return (u) => { reels.forEach((g) => { g.rotation.y = -TAU * u * 3; }); };
  },
  tv(s) {
    const { k, m } = s, bars = [], C = ['hot', 'glow', 'leaf2', 'water', 'light', 'leaf'];
    k.box(10.8, 0.5, 9.6, m('wood'), [0, -0.27, 0]); k.box(10.6, 4.6, 9.2, m('wood'), [0, -2.8, 0]); k.box(8, 3.7, 0.3, m('#17131f'), [-1, -2.75, 4.6]);
    for (let i = 0; i < 6; i++) bars.push(k.box(1.18, 3.2, 0.2, k.lit(C[i], 1.05), [-4 + i * 1.2, -2.75, 4.75], { cast: false }));
    for (const y of [-1.7, -2.8]) k.cyl(0.42, 0.42, 0.3, m('glow'), [4.2, y, 4.7], { rot: [Math.PI / 2, 0, 0], seg: 18 }); for (let i = 0; i < 4; i++) k.box(1, 0.08, 0.1, m('#17131f'), [4.2, -3.7 - i * 0.2, 4.65]);
    for (const x of [-4, 4]) for (const z of [-3, 3]) k.cyl(0.25, 0.15, 0.9, m('stone'), [x, -5.4, z], { seg: 8 });
    return (u) => { bars.forEach((b, i) => { b.scale.y = 0.35 + 0.65 * Math.abs(Math.sin(TAU * (u * (3 + (i % 3)) + i / 6))); }); };
  },
  jelly(s) {
    const { k, m } = s, g = k.group(), red = m('hot', { glow: 0.25 });
    k.lathe([[5.9, -3.2], [5.75, -2], [5.3, -0.7], [4.9, -0.1], [4.6, 0], [0, 0]], red, [0, 0, 0], { parent: g, seg: 18 });
    ring(s, 9, 5.35, (x, z, a) => k.ball(0.85, red, [x, -1.9, z], { parent: g, s: [0.7, 1.75, 0.7], detail: 2, rot: [0, a, 0] }));
    ring(s, 13, 4.65, (x, z, a, i) => { if (i % 2) k.ball(0.35, m('light'), [x, 0.05, z], { s: [1, 0.8, 1], detail: 2 }); });
    k.lathe([[0, -3.5], [5, -3.5], [7.2, -3.15], [7.1, -3.0], [0, -3.2]], m('light'), [0, 0, 0], { seg: 48 });
    return (u) => { const w = Math.sin(TAU * u * 6); g.scale.set(1 + 0.018 * w, 1, 1 - 0.018 * w); };
  },
};
