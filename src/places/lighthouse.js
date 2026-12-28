import { TAU, arc, clamp, easeOut, fract, inOut, lerp, mix3, pulse, smooth, timeline } from '../core/math.js';

export default {
  id: 'lighthouse', name: 'Farolino Balenino', where: 'A sea stack in open water',
  story: 'Rows a paper boat around the lighthouse until a whale surfaces and spouts it into the air.',
  defaults: { format: 'square', style: 'onebit', palette: 'tide', actor: 'duck', seconds: 12 },
  music: { root: 50, mode: 'dorian', lead: 'accordion', steps: 24, chords: [0, 3, 6, 0] },
  beats: [[0.12, 'oar'], [0.27, 'oar2'], [0.46, 'whale'], [0.55, 'spout'], [0.71, 'splash'], [0.86, 'bell']],
  build(k) {
    const { r, noise, THREE } = k;
    k.sky({ stars: 0.12, top: 'bg', bottom: 'bg2', sun: [-0.62, 0.68, 0.1], sunColor: 'light' });
    const RX = 7.4, RZ = 5.6;
    const sea = (x, z, u) => 0.34 * Math.sin(x * 0.55 + z * 0.3 + TAU * u * 3) + 0.22 * Math.sin(x * -0.4 + z * 0.9 + TAU * u * 4) + 0.12 * Math.sin(x * 1.5 + z * 1.1 - TAU * u * 5) + (k.live.sea ? k.live.sea(x, z) : 0);
    const R = 10.4, seaM = k.mat(0, { vertex: true, glow: 0.0 }), g = new THREE.CircleGeometry(R, 64, 0, TAU);
    const w = k.terrain(26, 26, 100, 100, () => 0, seaM, [0, 0, 0], {}); const pos = w.geometry.attributes.position, cw = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3), sA = k.mixc('water', 'bg', 0.15), sB = k.mixc('water', 'foam', 0.72); w.geometry.setAttribute('color', cw);
    for (let i = 0; i < pos.count; i++) { let x = pos.getX(i), z = pos.getZ(i); const m = Math.max(Math.abs(x), Math.abs(z)), l = Math.hypot(x, z) || 1; const s = (m / 13) * R / l; pos.setX(i, x * s); pos.setZ(i, z * s); }
    const side = k.cyl(R * 0.98, R * 0.93, 2.2, k.mat(k.mixc('water', 'bg', 0.45)), [0, -1.45, 0], { seg: 64, open: true }); k.lathe([[R * 0.93, 0], [7, -1.4], [2.5, -2.2], [0, -2.4]], k.mat('ground2', { double: true }), [0, -2.5, 0], { seg: 18 });
    // rock and lighthouse
    k.rock(2.5, k.mat('stone'), [0, 0.1, -0.3], { squash: [1.25, 0.72, 1.05], detail: 3 }); k.rock(1.3, k.mat('ground'), [2.1, -0.1, 0.8], { squash: [1, 0.8, 1] }); k.rock(1.1, k.mat('ground'), [-2.4, -0.1, 0.7]); k.rock(0.6, k.mat('stone'), [3.6, 0, 1.8]);
    const tower0 = k.scene.children.length; const y0 = 1.5; for (let i = 0; i < 6; i++) { const a = 1.02 - i * 0.075, b = a - 0.075; k.cyl(b, a, 0.95, k.mat(i % 2 ? 'hot' : 'light'), [-0.2, y0 + 0.47 + i * 0.95, -0.4], { seg: 20 }); }
    const ty = y0 + 5.7; k.cyl(0.95, 0.95, 0.16, k.mat('ground2'), [-0.2, ty + 0.05, -0.4], { seg: 20 }); for (let i = 0; i < 12; i++) k.cyl(0.03, 0.03, 0.4, k.mat('light'), [-0.2 + Math.cos(i / 12 * TAU) * 0.88, ty + 0.3, -0.4 + Math.sin(i / 12 * TAU) * 0.88], { seg: 4 });
    k.cyl(0.42, 0.42, 0.8, k.lit('glow', 2.2), [-0.2, ty + 0.5, -0.4]); k.cone(0.72, 0.65, k.mat('hot'), [-0.2, ty + 1.25, -0.4], { seg: 16 }); k.ball(0.1, k.mat('light'), [-0.2, ty + 1.65, -0.4]);
    const tower = k.scene.children.slice(tower0); k.house([1.75, 1.05, 0.55], 0.85, 'light', 'wood', { rot: 0.3 }); k.point('glow', 5, 8, [-0.2, ty + 0.5, 1]); k.point('glow', 2, 4, [2, 1.6, 1.8]);
    for (const x of [-0.2]) for (const y of [2.6, 4.4]) k.box(0.22, 0.36, 0.2, k.lit('glow', 1.4), [x, y, 0.42]);
    const beams = k.group([-0.2, ty + 0.5, -0.4]); const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: k.col('glow') } }, vertexShader: 'varying float d;void main(){d=length(position)/11.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying float d;void main(){float f=1.-smoothstep(.0,1.,d);gl_FragColor=vec4(c*f*.34,1.);}' });
    for (const s of [0, Math.PI]) { const cg = new THREE.ConeGeometry(1.35, 12, 24, 1, true); cg.translate(0, -6, 0); cg.rotateZ(Math.PI / 2); cg.rotateY(s); k.mesh(cg, bm, [0, 0, 0], { parent: beams }); }
    // gulls
    const gm = k.mat('light', { glow: 0.5, double: true }); const gulls = [0, 1, 2].map((i) => { const q = k.group(); const wings = [-1, 1].map((s) => { const wg = new THREE.PlaneGeometry(0.7, 0.22); wg.rotateX(-Math.PI / 2); wg.translate(s * 0.35, 0, 0); return k.mesh(wg, gm, [0, 0, 0], { parent: q, cast: false }); }); return { q, wings, i }; });
    // boat
    const boat = k.group(); const bs = new THREE.BufferGeometry(); const P = [[-1.05, 0.5, 0], [1.05, 0.5, 0], [0, 0, 0.0], [-0.55, 0, 0], [0.55, 0, 0], [0, 0.42, 0.45], [0, 0.42, -0.45]]; bs.setAttribute('position', new THREE.Float32BufferAttribute([[0, 3, 5], [3, 4, 5], [4, 1, 5], [3, 0, 6], [4, 3, 6], [1, 4, 6]].flat().flatMap((i) => P[i]), 3)); bs.computeVertexNormals(); k.mesh(bs, k.mat('light', { double: true, glow: 0.35 }), [0, 0, 0], { parent: boat, s: 1.6 });
    // whale
    const whale = k.group(), wm = k.mat('stone', { flat: false, glow: 0.12 }), belly = k.mat('light', { flat: false });
    k.ball(1.5, wm, [0, 0, 0], { parent: whale, s: [1.75, 0.85, 1], detail: 4 }); k.ball(1.42, belly, [0.35, -0.32, 0], { parent: whale, s: [1.5, 0.7, 0.98], detail: 4 }); for (const s of [-1, 1]) { k.ball(0.11, k.mat('#111018'), [1.75, 0.1, s * 1.05], { parent: whale }); k.ball(0.6, wm, [0.5, -0.5, s * 1.5], { parent: whale, s: [0.6, 0.2, 1.2] }); }
    const tail = k.group([-2.3, 0.1, 0], whale); k.ball(0.75, wm, [-0.5, 0.15, 0], { parent: tail, s: [1.4, 0.55, 0.5] }); for (const s of [-1, 1]) k.ball(0.55, wm, [-1.55, 0.5, s * 0.55], { parent: tail, s: [0.75, 0.2, 1.2], rot: [0, s * 0.5, 0] });
    const A = (u) => TAU * (u * 1) + 2.55, ring = (a) => [Math.cos(a) * RX, Math.sin(a) * RZ];
    const up0 = 0.44, up1 = 0.72, aw = 1.28; // whale surfaces at the front
    const ang = (u) => (u < up0 ? lerp(aw + TAU * 0.86 - TAU, aw, 0) + lerp(-TAU * 0.86, 0, u / up0 * 0 + 0) : 0);
    const angle = (u) => { const k2 = u < up0 ? u + 1 - up1 : u - up1; const tt = clamp(k2 / (up0 + 1 - up1)); return aw + TAU * tt; };
    const lift = (u) => 5.2 * smooth(0.52, 0.575, u) * (1 - smooth(0.62, 0.715, u) ** 1.4);
    k.swarm(170, k.bit(0.17), k.lit('foam', 1.3), (o, i, u, q) => { const h = lift(u); if (h < 0.1 || u > 0.68) return false; const t = fract(u * 16 + q[0]), [x, z] = ring(aw), a = q[1] * TAU; const y = t * h, sp = 0.18 + (t > 0.85 ? (t - 0.85) * 8 : 0); o.position.set(x + Math.cos(a) * sp * (0.6 + q[2]), 1.0 + y - (t > 0.85 ? (t - 0.85) * 7 * q[3] : 0), z + Math.sin(a) * sp * (0.6 + q[2])); });
    k.swarm(60, k.bit(0.17), k.lit('foam', 1.3), (o, i, u, q) => { const t = fract(u - 0.712) / 0.1; if (t > 1) return false; const [x, z] = ring(aw), a = q[0] * TAU, v = 0.6 + q[1] * 1.8; o.position.set(x + Math.cos(a) * v * t * 1.6, 0.2 + 7 * v * t * (1 - t) * 0.6, z + Math.sin(a) * v * t * 1.6); o.scale.setScalar(1.3 - t); });
    const where = (u) => { if (u >= up0 && u < up1) { const [x, z] = ring(aw); return [x, Math.max(sea(x, z, u), whaleY(u) + 1.15 * smooth(0.45, 0.5, u) * (1 - smooth(0.66, 0.7, u))) * 1 + lift(u), z]; } const a = angle(u), [x, z] = ring(a); return [x, sea(x, z, u) + 0.05 - 0.5 * pulse(u, 0.725, 0.01, 0.06), z]; };
    const whaleY = (u) => lerp(-3.4, 0.05, smooth(0.42, 0.52, u)) - 3.4 * smooth(0.64, 0.76, u);
    const yaw = (u) => (u >= up0 && u < up1 ? -aw - Math.PI / 2 + lift(u) * 0.5 : -angle(u) - Math.PI / 2);
    return {
      parts: { sea: w, side, tower, beams, whale, tail, gulls, boat, R, seaAt: sea, lamp: [-0.2, ty + 0.5, -0.4], storyWhale: (u) => u > 0.41 && u < 0.77 },
      frame: { center: [0, 3.0, 0], w: 21.5, h: 17.8, story: { center: [0, 3, 0], w: 22, h: 20 } }, view: { el: 17, fov: 20, az: 8 }, sway: 5, actorScale: 1.5, shadow: 14,
      story: (u) => { const p = where(u); const fl = lift(u); return { p: [p[0], p[1] + 0.28 + 0.5 * pulse(u, 0.66, 0.03, 0.05), p[2]], face: 0.2, pose: { sit: fl > 0.5 ? 0.3 : 1, arms: fl > 0.5 ? 1 : 0.35 + 0.35 * Math.sin(u * TAU * 12), roll: Math.sin(u * TAU * 5) * 0.12 } }; },
      update(u) {
        for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), l = Math.hypot(x, z); pos.setY(i, l > R - 0.05 ? -1.6 : sea(x, z, u)); } pos.needsUpdate = true; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), n = 0.5 * k.noise(x * 0.55 + Math.cos(TAU * u) * 0.8, z * 0.9 + Math.sin(TAU * u) * 0.8, 2) , f = smooth(0.2, 0.52, pos.getY(i) + n * 0.55), q = smooth(3.7, 2.9, Math.hypot(x * 0.82, z + 0.2) + n), e = Math.max(f, q); cw.setXYZ(i, lerp(sA.r, sB.r, e), lerp(sA.g, sB.g, e), lerp(sA.b, sB.b, e)); } cw.needsUpdate = true; w.geometry.computeVertexNormals();
        beams.rotation.y = -TAU * u; const p = where(u); boat.position.set(...p); boat.rotation.set(Math.sin(u * TAU * 5) * 0.12, yaw(u), Math.sin(u * TAU * 4) * 0.1);
        const [x, z] = ring(aw); whale.visible = u > 0.41 && u < 0.77; whale.position.set(x - 0.2, whaleY(u), z); whale.rotation.set(0, 0.35, Math.sin(smooth(0.42, 0.76, u) * Math.PI * 2) * 0.25 + 0.05); tail.rotation.z = 0.3 + Math.sin(u * TAU * 6) * 0.35;
        gulls.forEach(({ q, wings, i }) => { const a = TAU * (u + i * 0.31); q.position.set(Math.cos(a) * (3.2 + i), 6.4 + i * 1.1 + Math.sin(a * 2) * 0.3, Math.sin(a) * 2.6); q.rotation.y = -a; wings.forEach((m, j) => (m.rotation.z = (j ? 1 : -1) * Math.sin(TAU * (u * 14 + i * 0.3)) * 0.6)); });
      },
    };
  },
};
