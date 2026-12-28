import { TAU, arc, clamp, easeIn, fract, inOut, lerp, mix3, pulse, smooth, timeline } from '../core/math.js';

export default {
  id: 'clockwork', name: 'Roboto Ruotaroto', where: 'Inside a machine with no purpose',
  story: 'Conveyor, bucket lift, big gear, slide, spring. Then the same again, forever.',
  defaults: { format: 'wide', style: 'blueprint', palette: 'steel', actor: 'robot', seconds: 12, crew: 2 },
  music: { root: 55, mode: 'mixolydian', lead: 'music', steps: 48, chords: [0, 6, 3, 0] },
  beats: [[0.0, 'boing'], [0.23, 'clank'], [0.44, 'ratchet'], [0.62, 'clank2'], [0.86, 'slide'], [0.92, 'ding']],
  build(k) {
    const { r, THREE } = k, wheels = []; k.sky({ top: "bg", bottom: "bg" });
    const gear = (R, n, d, holes) => { const s = new THREE.Shape(), t = 0.2; for (let i = 0; i < n; i++) { const a = i / n * TAU, w = TAU / n; [[0.0, R - t], [0.22, R - t], [0.32, R + t], [0.68, R + t], [0.78, R - t]].forEach(([f, q], j) => { const x = Math.cos(a + f * w) * q, y = Math.sin(a + f * w) * q; i + j ? s.lineTo(x, y) : s.moveTo(x, y); }); } for (let i = 0; i < holes; i++) { const h = new THREE.Path(), a0 = i / holes * TAU + 0.13, a1 = (i + 1) / holes * TAU - 0.13; h.absarc(0, 0, R * 0.74, a0, a1, false); h.absarc(0, 0, R * 0.34, a1, a0, true); s.holes.push(h); } const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -d / 2); return g; };
    // meshing gears: pitch radius proportional to teeth, 48 teeth pass per loop
    const M = 0.16, G = []; const add = (x, y, z, n, holes, dir, mat, off = 0) => { const g = k.group([x, y, z]); k.mesh(gear(n * M, n, 0.42, holes), mat, [0, 0, 0], { parent: g }); k.cyl(0.22, 0.22, 0.8, k.mat('hot', { flat: false }), [0, 0, 0], { parent: g, rot: [Math.PI / 2, 0, 0] }); G.push([g, dir * TAU * 48 / n, off]); return g; };
    const dim = (c) => k.mat(k.shade(c, 0.5)), a1 = dim('stone'), a2 = dim('ground'), a3 = dim('leaf');
    const bx = 1.2, by = 5.0; add(bx, by, -0.6, 24, 6, -1, a1); add(bx - 5.65, by + 1.15, -0.6, 12, 4, 1, a3, 0.12); add(bx + 3.6, by - 4.35 + 0.02, -0.75, 12, 4, 1, a2); add(bx - 7.4, by + 3.55, -0.8, 6, 0, -1, a1, 0.2); add(bx - 3.05, by - 3.4, -1.0, 8, 0, 1, a2, 0.1);
    // back plate and pipes
    k.box(19.5, 11.6, 0.15, dim('ground2'), [0.1, 5.4, -1.7]); for (const [x, y] of [[-9.3, 0.3], [9.5, 0.3], [-9.3, 10.6], [9.5, 10.6]]) k.cyl(0.16, 0.16, 0.2, k.mat('light'), [x, y, -1.55], { rot: [Math.PI / 2, 0, 0], seg: 6 });
    k.tube([[-8.7, 10, -1.3], [-8.7, 6.5, -1.3], [-8.2, 6, -1.3], [-7, 6, -1.3]], 0.14, a2); k.tube([[8.9, 10.4, -1.3], [8.9, 3, -1.3]], 0.14, a2); k.tube([[-3.5, 10.6, -1.3], [-3.5, 9.4, -1.3], [-2.8, 9.0, -1.3], [-0.5, 9.0, -1.3]], 0.12, a2);
    // conveyor
    const cx0 = -6.6, cx1 = 6.2, cy = 0.9; for (const x of [cx0, cx1]) wheels.push(k.cyl(0.42, 0.42, 1.1, a1, [x, cy - 0.46, 0.4], { rot: [Math.PI / 2, 0, 0], seg: 10 })); k.box(cx1 - cx0, 0.08, 1.1, a2, [(cx0 + cx1) / 2, cy - 0.06, 0.4]); k.box(cx1 - cx0, 0.08, 1.1, a2, [(cx0 + cx1) / 2, cy - 0.86, 0.4]); k.swarm(26, new THREE.BoxGeometry(0.1, 0.1, 1.14), k.mat('light'), (o, i, u) => { const L = cx1 - cx0; const t = fract(i / 26 + u * 3); o.position.set(t < 0.5 ? lerp(cx0, cx1, t * 2) : lerp(cx1, cx0, t * 2 - 1), t < 0.5 ? cy + 0.01 : cy - 0.92, 0.4); }, { line: true }); for (let i = 0; i < 5; i++) k.box(0.16, 0.9, 0.5, a1, [-5.6 + i * 2.7, -0.4, 0.2]); k.box(20, 0.2, 3, a2, [0, -0.9, 0]);
    // bucket lift on the right
    const lx = 7.55, y0 = 0.35, y1 = 9.35; for (const y of [y0 + 0.3, y1 + 0.3]) wheels.push(k.cyl(0.36, 0.36, 0.3, a1, [lx + 0.85, y, -0.2], { rot: [Math.PI / 2, 0, 0], seg: 8 })); for (const s of [-0.34, 0.34]) k.box(0.06, y1 - y0, 0.06, a1, [lx + 0.85 + s, (y0 + y1) / 2 + 0.3, -0.2]); const buckets = []; for (let i = 0; i < 4; i++) { const g = k.group(), m = k.mat('leaf'); k.box(1.2, 0.1, 1.0, m, [0, 0, 0], { parent: g }); k.box(0.08, 0.42, 1.0, m, [0.58, 0.2, 0], { parent: g }); k.box(0.08, 0.2, 1.0, m, [-0.58, 0.1, 0], { parent: g }); buckets.push(g); }
    // chute left + spring
    const ch = k.curve([[-3.9, 9.15, 0.5], [-5.2, 8.5, 0.5], [-7.7, 7.0, 0.5], [-8.2, 6.0, 0.5], [-7.4, 5.1, 0.5], [-4.9, 4.4, 0.5], [-4.4, 3.7, 0.5], [-5.4, 3.0, 0.5], [-7.6, 2.5, 0.5]], false, 0.5); k.ribbon(ch, 0.95, [0, 0, 1], k.mat('light', { double: true }), { bow: -0.14, seg: 90 }); for (const p of [0.15, 0.4, 0.72, 0.95]) { const q = ch.getPoint(p); k.cyl(0.05, 0.05, 1.6, a1, [q.x, q.y - 0.1, -0.7], { rot: [Math.PI / 2, 0, 0], seg: 6 }); }
    const spr = k.group([-8.35, -0.75, 0.5]); const cp = []; for (let i = 0; i <= 70; i++) { const t = i / 70; cp.push([Math.cos(t * TAU * 5) * 0.42, t * 1.3, Math.sin(t * TAU * 5) * 0.42]); } k.mesh(new THREE.TubeGeometry(k.curve(cp), 140, 0.055, 5), k.mat('hot', { flat: false }), [0, 0, 0], { parent: spr }); const pad = k.cyl(0.62, 0.62, 0.14, k.mat('hot'), [-8.35, 0.6, 0.5], { seg: 20 });
    // top shelf to the chute, pistons, dials, a lamp that blinks
    k.box(1.7, 0.1, 1, a2, [6.0, 9.35, 0.4]); k.box(1.4, 0.1, 1, a2, [-3.3, 9.18, 0.5]); const pist = [0, 1, 2].map((i) => { k.box(0.6, 0.9, 0.6, a1, [3.9 + i * 0.95, 7.6, -1.1]); const p = k.cyl(0.16, 0.16, 1.1, k.mat('light'), [3.9 + i * 0.95, 8.3, -1.1]); k.cyl(0.26, 0.26, 0.16, k.mat('hot'), [0, 0.55, 0], { parent: p }); return p; });
    const dials = [[-6.2, 1.9 + 7.6, 0.75], [5.6, 5.1, 0.7]].map(([x, y, s]) => { k.cyl(s, s, 0.2, k.mat('light', { flat: false }), [x, y, -1.4], { rot: [Math.PI / 2, 0, 0], seg: 28 }); for (let i = 0; i < 12; i++) k.box(0.05, 0.13, 0.05, k.mat('ground2'), [x + Math.sin(i * TAU / 12) * s * 0.82, y + Math.cos(i * TAU / 12) * s * 0.82, -1.28], { rot: [0, 0, -i * TAU / 12] }); const h = k.group([x, y, -1.25]); k.box(0.07, s * 0.75, 0.05, k.mat('hot'), [0, s * 0.32, 0], { parent: h }); return h; }); const lamp = k.lit('hot', 1); const bulb = k.ball(0.24, lamp, [8.0, 10.35, -0.4]);
    // ---- the route ----
    const gr = 24 * M + 0.22, w0 = 0.42; // rides the big gear over the top, right to left (gear turns counter-clockwise)
    const dirBig = 1; G[0][1] = TAU * 2 * dirBig; G.slice(1).forEach((g, i) => { g[1] = -dirBig * [2, 1, 1, 1, 1][0] * 0 + g[1] * -1; });
    const onGear = (t) => { const a = lerp(0.62, 2.13, t); return [bx + Math.cos(a) * gr, by + Math.sin(a) * gr, 0.35]; };
    const story = (u) => timeline(u, [
      [0, 0.06, (t) => ({ p: arc([-8.35, 0.7, 0.5], [cx0 + 0.6, cy, 0.4], 2.6, t), face: 0.7, pose: { arms: 1, squash: -0.35 * (1 - t), roll: -TAU * inOut(t) } })],
      [0.06, 0.24, (t) => ({ p: [lerp(cx0 + 0.6, 6.0, t), cy, 0.4], face: 0.75, pose: { arms: 0.12, bob: Math.abs(Math.sin(t * TAU * 6)) * 0.04, squash: 0.4 * pulse(t, 0.02, 0.02, 0.15) } })],
      [0.24, 0.27, (t) => ({ p: arc([6.0, cy, 0.4], [lx, y0 + 0.55, 0.35], 0.6, t), face: 0.75, pose: { arms: 1 } })],
      [0.27, 0.45, (t) => ({ p: [lx, lerp(y0 + 0.55, y1 + 0.1, t), 0.35], face: -0.3, pose: { arms: 0.1, wave: t > 0.35 && t < 0.75 ? t * 10 : null } })],
      [0.45, 0.5, (t) => ({ p: arc([lx, y1 + 0.1, 0.35], [5.7, 9.42, 0.4], 0.7, t), face: -0.8, pose: { arms: 0.8 } })],
      [0.5, 0.56, (t) => ({ p: arc([5.7, 9.42, 0.4], onGear(0), 0.9, t), face: -0.6, pose: { arms: 1, squash: -0.2 } })],
      [0.56, 0.68, (t) => { const p = onGear(t); return { p, face: -0.5, pose: { walk: t * 3, arms: 0.55, roll: Math.sin(t * 14) * 0.1 } }; }],
      [0.68, 0.74, (t) => ({ p: arc(onGear(1), [-3.5, 9.25, 0.5], 1.5, t), face: -0.8, pose: { arms: 1, squash: -0.2 } })],
      [0.74, 0.95, (t) => { const p = ch.getPoint(clamp(0.02 + 0.98 * (0.6 * t + 0.4 * t * t))); return { p: [p.x, p.y + 0.12, p.z], pose: { sit: 1, arms: 0.9, pitch: -0.2 } }; }],
      [0.95, 1.001, (t) => ({ p: arc([-7.6, 2.62, 0.5], [-8.35, t > 0.75 ? lerp(0.7, 0.28, (t - 0.75) / 0.25) : 0.7, 0.5], 0.5, Math.min(1, t / 0.75)), face: 0, pose: { arms: 1 - t, squash: 0.7 * smooth(0.75, 1, t) } })] ]);
    return {
      parts: { bulb, G, spr, pad, pist, dials, lamp, cx0, cx1, cy },
      frame: { center: [0, 5.0, 0], w: 21.4, h: 12.6, square: { center: [0, 4.9, 0], w: 20.4, h: 20 }, story: { center: [0, 4.9, 0], w: 19.6, h: 30 } }, view: { el: 8, az: -10, fov: 18 }, actorScale: 1.35, turn: 0.55, shadow: 13, sway: 7, keyAt: [-7, 12, 16], story,
      update(u) {
        G.forEach(([g, w, off]) => (g.rotation.z = w * u + off)); wheels.forEach((w, i) => (w.rotation.y = -TAU * u * (i < 2 ? 6 : 3))); buckets.forEach((b, i) => { const q = fract((u - 0.27) / 0.36 * 0.5 + 0.0 + i / 4); const c = fract(u * (1 / 0.72) * 0 + 0); const t = fract(i / 4 + (u - 0.27) * 2 * 1); const up = 0.36, tt = t; if (tt < up) b.position.set(lx, lerp(y0 + 0.45, y1, tt / up), 0.35), (b.visible = true); else if (tt < 0.44) b.position.set(lx + 0.0 + (tt - up) / 0.08 * 1.7, y1 + Math.sin((tt - up) / 0.08 * Math.PI) * 0.4, 0.0); else if (tt < 0.92) b.position.set(lx + 1.7, lerp(y1, y0 + 0.45, (tt - 0.44) / 0.48), -0.2); else b.position.set(lerp(lx + 1.7, lx, (tt - 0.92) / 0.08), y0 + 0.45 - Math.sin((tt - 0.92) / 0.08 * Math.PI) * 0.4, 0.0); });
        const s = k.beat(u, 0.0, 0.014, 0.09), c = 1 - 0.32 * k.beat(u, 0.998, 0.012, 0.012) + 0.25 * Math.sin(s * 20) * s; spr.scale.y = c; pad.position.y = -0.75 + 1.36 * c; pist.forEach((p, i) => (p.position.y = 8.2 + 0.32 * Math.sin(TAU * (u * 8 + i / 3)))); dials[0].rotation.z = -TAU * u; dials[1].rotation.z = Math.sin(TAU * u * 3) * 1.6; lamp.color.copy(k.c.hot).multiplyScalar(fract(u * 6) < 0.5 ? 2 : 0.7);
      },
    };
  },
};
