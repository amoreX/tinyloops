import { TAU, clamp, fract, lerp, pulse, smooth } from '../core/math.js';

export default {
  id: 'snowglobe', name: 'Tutuchino Nevichino', where: 'Inside a snow globe',
  story: 'Laps a toy mountain by steam train, ducking for the tunnel, until something shakes the globe.',
  defaults: { format: 'square', style: 'mini', palette: 'alpine', actor: ['ghost', 'cat', 'sprout'], seconds: 12, crew: 3 },
  music: { root: 60, mode: 'major', lead: 'musicbox', steps: 24, chords: [0, 4, 5, 3] },
  beats: [[0.1, 'whistle'], [0.36, 'bell'], [0.62, 'shake'], [0.88, 'whistle2']],
  build(k) {
    const { r, noise, THREE } = k;
    k.sky({ top: 'bg2', bottom: 'bg' });
    k.mesh(new THREE.CircleGeometry(60, 40), k.mat(k.mixc('bg', 'light', 0.35)), [0, -3.02, 0], { rot: [-Math.PI / 2, 0, 0], cast: false });
    const globe = k.group(), G = (o) => ({ parent: globe, ...o });
    k.lathe([[0, 0], [6.0, 0], [6.2, 0.25], [5.8, 0.6], [5.6, 1.6], [5.9, 1.95], [5.5, 2.2], [0, 2.2]], k.mat('wood', { flat: false }), [0, -3, 0], G({ seg: 64 }));
    k.lathe([[5.72, 0.9], [5.86, 1.0], [5.86, 1.3], [5.72, 1.4]], k.mat('glow', { flat: false, glow: 0.2 }), [0, -3, 0], G({ seg: 64 }));
    const TR = 3.75, hill = (x, z) => { const d = Math.hypot(x, z), on = smooth(0.95, 0.45, Math.abs(d - TR)); let h = 3.3 * Math.exp(-(((x + 0.2) / 1.7) ** 2 + ((z + 0.6) / 1.5) ** 2)) + 2.7 * Math.exp(-(((x + 2.2) / 1.35) ** 2 + ((z + 3) / 1.35) ** 2)) + 0.5 * noise.fbm(x * 0.7, z * 0.7, 1, 3); h = Math.max(h, 0) + 0.05; return lerp(h, 0.16, on) * smooth(5.55, 5.0, d); };
    const snow = k.col('ground'), rk = k.col('stone');
    const t = k.terrain(11.2, 11.2, 110, 110, (x, z) => { const h = hill(x, z), s = Math.hypot(hill(x + 0.1, z) - h, hill(x, z + 0.1) - h) * 10; return [h, snow.clone().lerp(rk, smooth(1.1, 1.9, s + noise(x * 2, z * 2) * 0.5))]; }, k.mat(0, { vertex: true }), [0, -0.8, 0], G());
    { const p = t.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); if (d > 5.5) { p.setX(i, p.getX(i) * 5.5 / d); p.setZ(i, p.getZ(i) * 5.5 / d); } } t.geometry.computeVertexNormals(); }
    const inn = k.group([0, -0.8, 0], globe), I = (o) => ({ parent: inn, ...o });
    for (const s of [-0.2, 0.2]) k.mesh(new THREE.TorusGeometry(TR + s, 0.035, 5, 100), k.mat('stone'), [0, 0.27, 0], I({ rot: [Math.PI / 2, 0, 0] })); for (let i = 0; i < 46; i++) { const a = i / 46 * TAU; k.box(0.62, 0.05, 0.14, k.mat('wood'), [Math.cos(a) * TR, 0.22, Math.sin(a) * TR], I({ rot: [0, -a, 0] })); }
    // tunnel mouths through the second peak
    const tn = Math.atan2(-3, -2.2); for (const d of [-0.42, 0.42]) { const a = tn + d; const m = k.group([Math.cos(a) * TR, 0.2, Math.sin(a) * TR], inn); m.rotation.y = -a; k.mesh(new THREE.TorusGeometry(0.72, 0.17, 8, 20, Math.PI), k.mat('stone'), [0, 0, 0], { parent: m }); }
    k.rock(1.5, k.mat('ground'), [Math.cos(tn) * TR, 0.55, Math.sin(tn) * TR], I({ squash: [1, 0.95, 1], rough: 0.25, detail: 3 }));
    [[2.4, 2.0, 0.62], [1.7, 1.5, 0.42], [-1.6, 1.8, 0.58], [-2.3, 1.2, 0.45], [2.3, -0.6, 0.7], [1.5, -2.2, 0.8], [2.6, -1.6, 0.52], [0.3, 4.75, 0.42], [-4.6, 1.4, 0.42], [4.7, -0.9, 0.42], [-0.6, 2.4, 0.4]].forEach(([x, z, s]) => k.pine([x, hill(x, z) - 0.05, z], s, 'leaf', { parent: inn, snow: 'light' }));
    k.house([0.75, hill(0.75, 1.7), 1.75], 0.72, 'wood', 'light', { parent: inn, rot: -0.2 }); const lamp = k.point('glow', 1.0, 3.4, [0.9, 0.9, 2.9], inn);
    const man = k.group([-0.5, 0.35, 1.95], inn); k.ball(0.28, k.mat('light', { flat: false }), [0, 0, 0], { parent: man }); const head = k.group([0, 0.37, 0], man); k.ball(0.2, k.mat('light', { flat: false }), [0, 0, 0], { parent: head }); k.cone(0.04, 0.16, k.mat('hot'), [0, 0, 0.25], { parent: head, rot: [Math.PI / 2, 0, 0] });
    // glass
    const gl = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: k.col('light') } }, vertexShader: `varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`, fragmentShader: `uniform vec3 c;varying vec3 n,v;void main(){float f=pow(1.-abs(dot(n,v)),2.6)*1.25;float s=smoothstep(.965,.985,dot(n,normalize(vec3(-.55,.62,.56))))*.75+smoothstep(.988,.994,dot(n,normalize(vec3(.62,-.1,.72))))*.25;gl_FragColor=vec4(c*(f*.62+s+.015),1.);}` });
    k.ball(6.05, gl, [0, 2.0, 0], G({ detail: 16, cast: false, receive: false, noLine: true }));
    // train: engine + open cars
    const cars = []; const wheel = (g, x, z) => k.cyl(0.13, 0.13, 0.08, k.mat('#2b2430'), [x, 0.13, z], { parent: g, rot: [Math.PI / 2, 0, 0], seg: 12 });
    const eng = k.group([0, 0, 0], inn); k.cyl(0.27, 0.27, 0.8, k.mat('hot', { flat: false }), [0.2, 0.46, 0], { parent: eng, rot: [0, 0, Math.PI / 2] }); k.box(0.45, 0.62, 0.6, k.mat('hot'), [-0.35, 0.55, 0], { parent: eng }); k.box(0.58, 0.08, 0.72, k.mat('light'), [-0.35, 0.9, 0], { parent: eng }); k.cyl(0.13, 0.08, 0.32, k.mat('#2b2430'), [0.42, 0.84, 0], { parent: eng }); k.ball(0.08, k.lit('glow', 2.4), [0.63, 0.5, 0], { parent: eng }); [-0.35, 0.05, 0.42].forEach((x) => [-0.24, 0.24].forEach((z) => wheel(eng, x, z))); cars.push(eng);
    for (let i = 0; i < 3; i++) { const g = k.group([0, 0, 0], inn), m = k.mat(['leaf', 'glow', 'water'][i]); k.box(0.88, 0.1, 0.58, m, [0, 0.27, 0], { parent: g }); for (const [w, d, x, z] of [[0.88, 0.07, 0, 0.27], [0.88, 0.07, 0, -0.27], [0.07, 0.58, 0.42, 0], [0.07, 0.58, -0.42, 0]]) k.box(w, 0.3, d, m, [x, 0.42, z], { parent: g }); [-0.27, 0.27].forEach((x) => [-0.24, 0.24].forEach((z) => wheel(g, x, z))); cars.push(g); }
    const riders = [], laps = 2, ang = (u, i) => TAU * (u * laps) * 1 + 0.4 - i * 0.29 + k.live.train, put = (a) => [Math.cos(-a) * TR, 0.25, Math.sin(-a) * TR];
    const shake = (u) => pulse(u, 0.62, 0.02, 0.14) * Math.sin((u - 0.62) * TAU * 26);
    k.swarm(30, k.dot(0.2), k.mat('light', { glow: 0.4, flat: false }), (o, i, u, q) => { const life = 0.085, n = 30, ph = i / n, t = fract(u - ph) ; if (t > life) return false; const p = put(ang(u - t, 0) - 0.11); o.position.set(p[0], 1.05 + (t / life) * 1.5, p[2]); o.position.x += Math.sin(q[0] * TAU) * 0.25 * t / life; o.scale.setScalar(0.35 + 1.1 * (t / life) * (1 - (t / life) ** 3)); }, { parent: inn });
    k.swarm(260, k.dot(0.05), k.mat('light', { glow: 0.7 }), (o, i, u, q) => { const t = fract(u * (1 + Math.floor(q[4] * 2)) + q[0]), rr = Math.sqrt(q[1]) * 5, a = q[2] * TAU + Math.sin(TAU * (u + q[3])) * 0.4 + pulse(u, 0.64, 0.03, 0.3) * 1.5 + k.live.swirl * (0.5 + q[3]); const y = lerp(lerp(7, 0.1, t) + pulse(u, 0.65, 0.05, 0.3) * 1.6 * q[5], 0.4 + 6.4 * (0.5 + 0.5 * Math.sin(k.live.churn * (0.6 + q[4]) + q[5] * TAU)), k.live.storm); const x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (Math.hypot(x, y - 2.6, z) > 5.7) return false; o.position.set(x, y, z); o.scale.setScalar((0.7 + q[5] * 0.8) * (1 + k.live.storm * 0.9)); }, { parent: inn });
    return {
      parts: { globe, inn, eng, cars, man, head, lamp, house: inn.children.find((c) => c.userData.kind === 'house') },
      frame: { center: [0, 1.75, 0], w: 14.6, h: 14.2 }, view: { el: 19, fov: 22, az: 0 }, sway: 14, selfCast: true, actorScale: 0.62, shadow: 9, keyAt: [-8, 13, 9], depth: 30,
      story: (u, i) => { const n = (i % 3) + 1; return { hide: true, p: [0, 0, 0] }; },
      update(u) {
        globe.rotation.z = shake(u) * 0.085; globe.position.x = shake(u) * 0.35; globe.position.y = Math.abs(shake(u)) * 0.25;
        cars.forEach((g, i) => { const a = ang(u, i), p = put(a); g.position.set(...p); g.rotation.y = a + Math.PI / 2; });
        riders.forEach((a, i) => { const q = cars[i + 1]; const an = ((-ang(u, i + 1) % TAU) + TAU) % TAU, tnn = (tn + TAU) % TAU, d = Math.abs(((an - tnn + Math.PI * 3) % TAU) - Math.PI), duck = smooth(1.0, 0.72, d); a.group.position.set(0, 0.32 - duck * 0.3, 0); a.group.rotation.y = -q.rotation.y * 0 + Math.PI / 2; a.pose({ sit: 0, squash: duck * 0.7, arms: duck > 0.3 ? 0 : 0.75 + 0.25 * Math.sin(TAU * (u * 9 + i / 3)), roll: shake(u) * 0.4 }); });
      },
      ...(() => { const kinds = Array.isArray(k.recipe.actor) ? k.recipe.actor : [k.recipe.actor]; for (let i = 0; i < Math.min(3, k.recipe.crew ?? 1); i++) { const a = k.extra(kinds[i % kinds.length]); cars[i + 1].add(a.group); a.group.scale.setScalar(0.72); riders.push(a); } return {}; })(),
    };
  },
};

