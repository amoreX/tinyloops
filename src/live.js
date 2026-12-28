import * as THREE from 'three';
import { TAU, clamp, fract, inOut, lerp } from './core/math.js';
import { createLoop } from './index.js';
import { PLAY } from './play/index.js';

// How far you may swing the camera before a set shows its back.
const LIMIT = { caravan: 24, walkup: 42, clockwork: 48, reef: 32, falls: 55 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

/**
 * A loop you can touch. Characters can be picked up and thrown anywhere, and each place adds its own toys (src/play).
 * Nothing here runs during an export: every change is applied after the scene is posed and undone after it is drawn.
 */
export function createLive(canvas, recipe, { onSound, onTouch, onTry } = {}) {
  const loop = createLoop(canvas, recipe), { live, cam, world, kit, everyone, film } = loop, parts = film.parts ?? {}, ray = new THREE.Raycaster();
  const mouse = { x: 0, y: 0, on: 0, want: 0 }, view = { az: 0, el: 0, zoom: 1 }, lim = LIMIT[loop.place.id] ?? Infinity, U = film.frame.h / 17, center = V(...film.frame.center), fr = film.frame[loop.recipe.format] ?? film.frame, halfW = Math.max(fr.w, fr.h * loop.width / loop.height) / 2;
  let undo = [], repose = [], u = 0, T = 0, quake = 0; const v = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e0 = new THREE.Euler();
  const sfx = (name, o) => onSound?.(name, o), done = new Set(), did = (key) => { if (!done.has(key)) { done.add(key); onTry?.(key); } };
  const hold = (g) => { undo.push([g, g.position.clone(), g.quaternion.clone(), g.scale.clone(), g.visible]); return g; };
  const wpos = (g) => (bodies.get(g)?.p ?? g.getWorldPosition(V())).clone();

  // ---- particles --------------------------------------------------------------
  const pool = (geo, n) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), n), o = new THREE.Object3D(), a = []; m.frustumCulled = false; m.layers.set(1); m.raycast = () => {}; world.add(m); let at = 0; o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < n; i++) { m.setMatrixAt(i, o.matrix); m.setColorAt(i, kit.c.light); }
    return { add(p) { const i = at++ % n; a[i] = p; m.setColorAt(i, p.c); m.instanceColor.needsUpdate = true; }, step(dt) { for (let i = 0; i < n; i++) { const p = a[i]; if (!p) continue; p.t += dt; if (p.t >= p.life) { a[i] = null; o.scale.setScalar(0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); continue; } if (p.t < 0) continue; p.v.multiplyScalar(Math.exp(-p.drag * dt)); p.v.y -= p.g * dt; p.p.addScaledVector(p.v, dt); if (p.sway) p.p.x += Math.sin(p.t * 5 + i) * p.sway * dt; if (p.floor) { const y = p.floor(p.p.x, p.p.z); if (p.p.y < y && p.v.y < 0) { p.p.y = y; p.v.y *= -0.35; p.v.x *= 0.6; p.v.z *= 0.6; } } const k = p.t / p.life; o.position.copy(p.p); o.rotation.set(p.r + p.t * p.spin, p.r, p.t * p.spin * 0.8); o.scale.setScalar(p.size * (p.grow ? Math.sin(Math.min(1, k * 1.15 + 0.12) * Math.PI) : 1 - k * k)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; } }; };
  const bits = pool(new THREE.BoxGeometry(1, 1, 1), 300), dots = pool(new THREE.IcosahedronGeometry(0.62, 1), 300);
  /** Throw particles from a point. Sizes and speeds are in scene units, so every place looks right. */
  const burst = (p, color, { n = 18, up = 5, out = 2, g = 13, life = 0.95, size = 0.2, round = false, drag = 0, sway = 0, spread = 0, grow = false, floor = null, spin = 6, hdr = 1.35, dir = null, stagger = 0 } = {}) => {
    const cs = (Array.isArray(color) ? color : [color]).map((c) => kit.col(c).clone().multiplyScalar(hdr)); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = Math.sqrt(Math.random()), vel = V(Math.cos(a) * out * s, up * (0.45 + Math.random() * 0.65), Math.sin(a) * out * s).multiplyScalar(U); if (dir) vel.add(dir); (round ? dots : bits).add({ p: p.clone().add(V((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread * 0.4, (Math.random() - 0.5) * spread)), v: vel, t: -Math.random() * stagger, life: life * (0.7 + Math.random() * 0.5), size: size * U * (0.6 + Math.random() * 0.7), c: cs[i % cs.length], g: g * U, drag, sway: sway * U, grow, floor, spin: round ? 0 : spin, r: Math.random() * 6 }); }
  };

  // ---- glow, growth, elastic props ----------------------------------------------
  const glows = new Map(); const glow = (g, amt = 1.4, fade = 2.6) => { let s = glows.get(g); if (!s) { const ms = new Set(); g.traverse((m) => m.isMesh && m.material.color && ms.add(m.material)); glows.set(g, (s = { ms: [...ms], v: 0, fade })); } s.v = Math.max(s.v, amt); s.fade = fade; };
  const grows = []; const grow = (g, d = 0.7) => { grows.push({ g, t: 0, d, s: g.scale.clone() }); g.scale.setScalar(0.001); return g; };
  const elastics = new Map(); const elastic = (g, o = {}) => { let s = elastics.get(g); if (!s) elastics.set(g, (s = { off: V(), v: V(), to: null, sq: 0, sv: 0 })); return Object.assign(s, { k: 95, c: 4.5, max: 2.2 * U, ...o }); };
  const nudge = (g, vel = 9) => { const s = elastic(g); s.sv += vel; return s; };
  const pull = (g, o = {}) => ({ start() { const s = elastic(g, o); s.from = V(); sfx('creak'); }, drag(e) { const s = elastic(g, o); s.from.add(e.d); const l = s.from.length() || 1; s.to = s.from.clone().multiplyScalar((s.max * Math.tanh(l / s.max)) / l); o.onPull?.(s); }, drop() { const s = elastic(g, o); s.to = null; sfx('boing'); o.onDrop?.(s); } });

  // ---- bodies: things held, thrown, inflated, and brought home ------------------
  const bodies = new Map(), isActor = (g) => !!g.userData.actor;
  const body = (g, mode) => { let b = bodies.get(g); if (!b) { const p = g.getWorldPosition(V()); bodies.set(g, (b = { g, p, v: V(), t: 0, hits: 0, spin: 0, roll: 0, home: p.clone(), floor: p.y, squash: 0, size: g.getWorldScale(V()).y })); } b.mode = mode; b.t = 0; b.hits = 0; return b; };
  const launch = (g, vel, spin = 5) => { const b = body(g, 'fly'); b.v.copy(vel); b.spin = spin * (Math.random() < 0.5 ? -1 : 1); return b; };
  const balloon = (g) => { const b = body(g, 'balloon'); b.puff = 0; b.life = 3.4; sfx('inflate', { n: 2 }); return b; };
  const pop = (b) => { burst(b.p.clone().addScaledVector(UP, b.size), [kit.c.body, 'glow', 'light', 'hot'], { n: 34, out: 4, up: 4.5 }); sfx('pop'); b.mode = 'fly'; b.t = 0; b.v.set(0, 2 * U, 0); b.spin = 7; };
  const goHome = (b) => { b.mode = 'home'; b.t = 0; b.from = b.p.clone(); };
  function stepBody(b, dt) {
    b.t += dt; b.squash *= Math.exp(-9 * dt);
    if (b.mode === 'held') { const was = b.p.clone(); b.p.lerp(b.to, 1 - Math.exp(-20 * dt)); const f = play.floor?.(b.p.x, b.p.z, b.p.y); if (f != null && b.p.y < f) b.p.y = f; b.v.lerp(was.sub(b.p).multiplyScalar(-1 / Math.max(dt, 0.008)), 0.4).clampLength(0, 27 * U); b.roll = lerp(b.roll, clamp(-b.v.x * 0.07 / U, -1, 1), 0.2); return; }
    if (b.mode === 'balloon') { b.puff = Math.min(1, b.puff + dt * 2.2); b.v.lerp(V(Math.sin(T * 1.7 + b.floor) * 1.1 * U, 2.6 * U * b.puff, 0), 0.05); b.p.addScaledVector(b.v, dt); b.roll = Math.sin(T * 2.1) * 0.25; if (b.t > b.life) pop(b); return; }
    if (b.mode === 'fly') {
      const wall = halfW * 0.94; if (!play.up && Math.abs(b.p.x - center.x) > wall && (b.p.x - center.x) * b.v.x > 0) { b.v.x *= -0.6; b.spin *= -1; b.p.x = center.x + Math.sign(b.p.x - center.x) * wall; sfx('thud'); } b.v.z *= Math.exp(-0.8 * dt); const G = play.gravity?.(b.p) ?? V(0, -24 * U, 0); b.v.addScaledVector(G, dt).multiplyScalar(Math.exp(-(play.drag ?? 0.1) * dt)); b.p.addScaledVector(b.v, dt); b.roll += b.spin * dt;
      const s = play.solid ? play.solid(b.p, b) : ((f) => (f != null && b.p.y < f ? { n: UP, d: f - b.p.y } : null))(play.floor ? play.floor(b.p.x, b.p.z, b.p.y) : b.floor);
      if (s) { const n = s.n, hit = -b.v.dot(n); b.p.addScaledVector(n, s.d); if (hit > 0) { const r = play.land?.(b, hit); if (r === 'gone') { b.mode = 'gone'; b.t = 0; return; } if (r !== 'kept') { b.v.addScaledVector(n, hit * (1 + (isActor(b.g) ? 0.42 : 0.5))); b.v.multiplyScalar(0.8); } b.hits++; b.squash = clamp(hit / (14 * U)); b.spin *= 0.5; if (hit > 2 * U) { sfx('thud'); burst(b.p, 'light', { n: 7, up: 1.4, out: 2.2, g: 5, life: 0.45, size: 0.16, round: true }); } if (b.hits > 2 || hit < 1.6 * U) { b.mode = 'rest'; b.t = 0; b.spin = 0; } } }
      if (b.t > 3.4 || b.p.y < center.y - film.frame.h * 1.1) goHome(b); return;
    }
    if (b.mode === 'rest') { b.roll *= Math.exp(-14 * dt); if (b.t > (isActor(b.g) ? 0.35 : 0.9)) goHome(b); }
    else if (b.mode === 'gone' && b.t > 0.7) { b.mode = 'grow'; b.t = 0; sfx('grab'); }
    else if (b.mode === 'grow' && b.t > 0.45) bodies.delete(b.g);
    else if (b.mode === 'home') { b.roll *= Math.exp(-6 * dt); if (b.t > 0.7) { bodies.delete(b.g); nudge(b.g, 7); } }
  }
  function poseBody(b) {
    const g = b.g, a = g.userData.actor; g.getWorldPosition(b.home); hold(g); const P = g.parent; g.visible = b.mode !== 'gone';
    if (b.mode === 'grow') { const k = b.t / 0.45; g.scale.multiplyScalar(Math.max(0.001, k * (1 + 0.5 * Math.sin(k * Math.PI)))); return; }
    const k = b.mode === 'home' ? inOut(clamp(b.t / 0.7)) : 0; if (b.mode === 'home') { b.p.lerpVectors(b.from, b.home, k); b.p.addScaledVector(play.up?.(b.p) ?? UP, 4 * k * (1 - k) * Math.min(2.6 * U, 0.8 * U + b.from.distanceTo(b.home) * 0.25)); }
    g.position.copy(P.worldToLocal(b.p.clone())); P.getWorldQuaternion(q0).invert(); const was = g.quaternion.clone();
    if (a) { q1.setFromUnitVectors(UP, play.up?.(b.p) ?? UP); const face = Math.atan2(cam.position.x - b.p.x, cam.position.z - b.p.z); g.quaternion.copy(q0).multiply(q1).multiply(new THREE.Quaternion().setFromAxisAngle(UP, face * 0.8)).slerp(was, k); }
    else { e0.set(b.roll * 0.7, 0, b.roll); g.quaternion.copy(was).multiply(q1.setFromEuler(e0)); }
    if (a) { const st = b.mode; pose(a, st === 'balloon' ? { inflate: b.puff * (1 + Math.sin(T * 9) * 0.05), roll: b.roll, arms: 1 } : st === 'held' ? { arms: 1, squash: -0.25, roll: b.roll, walk: T * 2.4 } : st === 'rest' ? { squash: b.squash * 1.4, arms: 0.3, roll: b.roll } : st === 'home' ? { arms: 1 - k, squash: -0.3 * Math.sin(k * Math.PI), roll: b.roll } : { arms: 1, roll: b.roll, squash: b.squash }); }
    else if (b.squash > 0.02) { g.scale.x *= 1 + b.squash * 0.25; g.scale.y *= 1 - b.squash * 0.25; }
  }
  const pose = (a, p) => { repose.push([a, a.posed]); a.set(p); };
  /** Where to hold something so it hangs just above whatever ground is under the cursor (places with `deep` set). */
  const hangAt = (grip) => { if (!play.deep) return null; ray.setFromCamera(mouse, cam); const { origin: o, direction: d } = ray.ray, mid = center.clone().sub(o).dot(d), far = film.frame.h * 0.95, q = V(), lift = 1.5 * U; for (let t = Math.max(0.5, mid - far); t < mid + far; t += 0.2 * U) { q.copy(o).addScaledVector(d, t).sub(grip); const f = play.floor(q.x, q.z, q.y); if (f != null && q.y - f < lift) return q; } return null; };
  const carry = (g) => ({ start(hit) { const b = body(g, 'held'); b.to = b.p.clone(); b.grip = isActor(g) ? UP.clone().multiplyScalar(0.62 * b.size) : hit.point.clone().sub(b.p); sfx('grab'); play.lift?.(g); }, drag(e) { const b = bodies.get(g) ?? body(g, 'held'); b.mode = 'held'; b.to = hangAt(b.grip) ?? e.p.clone().sub(b.grip); }, drop() { const b = bodies.get(g); if (!b) return; b.mode = 'fly'; b.t = 0; b.hits = 0; if (play.deep) { const w = cam.getWorldDirection(V()); b.v.addScaledVector(w, -0.75 * b.v.dot(w)); } b.spin = clamp(-b.v.x * 0.55 / U, -11, 11); const s = b.v.length(); if (s > 5 * U) { sfx('throw'); did('throw'); } } });

  // ---- time: scenes can be cranked, sped up and skipped through ------------------
  const clock = { base: 1, boost: 0, vel: 0, held: false, scrub: 0, skip: 0, rate: 1 };

  const pokes = new Map(); const hop = (g, h = 1.3) => { const b = bodies.get(g); if (b?.mode === 'balloon') { pop(b); return; } if (b) return; pokes.set(g, { t: T, d: 0.95, h: h * Math.max(0.6, g.scale.y), dir: Math.random() < 0.5 ? -1 : 1 }); burst(wpos(g).addScaledVector(UP, 0.8 * g.getWorldScale(V()).y), [kit.c.body, 'glow', 'light', 'hot']); sfx('hop'); };

  // ---- toys and picking ----------------------------------------------------------
  const toys = new Map(), zones = []; const toy = (t, def) => { (Array.isArray(t) ? t : [t]).forEach((g) => toys.set(g, def)); return def; }, zone = (def) => { zones.push(def); return def; };
  const project = (p) => p.clone().project(cam), asp = loop.width / loop.height;
  const actorAt = (x, y) => { let best = null, bd = 1; for (const g of everyone) { if (!g.visible && !bodies.has(g)) continue; const s = g.getWorldScale(V()).y, p = wpos(g).addScaledVector(play.up?.(wpos(g)) ?? UP, 0.5 * s), c = project(p), e = project(V(0, s, 0).applyQuaternion(cam.quaternion).add(p)), fat = bodies.get(g)?.mode === 'balloon' ? 1.6 : 0.72, rad = Math.max(0.045, Math.abs(e.y - c.y) * fat), d = Math.hypot((c.x - x) * asp, c.y - y) / rad; if (d < bd) { bd = d; best = g; } } return best; };
  const find = (kind) => { const out = []; world.traverse((g) => g.userData.kind === kind && out.push(g)); return out; };
  const radius = (g) => { const b = new THREE.Box3().setFromObject(g); return b.getSize(V()).length() / 2; };
  function pick(x, y, hover) {
    const chain = []; ray.setFromCamera({ x, y }, cam); ray.layers.enable(1);
    // a zone marked `first` wins even over a character standing in front of it (the crater, the marshmallow, the dial)
    for (const z of zones) if (z.first && z.sphere) { const s = z.sphere(), p = ray.ray.intersectSphere(new THREE.Sphere(s.c, s.r), V()); if (p) return { hit: { point: p }, chain: [z] }; }
    const g = actorAt(x, y); if (g) { const h = { point: wpos(g).addScaledVector(UP, 0.5 * g.getWorldScale(V()).y), actor: g }; return { hit: h, chain: [play.actorToy ?? { ...carry(g), tap: () => (play.tapActor ? play.tapActor(g) : hop(g)), g }] }; }
    const list = []; world.traverseVisible((m) => { if (!m.isMesh || m.userData.sky || m.material.transparent) return; if (m.isInstancedMesh) { if (!toys.has(m)) return; m.boundingSphere = null; } list.push(m); }); const hit = ray.intersectObjects(list, false)[0] ?? null;
    if (hit) for (let m = hit.object; m && m !== world; m = m.parent) if (toys.has(m)) chain.push(toys.get(m));
    if (hit && !chain.length && !hover) { const p = prop(hit.object); if (p) chain.push(p); }
    for (const z of zones) { if (z.sphere) { const s = z.sphere(), p = ray.ray.intersectSphere(new THREE.Sphere(s.c, s.r), V()); if (p && (!hit || !z.behind || p.distanceTo(cam.position) < hit.distance)) z.first ? chain.unshift(z) : chain.push(z); } else if (z.screen && !chain.length && !hit && z.screen(x, y)) chain.push(z); }
    return { hit: hit ?? (chain.length ? { point: ray.ray.at(cam.position.distanceTo(center), V()) } : null), chain };
  }
  /** Any small prop without a toy of its own can still be tugged; loose rocks can be thrown. */
  function prop(m) {
    if (play.plain) return null; let g = m; for (let p = m; p && p !== world; p = p.parent) if (p.userData.kind) { g = p; break; } if (g === m && m.parent !== world && m.parent?.isGroup && m.parent.children.length < 40 && !m.parent.userData.fixed) g = m.parent;
    const s = radius(g); if (s > film.frame.h * 0.24) return null; if (g.userData.kind === 'rock' && s < film.frame.h * 0.11) return { ...carry(g), tap: () => { nudge(g); burst(wpos(g), 'stone', { n: 10 }); sfx('thud'); } };
    return { ...pull(g), tap: (h) => { nudge(g); burst(h.point, m.material.color ?? 'light', { n: 10 }); sfx('creak'); } };
  }

  // ---- what every place shares --------------------------------------------------
  const L = { THREE, V, UP, U, loop, film, parts, kit, live, world, cam, everyone, bodies, clock, center, view, mouse, toy, zone, find, hold, pose, glow, grow, nudge, elastic, pull, carry, launch, balloon, pop, body, goHome, hop, burst, sfx, did, wpos, radius, project, asp, clamp, lerp, get u() { return u; }, get T() { return T; }, shake: (a) => (quake = Math.max(quake, a)),
    /** Screen-space turn of a drag about a point, in radians, counter-clockwise. */
    twist(e, c) { const o = project(c), ax = (e.px - o.x) * asp, ay = e.py - o.y, bx = (e.x - o.x) * asp, by = e.y - o.y, m = Math.max(ax * ax + ay * ay, 0.03); return clamp((ax * (by - ay) - ay * (bx - ax)) / m, -0.8, 0.8); },
    /** Where the cursor's line of sight meets a plane. */
    onPlane(n, p, x = mouse.x, y = mouse.y) { ray.setFromCamera({ x, y }, cam); return ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, p), V()); },
    cursor: () => (mouse.on > 0.3 ? L.onPlane(cam.getWorldDirection(V()), center) : null) };
  let play = {}; play = PLAY[loop.place.id]?.(L) ?? {}; const tries = play.tries ?? [];
  if (!play.plain) {
    let shower = 0; find('cloud').forEach((g) => toys.has(g) || toy(g, { ...pull(g), g, tap: () => { nudge(g, 6); shower++; burst(wpos(g), ['water', 'foam'], { n: 26, up: -2, out: 0.5, g: 9, life: 1.1, size: 0.13, spread: 2.2 * g.scale.x, stagger: 0.5, dir: play.gravity ? play.gravity(wpos(g)).multiplyScalar(0.2) : null }); sfx('drip'); } }));
    [...find('pine'), ...find('tree')].forEach((g) => { if (toys.has(g)) return; const m = g.children[g.children.length - 1].material, tap = () => { nudge(g, 10); burst(wpos(g).addScaledVector(play.up?.(wpos(g)) ?? UP, g.getWorldScale(V()).y * 1.5), m.color, { n: 14, up: 2.5, out: 1.8, g: 4, drag: 1.5, sway: 1.4, life: 1.3, size: 0.17 }); sfx(play.snowy ? 'snow' : 'rustle'); }; toy(g, play.fixed ? { tap, g } : { ...pull(g), tap, g }); });
    find('house').forEach((g) => { if (toys.has(g)) return; toy(g, { g, tap: () => { nudge(g, 7); glow(g, 0.9); burst(wpos(g).addScaledVector(play.up?.(wpos(g)) ?? UP, g.getWorldScale(V()).y * 1.9), 'light', { n: 9, up: 2, out: 0.5, g: -1.5, drag: 1, life: 1.2, size: 0.3, round: true, grow: true, stagger: 0.4 }); sfx('bell'); } }); });
    kit.waters.forEach((w) => { const R = w.mesh.material.uniforms.uTap.value, age = R.map(() => 9); let i = 0, far = 0; const drop = (p, s = 1) => { const j = i++ % 8; R[j].set(p.x, p.z, 0, s); age[j] = 0; }; L.ripple = drop; L.stepWater = (dt) => R.forEach((r, j) => { age[j] += dt; r.z = age[j] < 1.5 ? age[j] / 1.5 : -1; });
      toy(w.mesh, { tap: (h) => { drop(h.point); burst(h.point, 'foam', { n: 16, up: 5, out: 1.4, size: 0.15 }); sfx('splash'); }, start: () => (far = 9), drag: () => { const p = L.onPlane(UP, V(0, w.y, 0)); if (!p) return; far += 1; if (far > 4) { far = 0; drop(p, 0.6); burst(p, 'foam', { n: 4, up: 3, out: 0.8, size: 0.12 }); sfx('drip'); } } }); });
  }

  // ---- drawing hooks --------------------------------------------------------------
  live.before = (at) => {
    u = at; undo = []; repose = []; cam.updateMatrixWorld();
    everyone.forEach((g) => { if (mouse.on < 0.02 || !g.visible || bodies.has(g)) return; const c = g.getWorldPosition(v).project(cam); hold(g); g.rotation.y += clamp((mouse.x - c.x) * 1.3, -0.75, 0.75) * mouse.on; });
    play.pose?.(u);
    for (const [g, s] of elastics) { hold(g); if (s.off.lengthSq() > 1e-6) g.position.copy(g.parent.worldToLocal(g.getWorldPosition(V()).add(s.off))); g.rotation.z -= clamp(s.off.x * 0.12 / U, -0.5, 0.5); const q = clamp(s.sq, -0.5, 0.5); g.scale.x *= 1 + q * 0.5; g.scale.y *= 1 - q; g.scale.z *= 1 + q * 0.5; }
    for (const [g, p] of pokes) { const k = (T - p.t) / p.d; if (k >= 1 || bodies.has(g)) { pokes.delete(g); continue; } hold(g); const j = Math.min(1, k * 1.25), q = Math.sin(k * TAU * 2.5) * Math.exp(-k * 5) * 0.4; g.position.addScaledVector(play.up && g.parent === world ? play.up(g.position) : UP, 4 * j * (1 - j) * p.h); g.rotation.y += TAU * p.dir * (1 - (1 - j) ** 3); g.scale.set(g.scale.x * (1 + q), g.scale.y * (1 - q), g.scale.z * (1 + q)); }
    for (const b of bodies.values()) poseBody(b);
    for (const [, s] of glows) if (s.v > 0.01) for (const m of s.ms) { const c = m.color.clone(), e = m.emissive?.clone(), i = m.emissiveIntensity; repose.push([{ set() { m.color.copy(c); if (e) { m.emissive.copy(e); m.emissiveIntensity = i; } } }, null]); if (e) { if (e.r + e.g + e.b < 0.01) { m.emissive.copy(c); m.emissiveIntensity = s.v; } else m.emissiveIntensity = i + s.v; } else m.color.multiplyScalar(1 + s.v * 0.6); }
  };
  live.after = () => { for (const [a, p] of repose.reverse()) a.set(p); for (const [g, p, q, s, vis] of undo.reverse()) { g.position.copy(p); g.quaternion.copy(q); g.scale.copy(s); g.visible = vis; } undo = []; repose = []; };

  /** Advance everything that isn't on the loop, and return the new loop time. */
  function step(at, dt, playing) {
    dt = clamp(dt, 0.001, 0.05); T += dt; mouse.on += (mouse.want - mouse.on) * (1 - Math.exp(-8 * dt)); const c = clock, S = loop.recipe.seconds; let du;
    if (c.held) { du = c.scrub; c.vel = lerp(c.vel, c.scrub / dt, 0.3); c.scrub = 0; } else { du = (playing ? (dt * (c.base + c.boost)) / S : 0) + c.vel * dt; c.vel *= Math.exp(-1.7 * dt); if (Math.abs(c.vel) < 0.004) c.vel = 0; c.boost *= Math.exp(-0.9 * dt); if (Math.abs(c.boost) < 0.03) c.boost = 0; if (c.skip) { const s = Math.sign(c.skip) * Math.min(Math.abs(c.skip), dt * 0.32); c.skip -= s; du += s; } } c.rate = (du / dt) * S;
    play.step?.(dt, at); L.stepWater?.(dt); for (const b of [...bodies.values()]) stepBody(b, dt);
    for (const [g, s] of elastics) { if (s.to) { s.v.copy(s.to).sub(s.off).multiplyScalar(18); s.off.addScaledVector(s.v, dt); } else { s.v.addScaledVector(s.off, -s.k * dt).multiplyScalar(Math.exp(-s.c * dt)); s.off.addScaledVector(s.v, dt); } s.sv += -260 * s.sq * dt; s.sv *= Math.exp(-7 * dt); s.sq += s.sv * dt; if (!s.to && s.off.lengthSq() + s.v.lengthSq() + Math.abs(s.sv) + Math.abs(s.sq) < 1e-3) elastics.delete(g); }
    for (const [g, s] of glows) { s.v *= Math.exp(-s.fade * dt); if (s.v < 0.01) glows.delete(g); } for (let i = grows.length - 1; i >= 0; i--) { const o = grows[i]; o.t += dt; const k = clamp(o.t / o.d), z = k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(k * 11); o.g.scale.copy(o.s).multiplyScalar(Math.max(0.001, z)); if (k >= 1) grows.splice(i, 1); }
    bits.step(dt); dots.step(dt); quake *= Math.exp(-2.6 * dt); return fract(at + du);
  }

  // ---- pointer --------------------------------------------------------------------
  const ac = new AbortController(), on = (t, f, q = {}) => canvas.addEventListener(t, f, { signal: ac.signal, ...q }), at = (e) => { const b = canvas.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2]; }, ptr = new Map(); let act = null, moved = 0, pinch = 0, over = null, hot = 0;
  const first = (chain, k) => chain.find((t) => t[k]);
  function down(x, y) { const pk = pick(x, y); act = { ...pk, x, y, plane: null, d: V(), last: null, using: null }; first(pk.chain, 'press')?.press(pk.hit); }
  function begin() { const t = first(act.chain, 'drag'); if (!t || !act.hit) return false; act.using = t; act.plane = new THREE.Plane().setFromNormalAndCoplanarPoint(cam.getWorldDirection(V()), act.hit.point); act.last = act.hit.point.clone(); t.start?.(act.hit); return true; }
  function dragTo(x, y) { ray.setFromCamera({ x, y }, cam); const p = ray.ray.intersectPlane(act.plane, V()) ?? act.last; act.using.drag({ p, d: p.clone().sub(act.last), x, y, px: act.x, py: act.y, hit: act.hit }); act.last = p; act.x = x; act.y = y; }
  function release(x, y, cancel) { const a = act; act = null; if (!a) return null; first(a.chain, 'press')?.release?.(); if (a.using) { a.using.drop?.(); return 'drag'; } if (cancel) return null; const t = first(a.chain, 'tap'); if (t) { t.tap(a.hit); return 'tap'; } if (a.hit && play.tap) return play.tap(a.hit) === false ? null : 'tap'; if (!a.hit && play.miss) { play.miss(x, y); return 'tap'; } if (a.hit) { burst(a.hit.point, a.hit.object.material.color ?? 'light', { n: 10, up: 3 }); sfx('drip'); return 'tap'; } return null; }
  function hover(x, y) { const pk = pick(x, y, true), t = pk.chain[0]; canvas.style.cursor = first(pk.chain, 'drag') ? 'grab' : t && (t.tap || t.press) ? 'pointer' : ''; if (t !== over) { over = t; t?.enter?.(pk.hit); } }
  on('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; [mouse.x, mouse.y] = at(e); mouse.want = 1; if (ptr.size > 1) { moved = 99; if (act?.using) act.using.drop?.(); act = null; return; } moved = 0; down(mouse.x, mouse.y); onTouch?.(); });
  on('pointermove', (e) => { [mouse.x, mouse.y] = at(e); mouse.want = 1; const p = ptr.get(e.pointerId); if (!p) { hot = 1; return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.zoom = clamp(view.zoom * d / pinch, 0.7, 4); pinch = d; return; }
    const before = moved; moved += Math.abs(dx) + Math.abs(dy); if (moved <= 5 || !act) return; if (before <= 5 && !begin()) act.orbit = !first(act.chain, 'press'); canvas.style.cursor = 'grabbing';
    if (act.using) dragTo(mouse.x, mouse.y); else if (act.orbit) { view.az = clamp(view.az - dx * 0.35, -lim, lim); view.el = clamp(view.el + dy * 0.25, -25, 55); } });
  const up = (e) => { if (!ptr.delete(e.pointerId)) return; release(...at(e), e.type !== 'pointerup' || moved > 5); hot = 1; if (e.pointerType === 'touch') mouse.want = 0; }; on('pointerup', up); on('pointercancel', up); on('pointerleave', () => { mouse.want = 0; over = null; });
  on('wheel', (e) => { e.preventDefault(); view.zoom = clamp(view.zoom * Math.exp(-e.deltaY * 0.0016), 0.7, 4); onTouch?.(); }, { passive: false });
  on('dblclick', () => { if (!act && !hit2()) self.resetView(); }); const hit2 = () => pick(mouse.x, mouse.y).chain.length > 0;

  const self = {
    loop, L, view, everyone, tries, done, clock, bodies, pick, step, press: down, begin, dragTo, release, hop, resetView() { view.az = ((((view.az + 180) % 360) + 360) % 360) - 180; live.az = view.az; Object.assign(view, { az: 0, el: 0, zoom: 1 }); },
    draw(t) { live.az += (view.az - live.az) * 0.18; live.el += (view.el - live.el) * 0.18; live.zoom += (view.zoom - live.zoom) * 0.18; if (hot && !ptr.size) { hot = 0; hover(mouse.x, mouse.y); } const j = quake > 0.01 ? [Math.sin(T * 71) * quake, Math.sin(T * 93 + 1) * quake] : [0, 0]; live.az += j[0]; live.el += j[1]; loop.draw(t); live.az -= j[0]; live.el -= j[1]; },
    dispose() { ac.abort(); loop.dispose(); },
  };
  return self;
}
