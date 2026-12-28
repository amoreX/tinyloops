import * as THREE from 'three';
import { TAU, clamp } from './math.js';
import { ACTORS, TINT } from './lists.js';

export { ACTORS, TINT };

/** ~1 unit tall, feet at y=0, faces +z. */
export function makeActor(kit, kind, color) {
  const root = new THREE.Group(), tilt = new THREE.Group(), body = new THREE.Group(); root.add(tilt); tilt.add(body);
  const base = color ? kit.col(color) : TINT[kind] ? new THREE.Color(TINT[kind]) : kit.col('body');
  const skin = kit.mat(base, { flat: false, glow: 0.42 }), dark = kit.mat('#17131f', { glow: 0.1 }), pop = kit.mat('hot', { glow: 0.4 }), gold = kit.lit('glow', 1.4), wood = kit.mat('wood');
  const add = (geo, m, p, o = {}) => kit.mesh(geo, m, p, { parent: body, receive: false, ...o });
  const S = (r) => new THREE.IcosahedronGeometry(r, 3);
  if (kind === 'robot') { add(new THREE.BoxGeometry(0.62, 0.42, 0.44), skin, [0, 0.32, 0]); add(new THREE.BoxGeometry(0.66, 0.42, 0.5), skin, [0, 0.76, 0]); add(new THREE.BoxGeometry(0.05, 0.18, 0.05), dark, [0, 1.05, 0]); add(S(0.08), gold, [0, 1.17, 0]); }
  else if (kind === 'astronaut') { add(S(0.34), skin, [0, 0.35, 0]); add(S(0.36), skin, [0, 0.76, 0]); add(S(0.27), kit.mat('water', { flat: false, glow: 0.25 }), [0, 0.76, 0.14]); add(new THREE.BoxGeometry(0.4, 0.42, 0.2), pop, [0, 0.42, -0.32]); }
  else add(new THREE.LatheGeometry([[0, 0.06], [0.27, 0.08], [0.33, 0.24], [0.3, 0.5], [0.31, 0.74], [0.22, 0.94], [0, 1.02]].map((p) => new THREE.Vector2(...p)), 20), skin, [0, 0, 0]);
  if (kind === 'cat') { for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.12, 0.24, 4), skin, [s * 0.18, 1.02, 0], { rot: [0, 0, -s * 0.25] }); }
  if (kind === 'frog') { for (const s of [-1, 1]) add(S(0.13), skin, [s * 0.17, 0.98, 0.08]); }
  if (kind === 'duck') { add(new THREE.BoxGeometry(0.26, 0.08, 0.24), pop, [0, 0.64, 0.36]); }
  if (kind === 'sprout') { add(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), wood, [0, 1.1, 0]); for (const s of [-1, 1]) add(S(0.14), kit.mat('leaf', { glow: 0.4 }), [s * 0.15, 1.22, 0], { s: [1, 0.35, 0.6], rot: [0, 0, s * 0.4] }); }
  if (kind === 'imp') { for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.07, 0.22, 6), gold, [s * 0.16, 1.02, 0], { rot: [0, 0, -s * 0.3] }); }
  if (kind === 'bunny') { for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(0.085, 0.36, 4, 8), skin, [s * 0.14, 1.22, 0], { rot: [0, 0, -s * 0.18] }); add(new THREE.CapsuleGeometry(0.04, 0.26, 4, 8), pop, [s * 0.14, 1.22, 0.06], { rot: [0, 0, -s * 0.18] }); } add(S(0.13), kit.mat('light', { flat: false, glow: 0.4 }), [0, 0.26, -0.33]); }
  if (kind === 'penguin') { add(S(0.27), kit.mat('light', { flat: false, glow: 0.4 }), [0, 0.42, 0.13], { s: [0.95, 1.3, 0.75] }); add(S(0.25), kit.mat('light', { flat: false, glow: 0.4 }), [0, 0.72, 0.12], { s: [1, 0.75, 0.75] }); add(new THREE.ConeGeometry(0.09, 0.2, 6), gold, [0, 0.62, 0.36], { rot: [Math.PI / 2, 0, 0] }); }
  if (kind === 'panda') { for (const s of [-1, 1]) { add(S(0.12), dark, [s * 0.22, 0.99, 0]); add(S(0.11), dark, [s * 0.13, 0.72, 0.23], { s: [1, 1.25, 0.6], rot: [0, 0, s * 0.35] }); } add(S(0.05), dark, [0, 0.6, 0.32]); }
  if (kind === 'pumpkin') { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; add(S(0.2), skin, [Math.sin(a) * 0.17, 0.48, Math.cos(a) * 0.17], { s: [0.8, 2.1, 0.8], rot: [0, a, 0] }); } add(new THREE.CylinderGeometry(0.05, 0.08, 0.22, 6), kit.mat('leaf', { glow: 0.3 }), [0.02, 1.06, 0], { rot: [0, 0, 0.25] }); }
  const eyeM = kind === 'astronaut' || kind === 'panda' ? kit.lit('light', 1.3) : dark, ey = kind === 'frog' ? 0.99 : 0.72, ez = kind === 'frog' ? 0.19 : kind === 'astronaut' ? 0.4 : kind === 'robot' ? 0.26 : { penguin: 0.31, panda: 0.31, pumpkin: 0.34 }[kind] ?? 0.29;
  const eyes = [-1, 1].map((s) => add(S(0.062), eyeM, [s * 0.125, ey, ez], { s: [1, 1.5, 0.7], cast: false }));
  const limb = (m, r, l) => { const g = new THREE.CapsuleGeometry(r, l, 3, 6); g.translate(0, -l / 2, 0); return add(g, m, [0, 0, 0]); };
  const arms = [-1, 1].map((s) => { const a = limb(kind === 'panda' ? dark : skin, 0.075, 0.2); a.position.set(s * 0.3, 0.52, 0); return a; });
  const legs = [-1, 1].map((s) => { const a = limb(kind === 'duck' ? pop : kind === 'penguin' ? gold : kind === 'panda' ? dark : skin, 0.085, 0.14); a.position.set(s * 0.14, 0.14, 0); return a; });
  let tail; if (kind === 'cat') { tail = new THREE.Group(); body.add(tail); tail.position.set(0, 0.2, -0.28); const g = new THREE.CapsuleGeometry(0.06, 0.45, 3, 6); g.translate(0, 0.25, 0); kit.mesh(g, skin, [0, 0, 0], { parent: tail }); }

  return {
    group: root,
    /** squashes and tilts with the pose: hang hats and costumes here */
    body,
    /** walk: phase in turns; sit/arms/inflate/squash 0..1; roll,pitch radians; blink bool */
    posed: {},
    pose(o = {}) { this.posed = o; this.set(o); },
    set({ walk = null, sit = 0, arms: up = 0, inflate = 0, squash = 0, roll = 0, pitch = 0, bob = 0, wave = null, blink = false } = {}) {
      const k0 = inflate, w = walk == null ? 0 : Math.sin(walk * TAU);
      legs.forEach((l, i) => { const s = i ? 1 : -1; l.rotation.set(-sit * 1.35 + s * w * 0.8 * (1 - sit), 0, s * inflate * 0.6); l.position.y = 0.16 - inflate * 0.05; l.scale.setScalar(1 - k0 * 0.5); });
      arms.forEach((a, i) => { const s = i ? 1 : -1; let z = s * (0.35 + up * 2.2 + inflate * 1.1); if (wave != null && i) z = 2.4 + Math.sin(wave * TAU) * 0.45; a.rotation.set(-s * w * 0.7, 0, z); a.position.x = s * 0.3; a.scale.setScalar(1 - k0 * 0.45); });
      const k = inflate; body.scale.set(1 + squash * 0.35 + k * 1.5, 1 - squash * 0.35 + k * 0.72, 1 + squash * 0.35 + k * 1.5);
      body.position.y = -0.5 - k * 0.3 + (walk == null ? 0 : Math.abs(w) * 0.07) - sit * 0.1 + bob; tilt.position.y = 0.5; tilt.rotation.set(pitch, 0, roll);
      eyes.forEach((e) => e.scale.set(1, blink ? 0.25 : 1.5, 0.7)); if (tail) tail.rotation.set(-0.7, 0, Math.sin((walk ?? wave ?? 0) * TAU) * 0.4);
      return clamp(k);
    },
  };
}
