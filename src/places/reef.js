import { TAU, clamp, easeIn, fract, inOut, lerp, mix3, pulse, smooth, timeline } from '../core/math.js';

export default {
  id: 'reef', name: 'Medusina Bubbolina', where: 'The bottom of a sea trench',
  story: 'Sinks in a bubble, opens a treasure chest, and hitches a jellyfish back up.',
  defaults: { format: 'story', style: 'led', palette: 'trench', actor: 'duck', seconds: 14 },
  music: { root: 48, mode: 'lydian', lead: 'glass', steps: 28, chords: [0, 1, 4, 0] },
  beats: [[0.03, 'bubble'], [0.36, 'thud'], [0.45, 'chest'], [0.58, 'boing'], [0.95, 'bubble2']],
  build(k) {
    const { r, noise, THREE } = k; k.sky({ top: 'bg2', bottom: 'bg' }); const TOP = 14.5, anem = [];
    const floor = (x, z) => 0.9 * noise.fbm(x * 0.25 + 4, z * 0.3, 2, 3) + 0.25 * Math.max(0, Math.abs(x) - 4);
    k.terrain(26, 16, 90, 60, floor, k.mat('ground2'), [0, -0.2, -2]);
    k.box(30, 6, 1, k.mat(k.mixc('ground2', 'bg', 0.35)), [0, -3.1, 5.9]); for (const [x, s] of [[-3.9, 0.8], [3.6, 0.9], [2.4, 0.45], [-2.5, 0.4]]) k.rock(s, k.mat('ground'), [x, 0, 5.2]);
    // trench walls left and right, open in the middle
    for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const y = -0.5 + i * 1.5, x = s * (6.3 + 0.9 * noise(i * 0.7, s * 3)); k.rock(r.range(1.4, 2.1), k.mat(k.mixc('ground', 'ground2', r())), [x + s * 0.4, y, -1.6 + r.range(-1, 0.6)], { squash: [1, 1.1, 1], detail: 2 }); }
    // coral on the walls
    const fan = (p, c, s, rot) => { const g = k.group(p); g.userData.kind = 'coral'; g.scale.setScalar(s); g.rotation.z = rot; const m = k.mat(c, { glow: 0.65, flat: false }); const br = (x, y, a, l, w, d) => { const x2 = x + Math.sin(a) * l, y2 = y + Math.cos(a) * l; k.tube([[x, y, 0], [(x + x2) / 2 + 0.04, (y + y2) / 2, 0], [x2, y2, 0]], w, m, { parent: g, seg: 5, sides: 5 }); if (d) { br(x2, y2, a - 0.45, l * 0.75, w * 0.75, d - 1); br(x2, y2, a + 0.45, l * 0.75, w * 0.75, d - 1); } else k.ball(w * 1.8, m, [x2, y2, 0], { parent: g, detail: 1 }); }; br(0, 0, 0, 0.8, 0.13, 3); return g; };
    [[-5.2, 2.2, 'leaf', 1.0, -0.8], [5.0, 4.6, 'hot', 1.0, 0.9], [-4.9, 7.2, 'leaf2', 0.9, -0.9], [5.1, 9.6, 'leaf', 1.05, 0.9], [-5.1, 11.6, 'hot', 0.85, -0.8], [4.6, 0.6, 'leaf2', 1.05, 0.3], [-3.7, 0.2, 'hot', 0.8, -0.2]].forEach(([x, y, c, s, a]) => fan([x, y, 0.2], c, s, a));
    [[-4.6, 4.9], [4.6, 7.1], [-4.8, 9.6], [4.9, 2.5]].forEach(([x, y], i) => { const a = k.group([x, y, 0.4]); a.userData.kind = 'anemone'; a.rotation.z = x < 0 ? -1.1 : 1.1; k.cyl(0.42, 0.5, 0.5, k.mat('wood', { glow: 0.3 }), [0, 0, 0], { parent: a }); for (let j = 0; j < 14; j++) { const an = j / 14 * TAU, q = k.group([Math.cos(an) * 0.32, 0.25, Math.sin(an) * 0.32], a); k.cyl(0.05, 0.08, 0.7, k.lit(['glow', 'foam'][i % 2], 1.1), [0, 0.3, 0], { parent: q, seg: 5 }); anem.push([q, an, i]); } });
    // kelp
    const kelp = []; [[-3.0, -1.6, 6], [-2.3, -2.4, 8], [3.1, -2, 7], [2.4, -2.8, 5], [3.8, -1.2, 4]].forEach(([x, z, n], i) => { for (let j = 0; j < n * 2; j++) { const m = k.ball(0.3, k.mat('leaf2', { glow: 0.3, flat: false }), [x, 0, z], { s: [0.5, 1.1, 0.25], detail: 2 }); kelp.push([m, x, z, j * 0.5, i]); } });
    // chest
    const CH = [1.35, floor(1.35, 2.6) - 0.05, 0.6], chest = k.group([CH[0], CH[1], CH[2]]); chest.rotation.y = -0.35; k.box(1.5, 0.75, 0.95, k.mat('wood', { glow: 0.25 }), [0, 0.35, 0], { parent: chest }); for (const x of [-0.55, 0.55]) k.box(0.13, 0.8, 1.0, k.mat('glow', { glow: 0.4 }), [x, 0.36, 0], { parent: chest }); const lid = k.group([0, 0.72, -0.47], chest); const lg = new THREE.CylinderGeometry(0.48, 0.48, 1.5, 14, 1, false, 0, Math.PI); lg.rotateZ(Math.PI / 2); lg.rotateX(-Math.PI / 2 + Math.PI / 2); k.mesh(lg, k.mat('wood', { double: true, glow: 0.3 }), [0, 0, 0.47], { parent: lid, rot: [0, 0, 0] }); k.box(0.24, 0.24, 0.1, k.mat('glow', { glow: 0.6 }), [0, 0.02, 0.96], { parent: lid });
    const gold = k.mesh(new THREE.SphereGeometry(0.6, 12, 6), k.lit('hot', 1.6), [0, 0.62, 0], { parent: chest, s: [1.05, 0.35, 0.65] }), cl = k.point('hot', 0, 9, [CH[0], CH[1] + 1.8, 1.8]);
    k.swarm(46, k.bit(0.15), k.lit('hot', 1.7), (o, i, u, q) => { const t = fract(u - 0.45 - q[0] * 0.03) / 0.16; if (t > 1) return false; const a = (q[1] - 0.5) * 2.2; o.position.set(CH[0] + Math.sin(a) * t * 2.6, CH[1] + 0.8 + 6.2 * t * (1 - t) * (0.5 + q[2]), CH[2] + 0.2 + q[3] * t); o.rotation.set(t * 9, t * 7 * q[1], 0); });
    // jellyfish: lift + drifting friends
    const jelly = (s, c) => { const g = k.group(); g.scale.setScalar(s); const bell = k.mesh(new THREE.SphereGeometry(1, 22, 12, 0, TAU, 0, Math.PI / 1.75), k.mat(c, { double: true, flat: false, glow: 0.5 }), [0, 0, 0], { parent: g }); k.mesh(new THREE.TorusGeometry(0.93, 0.1, 6, 24), k.lit(k.mixc(c, 'light', 0.6), 1.3), [0, -0.2, 0], { parent: g, rot: [Math.PI / 2, 0, 0] }); const ten = []; for (let i = 0; i < 7; i++) for (let j = 0; j < 8; j++) { const a = i / 7 * TAU; ten.push([k.ball(0.11 - j * 0.007, k.lit(k.mixc(c, 'light', 0.35), 1.0), [0, 0, 0], { parent: g, detail: 1, noLine: true }), a, j]); } return { g, bell, ten, tick(ph) { const p = Math.sin(ph * TAU); bell.scale.set(1 + 0.12 * p, 0.85 - 0.14 * p, 1 + 0.12 * p); ten.forEach(([m, a, j]) => m.position.set(Math.cos(a) * 0.6 * (1 - j * 0.04) + Math.sin(ph * TAU - j * 0.7) * 0.05 * j, -0.35 - j * 0.24 - 0.05 * p * j, Math.sin(a) * 0.6)); } }; };
    const J = jelly(1.25, 'glow'), JL = k.point('glow', 5, 8, [0, 0, 2], J.g); const F = [[-2.7, 4.2, -2.5, 0.55, 'leaf'], [2.7, 11.8, -2.8, 0.6, 'foam'], [-2.2, 9.4, -3.6, 0.42, 'glow'], [2.6, 6.2, -3.4, 0.4, 'leaf']].map(([x, y, z, s, c], i) => ({ j: jelly(s, c), x, y, z, i }));
    // fish school
    const fishG = new THREE.ConeGeometry(0.13, 0.5, 4); fishG.rotateZ(-Math.PI / 2); fishG.scale(1, 1, 0.5); k.swarm(34, fishG, k.mat('hot', { glow: 0.8 }), (o, i, u, q) => { const a = TAU * (u * 1 + q[0] * 0.28), y = 7.6 + Math.sin(a * 2) * 1.4 + (q[1] - 0.5) * 1.5, R = 3.4 + (q[2] - 0.5); o.position.set(Math.cos(a) * R, y, Math.sin(a) * 2.6 - 0.5); o.rotation.y = -a - Math.PI / 2 ; o.rotation.z = Math.sin(TAU * (u * 16 + q[3])) * 0.15; k.live.fish?.(o, i); });
    k.swarm(60, k.dot(0.08), k.lit('foam', 0.9), (o, i, u, q) => { const t = fract(u * (1 + Math.floor(q[0] * 3)) + q[1]); o.position.set(lerp(-5, 5, q[2]) + Math.sin(t * 20 + i) * 0.15, t * (TOP + 3), lerp(-3, 2, q[3])); o.scale.setScalar(0.5 + q[4]); });
    // light shafts
    const shaft = k.lit('water', 0.24, { add: true, double: true, opacity: 0.5 }); const sh = [-2.6, 0.4, 3].map((x, i) => { const g = new THREE.PlaneGeometry(1.1 + i * 0.3, 13); return k.mesh(g, shaft.clone(), [x, 12.5, -4.4], { rot: [0, 0, 0.22] }); });
    const bub = k.mesh(new THREE.SphereGeometry(0.98, 24, 16), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: k.col('foam') } }, vertexShader: `varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`, fragmentShader: `uniform vec3 c;varying vec3 n,v;void main(){float f=pow(1.-abs(dot(n,v)),2.);gl_FragColor=vec4(c*(f*1.1+step(.93,dot(n,normalize(vec3(-.5,.6,.6))))+.03),1.);}` }), [0, 0, 0], { cast: false, noLine: true });
    k.point('foam', 5, 12, [0, 14, 4]); k.point('leaf', 3, 7, [-4, 2.5, 3]); k.point('hot', 3, 7, [4, 5, 3]); k.point('leaf2', 3, 7, [-4, 8, 3]); k.point('glow', 3, 7, [4, 10, 3]);
    const X0 = -1.7, gy = floor(X0, 3.4) - 0.2, Z = 1.2, X1 = -0.55, X2 = -0.3; const mid = (t) => [lerp(X1, X2, 0.5 - 0.5 * Math.cos(t * Math.PI)) + Math.sin(t * Math.PI * 2) * 0.55, lerp(gy + 1.5, TOP, inOut(t) * 0.45 + t * 0.55), Z];
    const story = (u) => timeline(u, [
      [0, 0.36, (t) => ({ p: [lerp(X2, X0, inOut(t)) + Math.sin(t * TAU * 1.5) * 0.7 * (1 - t), lerp(TOP + 1.4, gy, 1 - (1 - t) ** 1.25), Z], face: Math.sin(t * TAU) * 0.6, pose: { arms: 0.7, roll: Math.sin(t * TAU * 2) * 0.25 }, bubble: smooth(0, 0.04, t) * (t < 0.985 ? 1 : 0) })],
      [0.36, 0.43, (t) => ({ p: [lerp(X0, X1, t), gy + Math.abs(Math.sin(t * TAU * 1.5)) * 0.25, Z + 0.4 * t], face: 1, pose: { walk: t * 3 } })],
      [0.43, 0.57, (t) => ({ p: [X1, gy + 0.55 * Math.abs(Math.sin(t * TAU * 1.5)) * smooth(0.15, 0.3, t), Z + 0.4], face: lerp(1.1, 0.1, smooth(0.4, 0.7, t)), pose: { arms: smooth(0.1, 0.25, t) } })],
      [0.57, 0.6, (t) => ({ p: [X1, lerp(gy, mid(0)[1] + 1.1, inOut(t)), Z + 0.4 * (1 - t)], face: 0, pose: { arms: 1, squash: -0.4 } })],
      [0.6, 0.96, (t) => { const p = mid(t); return { p: [p[0], p[1] + 1.1, p[2]], face: 0.4 * Math.sin(t * TAU), pose: { sit: 1, wave: t > 0.35 && t < 0.7 ? t * 14 : null, arms: 0.2 } }; }],
      [0.96, 1.001, (t) => { const p = mid(1); return { p: [p[0], lerp(p[1] + 1.1, TOP + 1.4, t) + 2.4 * t * (1 - t), p[2]], face: 0, pose: { arms: 1, squash: -0.3 } }; }],
    ]);
    return {
      parts: { chest, lid, cl, J, F, kelp, floor, CH, TOP },
      frame: { center: [0, 8.0, 0], w: 11.4, h: 19.4, square: { center: [0, 6.5, 0], w: 15, h: 17 }, wide: { center: [0, 7, 0], w: 26, h: 16.5 } }, view: { el: 3, fov: 20 }, actorScale: 1.25, shadow: 13, sway: 4, story,
      update(u) {
        kelp.forEach(([m, x, z, h, i]) => { const s = Math.sin(TAU * (u * 2 + i * 0.2) - h * 0.6) * h * 0.14; m.position.set(x + s, h + 0.2, z); m.rotation.z = (h * 2 % 2 ? 0.7 : -0.7) - s * 0.3; }); anem.forEach(([q, a, i]) => { q.rotation.x = Math.sin(TAU * u * 4 + a + i) * 0.35 + Math.sin(a) * 0.4; q.rotation.z = -Math.cos(a) * 0.4 + Math.cos(TAU * u * 4 + a) * 0.25; });
        const op = k.beat(u, 0.47, 0.03, 0.17); lid.rotation.x = -1.5 * Math.min(1, op * 1.7); cl.intensity = op * 130; gold.visible = true;
        const t = u >= 0.6 && u < 0.96 ? (u - 0.6) / 0.36 : null; let jp; if (t != null) jp = mid(t); else if (u < 0.6 && u > 0.5) { const q = smooth(0.5, 0.6, u); jp = [lerp(5, X1, q), lerp(gy - 0.6, gy + 1.5, q), lerp(-3.5, Z, q)]; } else { const q = u >= 0.96 ? (u - 0.96) / 0.54 : (u + 0.04) / 0.54; const e = mid(1); jp = [lerp(e[0], 5, smooth(0, 1, q)), lerp(e[1], gy - 0.6, smooth(0.15, 1, q)) + 3 * smooth(0, 0.15, q) * (1 - q), lerp(e[2], -3.5, smooth(0, 0.35, q))]; }
        J.g.position.set(jp[0], jp[1], jp[2]); J.tick(u * 10); F.forEach(({ j, x, y, z, i }) => { j.g.position.set(x + Math.sin(TAU * (u + i * 0.3)) * 0.6, y + Math.sin(TAU * (u * 2 + i * 0.4)) * 0.45, z); j.tick(u * 7 + i * 0.3); });
        const s = story(u), b = s.bubble ?? 0; bub.visible = b > 0.01; bub.position.set(s.p[0], s.p[1] + 0.62, s.p[2]); bub.scale.setScalar(b * (1 + Math.sin(u * TAU * 16) * 0.03)); sh.forEach((m, i) => { m.material.opacity = 0.35 + 0.25 * Math.sin(TAU * (u * 2 + i * 0.33)); });
      },
    };
  },
};
