import { TAU, arc, clamp, easeIn, fract, inOut, lerp, mix3, pulse, smooth, timeline } from '../core/math.js';

export default {
  id: 'falls', name: 'Fungolini Splashini', where: 'A cave waterfall at night',
  story: 'Rides three waterfalls, gets puffed full of pollen by a seed pod, floats up and pops.',
  defaults: { format: 'story', style: 'pixel', palette: 'grotto', actor: 'ghost', seconds: 16 },
  music: { root: 57, mode: 'minor', lead: 'glass', steps: 32, chords: [0, 5, 3, 4] },
  beats: [[0.07, 'drip'], [0.15, 'drip2'], [0.25, 'splash'], [0.415, 'puff'], [0.86, 'pop'], [0.945, 'plunge']],
  build(k) {
    const { r, noise, THREE } = k;
    k.sky({ stars: 0.07, starsAbove: 0.52, top: 'bg', bottom: 'bg' }); k.shared.uFade.value.set(-0.6, -1.5, 7.8, 11.6);
    const path = k.curve([[-9.4, 9.6, -4.8], [-8.2, 9.5, -4.0], [-7.2, 9.3, -3.3], [-6.5, 7.9, -2.8], [-6.2, 6.6, -2.5], [-5.4, 6.35, -1.9], [-4.6, 6.2, -1.4], [-4.0, 4.7, -0.9], [-3.8, 3.4, -0.7], [-2.8, 3.1, 0], [-1.7, 2.9, 0.7], [-1.0, 1.4, 1.3], [-0.8, 0.05, 1.6]], false, 0.4);
    const pts = path.getSpacedPoints(70);
    const near = (x, z) => { let b = 1e9, y = 0; for (const p of pts) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; y = p.y; } } return [Math.sqrt(b), y]; };
    const hill = (x, z) => {
      const g = (cx, cz, sx, sz, h) => h * Math.exp(-(((x - cx) / sx) ** 2 + ((z - cz) / sz) ** 2));
      let h = g(-2.4, -5.5, 6, 3.8, 11.5) + g(-10, -2, 3.6, 4.4, 6.5) + g(5.5, -4.8, 4.6, 2.6, 5.6) - 0.9 - g(3.2, 3.2, 6.5, 4, 2.2);
      h += 2.6 * noise.fbm(x * 0.35, z * 0.35, 3, 4) * clamp(h * 0.4 + 0.5); h += 0.5 * Math.abs(noise(x * 1.3, z * 1.3, 9)); h = lerp(h, Math.floor(h / 1.15) * 1.15 + 1.15 * smooth(0.55, 1, fract(h / 1.15)), 0.7 * smooth(0.6, 2, h));
      const [d, y] = near(x, z); return lerp(y - 0.4, h, smooth(0.9, 2.3, d));
    };
    const cA = k.col('ground2'), cB = k.col('stone');
    k.terrain(34, 24, 150, 105, (x, z) => { const h = hill(x, z); return [h, cA.clone().lerp(cB, clamp(0.35 + noise(x * 0.5, z * 0.5, h * 0.3) * 1.5 + h * 0.02))]; }, k.mat(0, { vertex: true }), [0, 0, 0]);
    for (let i = 0; i < 46; i++) { const x = r.range(-12, 12), z = r.range(-5, 5), h = hill(x, z), [d] = near(x, z); if (d < 1.8 || h < 0) continue; k.rock(r.range(0.4, 1.25), k.mat(k.mixc('ground', 'stone', r())), [x, h, z], { squash: [1.2, 0.8, 1] }); }
    k.ribbon(path, (u) => 1.5 + u * 0.9, [0.62, 0, -0.78], k.flow('water', k.mixc('water', 'foam', 0.45), 'foam', { tiles: 5 }), { bow: 0.25 });
    k.water(36, 26, 0, [0, 0], { ripples: [[-0.6, 1.9, 0.25], [-0.6, 1.9, 0.5], [-0.6, 1.9, 0.75], [-0.6, 1.9, 0], [2, 2.8, 0.31], [4.6, 3, 0.42]], radius: 3.4, glint: 0.6 });
    k.swarm(70, k.bit(0.13), k.lit('foam', 1.4), (o, i, u, q) => { const t = fract(u * 9 + q[0]); o.position.set(-0.7 + (q[1] - 0.5) * 2.6 * (0.4 + t), 0.1 + 2.6 * t * (1 - t) * q[2] * 1.4, 1.8 + (q[3] - 0.4) * 2 * t); o.scale.setScalar(1 - t * 0.8); });

    // glowcaps
    const onHill = (x, z) => [x, hill(x, z) - 0.1, z];
    const big = k.mushroom([-1.8, hill(-1.8, -4.6) - 0.3, -4.6], 2.5, 'leaf', { tilt: -0.14, lean: 0.62, hdr: 0.98 }); k.scene.updateMatrixWorld(true); const seat = big.localToWorld(k.V([0.62, 1.42, 0.12]));
    k.mushroom(onHill(0.7, -4), 0.95, 'leaf', { tilt: -0.2, lean: 0.5 }); k.mushroom(onHill(-4.3, -4.1), 0.8, 'leaf', { tilt: 0.3, lean: 0.5 });
    k.mushroom(onHill(-9.7, -2.2), 1.05, 'leaf', { glow: 0.6, lean: 0.45 }); k.mushroom(onHill(-8.3, -1.4), 0.8, 'leaf', { glow: 0.6, lean: 0.45 });
    [[2.6, -3.2, 0.7, 'leaf2'], [3.8, -2.7, 0.62, 'hot'], [5.2, -2.6, 0.95, 'leaf'], [6.6, -1.5, 0.95, 'hot'], [8.4, -0.4, 1.35, 'leaf2'], [-9.6, 0.4, 0.62, 'leaf2'], [-6.3, 2.2, 0.95, 'leaf2'], [9.5, 2, 0.75, 'leaf'], [8.5, 2.6, 0.55, 'hot'], [-2.6, -1.4, 0.6, 'leaf2'], [2.1, -1.2, 0.5, 'leaf2']].forEach(([x, z, s, c]) => k.mushroom([x, Math.max(-0.2, hill(x, z) - 0.1), z], s, c, { tilt: r.range(-0.2, 0.2), lean: 0.42, glow: 0.5 }));
    k.point('leaf', 3, 9, [-1.4, 12.2, -2]); k.point('leaf2', 6, 9, [8, 3.2, 1.6]); k.point('hot', 3, 6, [6, 4, 0.5]); k.point('foam', 6, 9, [-0.4, 1.4, 3]); k.point('foam', 4, 7, [-5, 7.4, 0]); k.point('leaf', 5, 7, [-9, 8, 0]);

    // the pod plant
    const white = k.mat(k.mixc('light', 'leaf', 0.42), { glow: 0.55, flat: false }); k.tube([[6.5, -0.4, 2], [6.3, 2.2, 2], [5.7, 4.4, 2], [4.9, 4.9, 2.1], [4.3, 4.3, 2.2]], 0.14, white); k.tube([[6.25, 2.6, 2], [5.5, 3.3, 2.1], [4.9, 2.9, 2.3]], 0.1, white);
    k.ball(0.42, white, [4.2, 3.9, 2.2], { s: [0.8, 1.2, 0.8] }); const pod = k.ball(0.62, k.lit(k.mixc('light', 'leaf', 0.3), 1.0), [4.7, 2.2, 2.4], { s: [0.8, 1.15, 0.8] }); const podL = k.point('light', 0, 9, [4.6, 2, 3.2]);
    k.swarm(80, k.bit(0.17), k.lit('light', 1.7), (o, i, u, q) => { const t = fract(u - 0.405 - q[0] * 0.05) / 0.26; if (t > 1) return false; const a = q[1] * TAU; o.position.set(4.6 + Math.cos(a) * q[2] * 2 * Math.sqrt(t), 1.7 - 0.6 * q[3] + t * 3.4 * q[4], 2.5 + Math.sin(a) * q[2] * 1.4 * t); o.scale.setScalar(1 - t); });
    k.swarm(46, k.bit(0.1), k.lit('light', 1.8), (o, i, u, q) => { const t = fract(u * (1 + Math.floor(q[5] * 2)) + q[0]); o.position.set(lerp(-9, 11, q[1]) + Math.sin(TAU * (u + q[2])) * 0.7, 0.4 + q[3] * 6 + t * 2, 1 + q[4] * 3); o.scale.setScalar(Math.sin(t * Math.PI) * (0.6 + q[2] * 0.8)); });
    const pal = k.extra();

    const air = k.curve([[4.9, 0.9, 2.9], [7.4, 3.2, 2.6], [7, 7.8, 1.5], [5.0, 13.0, 0.5], [0.2, 17.6, -0.6], [-5.6, 17.0, -2.6], [-8.3, 14.2, -4]]), start = pts[4].toArray();
    return {
      parts: { pod, hill, seat },
      frame: { center: [-0.4, 6.4, 0], w: 25.5, h: 21, story: { center: [-0.6, 7.3, 0], w: 22.4, h: 24 }, wide: { center: [0, 7, 0], w: 28, h: 19.5 } }, view: { el: 14, fov: 20 }, actorScale: 1.15, sway: 0, shadow: 17,
      story: (u) => timeline(u, [
        [0, 0.27, (t) => { const s = 0.06 + 0.94 * (t * 0.72 + 0.28 * t * t) + 0.018 * Math.sin(t * TAU * 3); const p = path.getPoint(clamp(s)); return { p: [p.x, p.y + 0.12, p.z + 0.35], face: 0.5, pose: { sit: 1, arms: 0.6 + 0.4 * Math.sin(t * 20), roll: Math.sin(t * TAU * 3) * 0.16 } }; }],
        [0.27, 0.41, (t) => ({ p: [lerp(-0.8, 4.9, inOut(t)), -0.12 + Math.sin(t * TAU * 2.5) * 0.09 - 0.55 * pulse(t, 0.02, 0.02, 0.25), lerp(1.95, 2.9, t)], face: 0.55 * Math.sin(t * Math.PI), pose: { roll: Math.sin(t * TAU * 2) * 0.14, arms: 0.25 } })],
        [0.41, 0.47, (t) => ({ p: [4.9, lerp(-0.1, 0.9, inOut(t)), 2.9], face: 0, pose: { inflate: clamp(t * 1.15 + Math.sin(t * 24) * 0.09 * (1 - t)), arms: t } })],
        [0.47, 0.86, (t) => { const p = air.getPoint(t); return { p: [p.x, p.y + Math.sin(t * TAU * 2.5) * 0.2, p.z], face: 0, pose: { inflate: 1, roll: -TAU * smooth(0.12, 0.8, t) + Math.sin(t * 9) * 0.2 } }; }],
        [0.86, 0.945, (t) => ({ p: mix3([-8.3, 14.2, -4], [start[0], start[1] + 0.1, start[2] + 0.35], easeIn(t)), face: 0.2, pose: { arms: 1, squash: -0.5 * smooth(0, 0.3, t), roll: Math.sin(t * 16) * 0.18 } })],
        [0.945, 1.001, (t) => ({ p: [lerp(start[0], start[0], t), start[1] + 0.12 - 0.5 * pulse(t, 0.05, 0.05, 0.6), start[2] + 0.35], face: 0.5, pose: { sit: smooth(0.3, 0.9, t), squash: 0.6 * pulse(t, 0.06, 0.05, 0.4), arms: 0.6 * t } })],
      ]),
      update(u) {
        const b = k.beat(u, 0.415, 0.03, 0.2); pod.scale.set(0.8 + b * 0.35, 1.15 - b * 0.25, 0.8 + b * 0.35); podL.intensity = 8 * (1.6 + b * 14);
        pal.group.position.copy(seat); pal.group.rotation.y = 0.15; pal.group.scale.setScalar(1.1); pal.pose({ sit: 1, wave: pulse(u, 0.72, 0.06, 0.2) > 0.05 ? u * 20 : null, blink: fract(u * 7) < 0.05 });
      },
    };
  },
};
