import { TAU, arc, clamp, fract, inOut, lerp, pulse, smooth, timeline } from '../core/math.js';

export default {
  id: 'planet', name: 'Pianetini Rotolini', where: 'A planet you can walk around in one go',
  story: 'Walks one full lap of a tiny planet, through day and night, hopping what gets in the way.',
  defaults: { format: 'square', style: 'lcd', palette: 'dotmatrix', actor: 'astronaut', seconds: 12 },
  music: { root: 60, mode: 'major', lead: 'chip', steps: 48, chords: [0, 5, 3, 4] },
  beats: [[0.14, 'hop'], [0.375, 'hop2'], [0.5, 'rocket'], [0.64, 'hop3'], [0.875, 'hop4']],
  build(k) {
    const { r, noise, THREE } = k, R = 4.3; let mill, flag; k.sky({ stars: 0.2, top: 'bg', bottom: 'bg', starColor: 'leaf' });
    const globe = k.group(); const g = new THREE.IcosahedronGeometry(R, 14), p = g.attributes.position, cols = new Float32Array(p.count * 3), A = k.col('ground'), B = k.col('ground2'), S = k.col('water');
    const hgt = (n) => { const path = smooth(0.12, 0.3, Math.abs(n.z)); return 0.5 * noise.fbm(n.x * 1.7 + 3, n.y * 1.7, n.z * 1.7, 4) * path; };
    const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const h = hgt(v), sea = h < -0.045; const c = sea ? S : A.clone().lerp(B, smooth(0.08, 0.2, noise(v.x * 2.6, v.y * 2.6, v.z * 2.6))); v.multiplyScalar(R + (sea ? -0.07 : h * 1.6 + 0.02)); p.setXYZ(i, v.x, v.y, v.z); cols.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals(); k.mesh(g, k.mat(0, { vertex: true }), [0, 0, 0], { parent: globe });
    // stand things on the surface: angle around the walk, sideways offset
    const at = (a, z, fn) => { const n = new THREE.Vector3(Math.sin(a) * Math.cos(z), Math.cos(a) * Math.cos(z), Math.sin(z)); const q = k.group(n.clone().multiplyScalar(R - 0.05).toArray(), globe); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); fn(q); return q; };
    const obst = [0.14, 0.375, 0.64, 0.875].map((u) => u * TAU);
    at(obst[0], 0.02, (q) => k.rock(0.42, k.mat('stone'), [0, 0.12, 0], { parent: q })); at(obst[1], 0.02, (q) => { for (let i = 0; i < 3; i++) k.box(0.09, 0.62, 0.09, k.mat('light'), [0, 0.3, -0.4 + i * 0.4], { parent: q }); k.box(0.07, 0.1, 1.0, k.mat('light'), [0, 0.42, 0], { parent: q }); }); at(obst[2], 0.02, (q) => { k.mesh(new THREE.TorusGeometry(0.42, 0.13, 6, 16), k.mat('stone'), [0, 0.05, 0], { parent: q, rot: [Math.PI / 2, 0, 0] }); k.cyl(0.35, 0.35, 0.05, k.mat('#000000'), [0, 0.08, 0], { parent: q }); }); at(obst[3], 0.02, (q) => { k.mushroom([0, 0, 0], 0.42, 'hot', { parent: q }); });
    for (let i = 0; i < 34; i++) { const a = r() * TAU, z = r.sign() * r.range(0.3, 0.75); at(a, z, (q) => { const t = r(); t < 0.4 ? k.pine([0, 0, 0], r.range(0.5, 0.85), 'leaf', { parent: q }) : t < 0.75 ? k.tree([0, 0, 0], r.range(0.5, 0.8), r.pick(['leaf', 'leaf2']), { parent: q }) : k.rock(r.range(0.15, 0.35), k.mat('stone'), [0, 0, 0], { parent: q }); }); }
    at(0.255 * TAU, -0.34, (q) => k.house([0, 0, 0], 1.05, 'light', 'hot', { parent: q })); at(0.51 * TAU, -0.42, (q) => { k.cyl(0.36, 0.5, 1.7, k.mat('light'), [0, 0.8, 0], { parent: q, seg: 10 }); k.cone(0.5, 0.5, k.mat('hot'), [0, 1.9, 0], { parent: q }); mill = k.group([0, 1.5, 0.55], q); for (let i = 0; i < 4; i++) { const b = k.group([0, 0, 0], mill); b.rotation.z = i * Math.PI / 2; k.box(0.24, 1.15, 0.05, k.mat('light', { glow: 0.3 }), [0, 0.65, 0], { parent: b }); } }); at(0.77 * TAU, -0.38, (q) => { k.cyl(0.45, 0.6, 0.5, k.mat('stone'), [0, 0.2, 0], { parent: q }); k.mesh(new THREE.SphereGeometry(0.5, 14, 8, 0, TAU, 0, Math.PI / 2), k.mat('light', { flat: false }), [0, 0.45, 0], { parent: q }); k.cyl(0.09, 0.12, 0.8, k.mat('ground2'), [0.2, 1.0, 0.2], { parent: q, rot: [0.4, 0, -0.6] }); }); at(0.02 * TAU, -0.4, (q) => { k.box(0.06, 1.3, 0.06, k.mat('light'), [0, 0.6, 0], { parent: q }); flag = k.box(0.75, 0.42, 0.05, k.mat('hot', { glow: 0.3 }), [0.4, 1.1, 0], { parent: q }); });
    // sky furniture
    const sun = k.group(); k.ball(0.75, k.lit('glow', 1.4), [0, 0, 0], { parent: sun, noLine: false }); const rays = k.group([0, 0, 0], sun); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.box(0.13, 0.42, 0.1, k.lit('glow', 1.3), [Math.sin(a) * 1.2, Math.cos(a) * 1.2, 0], { parent: rays, rot: [0, 0, -a] }); }
    const moon = k.group(); k.ball(0.62, k.mat('light', { flat: false, glow: 0.6 }), [0, 0, 0], { parent: moon }); [[0.2, 0.15, 0.5, 0.14], [-0.2, -0.1, 0.52, 0.1], [0.05, -0.32, 0.48, 0.09]].forEach(([x, y, z, s]) => k.ball(s, k.mat('ground2'), [x, y, z], { parent: moon }));
    const clouds = [0, 1, 2, 3, 4].map((i) => ({ g: k.cloud([0, 0, 0], r.range(0.62, 0.8)), a: i / 5 * TAU + 0.3, h: R + r.range(1.9, 2.5), z: r.range(-1.6, 0.5), s: 1 }));
    const rocket = k.group(); k.lathe([[0, -0.6], [0.24, -0.5], [0.3, 0], [0.2, 0.5], [0, 0.85]], k.mat('light', { flat: false, glow: 0.3 }), [0, 0, 0], { parent: rocket }); for (let i = 0; i < 3; i++) k.box(0.06, 0.4, 0.35, k.mat('hot', { glow: 0.3 }), [Math.sin(i * TAU / 3) * 0.28, -0.5, Math.cos(i * TAU / 3) * 0.28], { parent: rocket, rot: [0, i * TAU / 3, 0] }); k.ball(0.11, k.mat('ground2'), [0, 0.22, 0.24], { parent: rocket });
    const RR = 6.9, rp = (u) => { const a = TAU * (u * 2 + 0.1) + k.live.rocket; return [Math.sin(a) * RR, Math.cos(a) * RR * 0.96, Math.cos(a + 0.6) * 2.4]; };
    k.swarm(36, k.dot(0.16), k.lit('light', 1), (o, i, u, q) => { const t = i / 36, p = rp(u - 0.012 - t * 0.075); o.position.set(p[0] + (q[0] - 0.5) * t * 0.6, p[1] + (q[1] - 0.5) * t * 0.6, p[2]); o.scale.setScalar(1.1 * (1 - t)); });
    const hops = [0.14, 0.375, 0.64, 0.875];
    return {
      frame: { center: [0, 0.35, 0], w: 15.6, h: 15.6, story: { center: [0, 0.2, 0], w: 15, h: 20 } }, view: { el: 7, fov: 18 }, actorScale: 1.5, shadow: 9, depth: 14, sway: 0, keyAt: [-9, 13, 11],
      // the planet turns underneath, so extra crew walk ahead on the curve
      story: (u, i) => { const n = k.recipe.crew ?? 1, off = i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.42 : 0, w = fract(u + k.live.turn / TAU - i / n + off / TAU); let j = 0; for (const h of hops) { const d = fract(w - h + 0.045) / 0.09; if (d < 1) j = 4 * d * (1 - d) * 1.35; } const a = off, rr = R + 0.02 + j; return { p: [Math.sin(a) * rr, Math.cos(a) * rr, 0.05], face: 0.85, pose: { walk: j ? null : w * 32, arms: j ? 1 : 0.15, roll: -a, squash: j ? -0.25 : 0 } }; },
      parts: { globe, R, sun, moon, clouds, rocket, mill: () => mill, flag: () => flag },
      update(v) {
        const u = v + k.live.turn / TAU; globe.rotation.z = TAU * u; const s = TAU * u + 0.1 + k.live.day; sun.position.set(-Math.cos(s) * 6.6, Math.sin(s) * 6.4, -3.2); rays.rotation.z = TAU * u; moon.position.set(Math.cos(s) * 6.6, -Math.sin(s) * 6.4, -3.2);
        const d = Math.sin(s); k.key.position.set(-Math.cos(s) * 13, Math.max(3, d * 13 + 5), 10); k.key.intensity = k.pal.keyI * lerp(0.6, 1.1, smooth(-0.4, 0.5, d));
        clouds.forEach((c) => { const a = c.a + TAU * u; c.g.position.set(-Math.sin(a) * c.h, Math.cos(a) * c.h, c.z); c.g.rotation.z = a; }); if (mill) mill.rotation.z = TAU * u * 3; if (flag) flag.rotation.y = Math.sin(u * TAU * 8) * 0.35;
        const q = rp(v), n = rp(v + 0.004); rocket.position.set(...q); rocket.rotation.z = Math.atan2(-(n[0] - q[0]), n[1] - q[1]);
      },
    };
  },
};
