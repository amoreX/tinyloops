import { TAU, clamp, fract, lerp, smooth } from '../core/math.js';

/*
 * What you can do in each place. Every function gets the play kit `L` from src/live.js and returns:
 *   tries        [[key, text], ...] shown beside the scene and ticked off by L.did(key)
 *   floor / solid / gravity / up / land   how thrown things behave here
 *   step(dt, u)  runs before each frame; pose(u) runs once the scene is posed and is undone after drawing
 */
export const PLAY = {
  falls(L) {
    const { parts, kit } = L, caps = L.find('mushroom').sort((a, b) => b.scale.x - a.scale.x), rung = new Set(), pod = L.V(4.7, 2.4, 2.4);
    const ring = (g, i) => { L.nudge(g, 6); L.glow(g, 1.3); L.sfx('chime', { n: i }); L.burst(L.wpos(g).addScaledVector(L.UP, g.scale.x * 1.3), ['light', 'glow'], { n: 5, up: 2, out: 1, g: 2, life: 0.8, size: 0.13 }); rung.add(g); if (rung.size > 3) L.did('chime'); }; let lx = null, ly = 0; const inside = new Set();
    caps.forEach((g, i) => L.toy(g, { g, tap: () => ring(g, i) }));
    const puff = () => { L.glow(parts.pod, 2.5, 1.4); L.nudge(parts.pod, 14); L.burst(pod, ['light', 'leaf'], { n: 60, up: 4, out: 3.4, g: -1, drag: 1.3, sway: 1.5, life: 1.9, size: 0.2, stagger: 0.3 }); L.sfx('puff'); L.everyone.forEach((g, i) => i && L.bodies.get(g)?.mode !== 'balloon' && L.balloon(g)); L.did('puff'); };
    L.toy(parts.pod, { g: parts.pod, tap: puff });
    const flies = Array.from({ length: 22 }, (_, i) => ({ p: L.V((i % 7) * 3 - 9, 4 + i * 0.4, 3), v: L.V(), s: i })); const mesh = new L.THREE.InstancedMesh(kit.bit(0.13), kit.lit('glow', 2.2), 22), o = new L.THREE.Object3D(); mesh.frustumCulled = false; mesh.layers.set(1); mesh.raycast = () => {}; L.world.add(mesh);
    return {
      tries: [['chime', 'Play the mushrooms by brushing over them'], ['puff', 'Click the seed pod by the pool'], ['splash', 'Pick someone up and drop them in the water']],
      deep: true, floor: (x, z) => Math.max(parts.hill(x, z), -0.4),
      land(b) { if (parts.hill(b.p.x, b.p.z) > -0.2) return; L.ripple(b.p, 1.4); L.burst(b.p, 'foam', { n: 34, up: 7, out: 2.4, size: 0.17 }); L.sfx('splash'); L.did('splash'); return 'gone'; },
      tapActor: (g) => (L.bodies.get(g)?.mode === 'balloon' ? L.pop(L.bodies.get(g)) : L.bodies.has(g) ? 0 : L.balloon(g)),
      step(dt) {
        // brushing: test the whole path the cursor took since the last frame, so quick sweeps still ring every cap
        const { x, y, on } = L.mouse; if (on > 0.2 && lx != null) caps.forEach((g, i) => { const s = g.scale.x, p = L.project(L.V(0, 1.2, 0).applyMatrix4(g.matrixWorld)), r = Math.max(0.028, s * 0.052), dx = (x - lx) * L.asp, dy = y - ly, k = clamp((((p.x - lx) * L.asp) * dx + (p.y - ly) * dy) / (dx * dx + dy * dy || 1)), d = Math.hypot((p.x - lx) * L.asp - dx * k, p.y - ly - dy * k); if (d < r) { if (!inside.has(g)) { inside.add(g); ring(g, i); } } else if (d > r * 1.3) inside.delete(g); }); lx = x; ly = y;
        const c = L.cursor(); flies.forEach((f) => { const a = L.T * (1.3 + (f.s % 5) * 0.2) + f.s * 1.7; if (c) f.v.add(c.clone().add(L.V(Math.cos(a) * (0.8 + f.s * 0.09), Math.sin(a * 1.3) * (0.7 + f.s * 0.06), 1.5)).sub(f.p).multiplyScalar(9 * dt)); f.v.multiplyScalar(Math.exp(-3.2 * dt)); f.p.addScaledVector(f.v, dt); o.position.copy(f.p); o.scale.setScalar(L.mouse.on * (0.6 + 0.4 * Math.sin(a * 3))); o.updateMatrix(); mesh.setMatrixAt(f.s, o.matrix); }); mesh.instanceMatrix.needsUpdate = true; },
    };
  },

  lighthouse(L) {
    const { parts: P, live } = L, rings = []; let aim = null, tilt = 0, wh = null, scare = 0, dead = 0;
    live.sea = (x, z) => { let s = 0; for (const r of rings) { const d = Math.hypot(x - r.x, z - r.z), w = d - r.t * 5.5; s += r.a * Math.cos(w * 2.1) * Math.exp(-w * w * 0.45) * Math.max(0, 1 - r.t / 1.9); } return s; };
    const wave = (p, a = 0.7) => { rings.push({ x: p.x, z: p.z, t: 0, a }); if (rings.length > 4) rings.shift(); };
    const call = (p) => { const r = Math.hypot(p.x, p.z), k = clamp(r, 5, 7.6) / (r || 1); wh = { x: p.x * k, z: p.z * k, t: 0, blew: false }; wave(p, 0.4); L.sfx('rumble'); };
    const swim = { tap(h) { L.burst(h.point, 'foam', { n: 20, up: 5, out: 1.8, size: 0.18 }); wave(h.point); L.sfx('splash'); if (!wh && !P.storyWhale(L.u)) call(h.point); } }; L.toy([P.sea, P.side], swim);
    L.toy(P.tower, { tap() { L.sfx('horn'); L.shake(0.5); scare = 1; P.tower.forEach((m) => L.glow(m, 0.8, 1.6)); L.burst(L.V(...P.lamp), 'glow', { n: 26, up: 3, out: 5, g: 3, life: 1, size: 0.2 }); L.did('horn'); } });
    return {
      tries: [['aim', 'Point at the sea to steer the light'], ['whale', 'Click the water to call the whale'], ['horn', 'Sound the foghorn on the lighthouse']],
      deep: true, floor: (x, z) => (Math.hypot(x, z) > P.R ? null : Math.hypot(x / 1.2, z) < 2.4 ? 1.5 : P.seaAt(x, z, L.u)),
      land(b) { if (Math.hypot(b.p.x / 1.2, b.p.z) < 2.6) return; L.burst(b.p, 'foam', { n: 34, up: 7, out: 2.6, size: 0.2 }); wave(b.p, 0.9); L.sfx('splash'); if (!wh) call(b.p); return 'gone'; },
      step(dt) { rings.forEach((r) => (r.t += dt)); while (rings[0]?.t > 1.9) rings.shift(); scare *= Math.exp(-0.9 * dt); const p = L.mouse.on > 0.3 ? L.onPlane(L.UP, L.V(0, 0.3, 0)) : null, near = p && Math.hypot(p.x, p.z) < 16; if (near) { const a = Math.atan2(-(p.z - P.lamp[2]), p.x - P.lamp[0]); if (aim == null) aim = { a: P.beams.rotation.y, k: 0 }; let d = ((a - aim.a + Math.PI) % TAU + TAU) % TAU - Math.PI; if (Math.abs(d) > Math.PI / 2 && aim.k < 0.2) aim.a += Math.PI, (d = ((a - aim.a + Math.PI) % TAU + TAU) % TAU - Math.PI); aim.a += d * (1 - Math.exp(-7 * dt)); tilt = lerp(tilt, Math.atan2(P.lamp[1] - 0.6, Math.max(3, Math.hypot(p.x, p.z))), 0.1); dead += dt; if (dead > 1.2) L.did('aim'); } if (aim) { aim.k = clamp(aim.k + (near ? dt * 3 : -dt * 0.8)); if (!aim.k) aim = null; }
        if (wh) { wh.t += dt; if (wh.t > 0.75 && !wh.blew) { wh.blew = true; wave(L.V(wh.x, 0, wh.z), 1); L.shake(0.5); L.sfx('splash'); L.burst(L.V(wh.x, 1.2, wh.z), 'foam', { n: 90, up: 11, out: 1.5, size: 0.2, stagger: 0.7, life: 1.3 }); L.did('whale'); } if (wh.t > 2.8) wh = null; } },
      pose(u) { const b = L.hold(P.beams); if (aim) { const s = b.rotation.y, d = ((aim.a - s + Math.PI) % TAU + TAU) % TAU - Math.PI, k = smooth(0, 1, aim.k); b.rotation.set(0, s + d * k, -tilt * k * 0.85, 'YZX'); }
        P.gulls.forEach(({ q, i }) => { L.hold(q); q.position.multiplyScalar(1 + scare * 1.1); q.position.y += scare * (1 + i); });
        if (wh) { const w = L.hold(P.whale), t = wh.t, y = lerp(-3.4, 0.7, smooth(0, 0.75, t)) - 4.2 * smooth(1.8, 2.8, t); w.visible = true; w.position.set(wh.x, y, wh.z); w.rotation.set(0, 0.35 + (wh.x < 0 ? Math.PI : 0), 0.5 * smooth(0.2, 0.7, t) - 0.9 * smooth(1.1, 2.4, t)); L.hold(P.tail).rotation.z = 0.3 + Math.sin(t * 7) * 0.5; } },
    };
  },

  snowglobe(L) {
    const { parts: P, live } = L, off = L.V(), vel = L.V(); let to = null, e = 0, train = 0, dark = 0, night = 0, head = 0, hv = 0, tilt = 0;
    const shake = { start() { to = off.clone(); L.sfx('snow'); }, drag(d) { to.add(d.d); to.clampLength(0, 2.1); }, drop() { to = null; } }; L.toy(P.globe, shake); L.zone({ ...shake, sphere: () => ({ c: L.V(0, 2, 0).add(off), r: 6.05 }), tap: () => { vel.x += (Math.random() < 0.5 ? -1 : 1) * 16; L.sfx('snow'); } });
    P.cars.forEach((c) => L.toy(c, { tap() { train += 5; L.sfx('whistle'); L.burst(L.wpos(P.eng).add(L.V(0, 1.2, 0)), 'light', { n: 24, up: 4, out: 1, g: -1, drag: 1, life: 1.3, size: 0.34, round: true, grow: true, stagger: 0.4 }); L.did('train'); } }));
    L.toy(P.house, { g: P.house, tap() { dark = 1 - dark; L.nudge(P.house, 6); L.sfx('click'); L.did('lamp'); } });
    L.toy(P.man, { tap() { hv = 7; L.nudge(P.man, 8); L.sfx('boing'); L.burst(L.wpos(P.man), 'light', { n: 12, up: 3, out: 1.5, round: true, size: 0.14 }); } });
    return {
      tries: [['shake', 'Grab the globe and shake it hard'], ['train', 'Click the train to speed it up'], ['lamp', 'Switch the cabin light off']], snowy: true, fixed: true, plain: false,
      floor: () => -0.6,
      step(dt) { const was = vel.clone(); if (to) { vel.lerp(to.clone().sub(off).multiplyScalar(16), 1 - Math.exp(-22 * dt)); } else vel.addScaledVector(off, -120 * dt).multiplyScalar(Math.exp(-5 * dt)); off.addScaledVector(vel, dt); const a = was.sub(vel).length(); e = Math.min(1.6, e + a * 0.012) * Math.exp(-0.55 * dt); if (a > 5) L.sfx('snow', { every: 0.13 }); if (e > 1.1) L.did('shake'); tilt = lerp(tilt, clamp(-vel.x * 0.014 - off.x * 0.04, -0.5, 0.5), 0.25); live.storm = lerp(live.storm, clamp(e * 1.25), 0.12); live.churn += e * dt * 5; live.swirl += (e * 2.2 + Math.abs(vel.x) * 0.05) * dt; train *= Math.exp(-0.8 * dt); live.train += train * dt; if (train > 2.5) L.burst(L.wpos(P.eng).add(L.V(0, 1.1, 0)), 'light', { n: 1, up: 2, out: 0.4, g: -1, life: 0.9, size: 0.3, round: true, grow: true }); hv -= 16 * dt; head = Math.max(0, head + hv * dt); if (!head) hv = 0; night = lerp(night, dark, 0.12); },
      pose() { const g = L.hold(P.globe); g.position.add(off); g.rotation.z += tilt; L.hold(P.head).position.y += head; P.lamp.intensity = 8 * (1 - night); const w = P.house.children[P.house.children.length - 1].material; w.color.copy(L.kit.c.glow).multiplyScalar(lerp(1.5, 0.12, night)); if (e > 0.5) L.everyone.forEach((a, i) => !L.bodies.has(a) && L.pose(a.userData.actor, { arms: 1, roll: Math.sin(L.T * 17 + i) * 0.3 * e, squash: 0.2 })); },
    };
  },

  walkup(L) {
    const { parts: P, live, kit } = L, N = P.rooms.length, want = Array(N).fill(1), let5 = Array(5).fill(1), poked = Array(N).fill(-9); live.rooms = Array(N).fill(1); live.letters = Array(5).fill(1); const seen = new Set(); let channel = -1, wet = 0;
    P.letters.forEach((g, i) => L.toy(g, { tap() { let5[i] = 1 - let5[i]; L.sfx('click'); L.burst(L.V(-0.86 + i * 0.44, 11.6, -0.3), 'hot', { n: 8, up: 2, out: 1.4, size: 0.12 }); L.did('sign'); } }));
    const FX = [(p) => L.burst(p, ['foam', 'light'], { n: 22, up: 2, out: 1.4, g: -2, drag: 1, life: 1.5, size: 0.18, round: true, grow: true, stagger: 0.5 }), (p) => L.burst(p, ['hot', 'glow'], { n: 22, up: 4, out: 0.7, g: 0, life: 0.7, size: 0.18, stagger: 0.2 }), (p) => L.burst(p, 'foam', { n: 26, up: 1.6, out: 1.2, g: -2.4, drag: 0.8, life: 1.7, size: 0.2, round: true, grow: true, stagger: 0.6 }), (p) => L.burst(p, ['foam', 'glow', 'hot', 'leaf2'], { n: 24, up: 5, out: 2, size: 0.15 }), (p) => L.burst(p, ['leaf', 'leaf2'], { n: 24, up: 3, out: 1.6, g: 4, sway: 1, life: 1.2, size: 0.16 }), (p) => L.burst(p, 'light', { n: 9, up: 1, out: 0.6, g: -1.6, life: 1.4, size: 0.2, stagger: 0.7 }), () => (channel = (channel + 1) % 4), (p) => L.burst(p, ['glow', 'light'], { n: 14, up: 3, out: 1.6, size: 0.14 })], SND = ['bubble', 'sizzle', 'bubble', 'coin', 'rustle', 'creak', 'click', 'tick'];
    return {
      plain: true, tries: [['lights', 'Click the rooms to switch their lights'], ['rain', 'Hold the cursor in the rain like an umbrella'], ['sign', 'Knock letters out of the HOTEL sign']],
      floor: (x, z, y) => (Math.abs(x) < P.X + 0.3 && z < 1.4 ? (y > 10 ? 10.2 : Math.floor(y / P.FH + 0.15) * P.FH + 0.12) : 0.1),
      tap(h) { const { x, y } = h.point; if (Math.abs(x) > P.X || y > P.N * P.FH || y < 0) { L.burst(h.point, 'foam', { n: 12, up: 3.5, out: 1.5, size: 0.12 }); L.sfx('drip'); return; } const i = Math.min(N - 1, Math.floor(y / P.FH) * 2 + (x > 0 ? 1 : 0)), p = L.V(P.rooms[i].x, P.rooms[i].y + 1, 0.4); want[i] = 1 - want[i]; poked[i] = L.T; L.sfx('click'); if (want[i]) { FX[i](p); setTimeout(() => L.sfx(SND[i]), 70); } seen.add(i); if (seen.size > 2) L.did('lights'); },
      step(dt) { for (let i = 0; i < N; i++) live.rooms[i] = lerp(live.rooms[i], want[i], 1 - Math.exp(-14 * dt)); for (let i = 0; i < 5; i++) live.letters[i] = let5[i] ? (Math.random() < 0.004 ? 0.3 : lerp(live.letters[i], 1, 0.3)) : 0.04; const c = L.cursor(); live.rain = c && (Math.abs(c.x) > P.X + 0.3 || c.y > 10.6) ? (x, y) => Math.abs(x - c.x + (c.y - y) * 0.03) < 1.25 && y < c.y : null; if (live.rain) { wet += dt; if (Math.random() < dt * 26) L.burst(L.V(c.x + (Math.random() - 0.5) * 2.4, c.y, 2.2), 'foam', { n: 2, up: 1.6, out: 1.2, life: 0.35, size: 0.09 }); L.sfx('drip', { every: 0.22 }); if (wet > 1.2) L.did('rain'); } },
      pose() { const on = (i) => clamp(1 - (L.T - poked[i]) / 3); P.drums.forEach((d, i) => (L.hold(d).rotation.y += on(0) ** 2 * 40 * (i + 1))); if (channel >= 0) { const c = ['hot', 'leaf2', 'glow', 'water'][channel]; P.tv.material.color.copy(kit.c[c]).multiplyScalar(1.8); P.tvl.color.copy(kit.c[c]); } P.tvl.intensity = 8 * live.rooms[6]; P.screens.forEach((s) => s.material.color.multiplyScalar(0.15 + 0.85 * live.rooms[3]));
        if (want[5] && on(5) > 0 && !L.bodies.has(P.sleeper.group)) { L.hold(P.sleeper.group).position.x -= 0.3; P.sleeper.group.position.y += 0.15; L.pose(P.sleeper, { sit: 1, arms: 0.5 + 0.5 * Math.sin(L.T * 12) }); L.hold(P.zz).visible = false; } },
    };
  },

  planet(L) {
    const { parts: P, live, kit, THREE } = L, O = L.V(); let vel = 0, held = false, dv = 0, turned = 0, rv = 0, count = 0; const out = (p) => p.clone().normalize();
    const spin = { start() { held = true; vel = 0; }, drag(e) { const a = L.twist(e, O); live.turn += a; vel = lerp(vel, a * 60, 0.35); turned += Math.abs(a); if (turned > 2.5) L.did('spin'); L.sfx('tick', { every: 0.09 }); }, drop() { held = false; if (Math.abs(vel) > 3) L.sfx('throw'); }, tap(h) { const n = P.globe.worldToLocal(h.point.clone()).normalize(), q = kit.group(n.clone().multiplyScalar(P.R - 0.05).toArray(), P.globe); q.quaternion.setFromUnitVectors(L.UP, n); const near = Math.abs(n.z) < 0.24, i = count++ % 5; if (near || i === 4) kit.mushroom([0, 0, 0], near ? 0.22 : 0.45, 'hot', { parent: q }); else if (i === 1) kit.house([0, 0, 0], 0.6, 'light', 'hot', { parent: q }); else if (i % 2) kit.pine([0, 0, 0], 0.75, 'leaf', { parent: q }); else kit.tree([0, 0, 0], 0.75, 'leaf2', { parent: q }); L.grow(q); L.burst(h.point, ['leaf', 'glow', 'light'], { n: 14, up: 0, out: 2, g: 0, drag: 1.5, dir: n.clone().applyQuaternion(P.globe.quaternion).multiplyScalar(3) }); L.sfx('grow', { n: count }); if (count > 2) L.did('plant'); } };
    L.toy(P.globe, spin); L.zone({ ...spin, sphere: () => ({ c: O, r: P.R + 0.25 }) });
    [P.sun, P.moon].forEach((g) => L.zone({ sphere: () => ({ c: L.wpos(g), r: 1.0 }), first: true, start: () => (dv = 0), drag(e) { const a = L.twist(e, O); live.day -= a; dv = lerp(dv, -a * 60, 0.3); L.did('sun'); }, tap() { L.nudge(g, 9); L.glow(g, 1.2); L.sfx('bell'); } }));
    const boost = { tap() { rv += 5; L.sfx('zoom'); L.shake(0.25); }, sphere: () => ({ c: L.wpos(P.rocket), r: 0.95 }), first: true }; L.zone(boost);
    return {
      tries: [['spin', 'Grab the planet and spin it'], ['plant', 'Click the ground to plant things'], ['sun', 'Drag the sun across the sky']], fixed: true,
      gravity: (p) => out(p).multiplyScalar(-26), up: (p) => (p.lengthSq() > 0.01 ? out(p) : L.UP),
      solid: (p) => (p.length() < P.R ? { n: out(p), d: P.R - p.length() } : null),
      step(dt) { if (!held) { live.turn += vel * dt; vel *= Math.exp(-0.75 * dt); } live.day += dv * dt; dv *= Math.exp(-2.2 * dt); live.rocket += rv * dt; if (rv > 0.4) L.burst(L.wpos(P.rocket), ['hot', 'glow', 'light'], { n: 2, up: 0, out: 0.7, g: 0, life: 0.6, size: 0.24 }); rv *= Math.exp(-0.9 * dt); },
    };
  },

  caravan(L) {
    const { parts: P, live, clock } = L, sun = P.sky.uSun.value; let gone = 0, dv = 0; const cam0 = P.camels[0];
    L.toy(P.base, { start() { clock.held = true; L.sfx('creak'); }, drag(e) { const du = -e.d.x / P.L; clock.scrub += du; gone += Math.abs(du); if (Math.abs(du) > 0.001) L.sfx('gallop', { every: 0.45 }); if (gone > 0.15) L.did('travel'); }, drop() { clock.held = false; clock.vel = clamp(clock.vel, -0.6, 0.6); }, tap(h) { L.burst(h.point, ['ground', 'glow'], { n: 18, up: 3, out: 2, g: 6, life: 0.9, size: 0.22, round: true }); L.sfx('puff'); } });
    P.camels.forEach((c, i) => L.toy(c.g, { g: c.g, tap() { clock.boost = Math.min(5, clock.boost + 2.6); L.nudge(c.g, 9); L.sfx('gallop'); L.burst(L.V(c.x, 0.4, c.z), 'ground', { n: 24, up: 2.4, out: 3, g: 4, life: 1, size: 0.3, round: true }); L.did('gallop'); } }));
    P.items.forEach(([g]) => { if (g.userData.kind !== 'cactus') return; let n = 0; L.toy(g, { g, tap() { L.nudge(g, 9); L.sfx('grow', { n }); const s = [[0, 2.35, 0.1], [0.62, 1.75, 0.15], [-0.58, 1.45, 0.15], [0.2, 1.7, 0.28], [-0.2, 1.2, 0.28], [0.15, 0.8, 0.28]][n++ % 6]; if (n <= 6) L.grow(L.kit.ball(0.19, L.kit.lit(['hot', 'light', 'glow'][n % 3], 1.2), s, { parent: g, detail: 1 })); L.burst(L.wpos(g).add(L.V(0, 2 * g.scale.x, 0.3)), ['hot', 'light', 'glow'], { n: 14, up: 3, out: 1.6, g: 5, sway: 1 }); } }); });
    L.toy(P.weed, { ...L.carry(P.weed), g: P.weed, tap() { L.launch(P.weed, L.V(6, 11, 0), 14); L.sfx('boing'); } });
    L.zone({ screen: (x, y) => Math.hypot((x - sun.x) * Math.max(L.asp, 1), y - sun.y) < sun.z + 0.12, drag(e) { const du = (e.x - e.px) / 2.3 / 2; live.day += du; dv = du * 60; L.did('sun'); }, start: () => (dv = 0), tap() { live.day += 0.5; L.sfx('bell'); } });
    return {
      tries: [['travel', 'Drag the sand to travel through the desert'], ['gallop', 'Click a camel to make them gallop'], ['sun', 'Drag the sun down to bring on the night']],
      floor: (x, z) => P.gy(x, z, L.u) + 0.1,
      step(dt) { live.day += dv * dt * 0.5; dv *= Math.exp(-3 * dt); if (Math.abs(clock.vel) > 0.02 || clock.boost > 0.5) { P.camels.forEach((c) => Math.random() < dt * 14 && L.burst(L.V(c.x - 0.6, 0.3, c.z), 'ground', { n: 1, up: 1.6, out: 0.8, g: 2, life: 0.8, size: 0.34, round: true, dir: L.V(-4, 0, 0) })); if (clock.boost > 0.5) L.sfx('gallop', { every: 0.66 }); } live.day -= clock.held ? clock.scrub * 0.6 : 0; },
      pose() { const b = clamp(clock.boost / 3 + Math.abs(clock.vel) * 2); if (b > 0.05) P.camels.forEach((c) => { L.hold(c.bodyG).position.y += Math.abs(Math.sin(L.T * 13 + c.i)) * 0.3 * b; c.bodyG.rotation.z += Math.sin(L.T * 13 + c.i) * 0.1 * b; if (!L.bodies.has(c.a.group)) L.pose(c.a, { sit: 1, arms: 0.3 + 0.7 * b, roll: Math.sin(L.T * 13 + c.i) * 0.16 * b }); }); },
    };
  },

  reef(L) {
    const { parts: P, live, kit } = L, fish = Array.from({ length: 34 }, (_, i) => ({ p: null, v: L.V(), i })), closed = new Map(); let lid = 0, lidTo = 0, led = 0;
    live.fish = (o, i) => { const f = fish[i]; if (!f.p) f.p = o.position.clone(); f.home = o.position.clone(); const k = f.k ?? 0; o.position.lerp(f.p, 1); if (k > 0.02 && f.v.lengthSq() > 0.05) { const yaw = Math.atan2(-f.v.z, f.v.x), d = ((yaw - o.rotation.y + Math.PI) % TAU + TAU) % TAU - Math.PI; o.rotation.y += d * k; o.rotation.z = lerp(o.rotation.z, Math.atan2(f.v.y, Math.hypot(f.v.x, f.v.z)) * 0.8, k); } };
    const bubbles = (p, n = 16) => { L.burst(p, ['foam', 'light'], { n, up: 3, out: 1.2, g: -3, drag: 0.9, sway: 1.2, life: 1.9, size: 0.3, round: true, grow: true, stagger: 0.5 }); L.sfx('bubble'); fish.forEach((f) => { if (!f.p) return; const d = f.p.clone().sub(p), l = d.length(); if (l < 5) f.v.addScaledVector(d.normalize(), (5 - l) * 5); }); };
    const open = () => { lidTo = 1; setTimeout(() => (lidTo = 0), 2600); const p = L.wpos(P.chest).add(L.V(0, 1.1, 0.3)); L.burst(p, ['hot', 'glow'], { n: 60, up: 10, out: 2.6, g: 9, drag: 0.4, life: 2, size: 0.21, stagger: 0.35, floor: (x, z) => P.floor(x, z) - 0.05, hdr: 1.8 }); [0, 90, 190, 270, 400].forEach((t) => setTimeout(() => L.sfx('coin'), t)); L.did('chest'); }; L.toy(P.chest, { g: P.chest, tap: open });
    [[P.J, 1], ...P.F.map((f) => [f.j, 0])].forEach(([j]) => L.toy(j.g, { ...L.pull(j.g, { k: 14, c: 1.6, max: 5 }), g: j.g, tap() { const s = L.elastic(j.g, { k: 14, c: 1.6 }); s.v.y += 13; s.sv += 9; L.glow(j.g, 1.2, 1.2); L.sfx('boing'); L.burst(L.wpos(j.g).add(L.V(0, -0.6, 0)), 'foam', { n: 12, up: -3, out: 1, g: -2, drag: 1, life: 1.3, size: 0.2, round: true }); L.did('jelly'); } }));
    L.find('anemone').forEach((g) => L.toy(g, { enter() { closed.set(g, L.T); L.sfx('drip'); }, tap() { closed.set(g, L.T); L.sfx('drip'); } })); L.find('coral').forEach((g) => L.toy(g, { g, tap() { L.glow(g, 1.4, 1.6); L.nudge(g, 7); L.sfx('chime'); bubbles(L.wpos(g), 8); }, enter: () => L.glow(g, 0.7) }));
    return {
      tries: [['fish', 'Lead the fish around with your cursor'], ['jelly', 'Bounce a jellyfish, or pull it by the bell'], ['chest', 'Open the treasure chest']],
      gravity: () => L.V(0, -5, 0), drag: 1.1, floor: (x, z) => P.floor(x, z) - 0.2, land(b, hit) { if (hit > 1) bubbles(b.p, 8); },
      tap: (h) => bubbles(h.point), miss: (x, y) => bubbles(L.onPlane(L.V(0, 0, 1), L.V(0, 0, 1.5), x, y)),
      step(dt) { const c = L.mouse.on > 0.3 ? L.onPlane(L.V(0, 0, 1), L.V(0, 0, 0.8)) : null; let close = 0; fish.forEach((f) => { if (!f.p || !f.home) return; f.k = lerp(f.k ?? 0, c ? 1 : 0, 0.06); const a = L.T * (1.6 + (f.i % 5) * 0.24) + f.i * 2.4, r = 0.8 + (f.i % 7) * 0.24, t = c ? c.clone().add(L.V(Math.cos(a) * r, Math.sin(a * 0.8) * r * 0.7, Math.sin(a) * r)) : f.home; f.v.add(t.clone().sub(f.p).multiplyScalar((c ? 8 : 24) * dt)).multiplyScalar(Math.exp(-(c ? 2.3 : 6) * dt)).clampLength(0, 15); f.p.addScaledVector(f.v, dt); if (c && f.p.distanceTo(c) < 3) close++; }); if (close > 20) { led += dt; if (led > 1.5) L.did('fish'); } lid = lerp(lid, lidTo, 0.16); for (const b of L.bodies.values()) if (b.mode === 'fly' || b.mode === 'held') if (Math.random() < dt * 9) L.burst(b.p.clone().add(L.V(0, 1, 0)), 'foam', { n: 1, up: 1, out: 0.4, g: -3, life: 1.3, size: 0.24, round: true, grow: true }); },
      pose() { const l = L.hold(P.lid); l.rotation.x = Math.min(l.rotation.x, -1.5 * lid); P.cl.intensity = Math.max(P.cl.intensity, lid * 130); for (const [g, t] of closed) { const k = (L.T - t) / 2.2; if (k > 1) { closed.delete(g); continue; } const s = 1 - 0.8 * smooth(0, 0.06, k) * (1 - smooth(0.5, 1, k)); g.children.slice(1).forEach((q) => L.hold(q).scale.multiplyScalar(s)); } },
    };
  },

  volcano(L) {
    const { parts: P, kit } = L; let charge = 0, down = false, toast = 0, fire = 0, boil = 0; const lip = L.V(0, P.H - 0.2, 0), end = L.V(0, 1.45, 0), pool = (x, z) => Math.hypot((x - 0.4) / 3.7, (z - 10.6) / 2.3) < 1, c0 = P.mallow.material.color.clone();
    const erupt = (k) => { L.shake(0.4 + k * 2.2); L.sfx(k > 0.35 ? 'boom' : 'puff'); L.burst(lip, ['foam', 'water', 'glow'], { n: 24 + Math.round(k * 120), up: 7 + k * 11, out: 2.5 + k * 5.5, g: 13, life: 1.5 + k * 1.3, size: 0.24 + k * 0.22, round: true, hdr: 1.9, stagger: 0.15 + k * 0.5, floor: (x, z) => P.cone(x, z) + 0.1 }); L.burst(lip, ['ground', 'stone'], { n: 10 + Math.round(k * 30), up: 4, out: 2, g: -2, drag: 0.7, life: 2, size: 0.9, round: true, grow: true, stagger: 0.5, hdr: 0.7 }); boil = 0.6 + k; if (k > 0.3) L.everyone.forEach((g) => !L.bodies.has(g) && L.wpos(g).distanceTo(lip) < 3.4 && L.launch(g, L.V((Math.random() - 0.5) * 6, 12 + k * 7, 4), 10)); if (k > 0.75) L.did('erupt'); };
    L.zone({ sphere: () => ({ c: lip, r: 2.3 }), first: true, press() { down = true; L.sfx('rumble'); }, release() { if (!down) return; down = false; erupt(charge); charge = 0; }, tap() {} });
    const roast = { tap() { if (fire) { toast = 0; fire = 0; L.sfx('puff'); L.burst(L.wpos(P.mallow), ['ground2', 'stone'], { n: 14, up: 2, out: 1, size: 0.2 }); return; } toast += 0.34; L.sfx('sizzle'); L.burst(L.wpos(P.mallow), 'glow', { n: 8, up: 3, out: 0.6, g: 0, life: 0.5, size: 0.14 }); if (toast > 0.95) { fire = 1; L.did('toast'); } }, sphere: () => ({ c: L.wpos(P.mallow), r: 0.75 }), first: true }; L.zone(roast);
    L.toy(P.pool, { tap(h) { L.burst(h.point, ['foam', 'water'], { n: 26, up: 6, out: 2, size: 0.24, round: true, hdr: 1.8 }); L.sfx('glug'); } });
    return {
      // the camp and the lava pool are cropped out of the square and wide shapes
      tries: [['erupt', 'Hold down on the crater, then let go'], ...(['square', 'wide'].includes(L.loop.recipe.format) ? [['crater', 'Drop someone into the crater'], ['throw', 'Throw someone off the mountain']] : [['lava', 'Throw a rock into the lava'], ['toast', 'Toast the marshmallow until it catches']])],
      deep: true, floor: (x, z) => P.cone(x, z), land(b) { const d = Math.hypot(b.p.x, b.p.z); if (!pool(b.p.x, b.p.z) && d > P.RC + 0.9) return; L.burst(b.p, ['foam', 'water', 'glow'], { n: 40, up: 8, out: 2.4, size: 0.28, round: true, hdr: 1.9 }); L.sfx('glug'); L.sfx('sizzle'); L.did('lava'); if (d <= P.RC + 0.9) { L.did('crater'); erupt(0.4); } return 'gone'; },
      step(dt) { if (down) { charge = Math.min(1, charge + dt / 1.5); L.shake(charge * 0.55); L.sfx('rumble', { every: 0.8 }); if (Math.random() < dt * 40 * charge) L.burst(lip, ['foam', 'glow'], { n: 2, up: 3 + charge * 4, out: 1.6, size: 0.2, round: true, hdr: 1.8 }); } boil *= Math.exp(-1.2 * dt); if (fire && Math.random() < dt * 34) L.burst(L.wpos(P.mallow), ['glow', 'hot'], { n: 1, up: 2.6, out: 0.4, g: -1, life: 0.5, size: 0.26, hdr: 1.7 }); },
      pose() { P.lc.intensity *= 1 + charge * 3 + boil * 3; const m = P.mallow.material, k = clamp(toast); m.color.copy(c0).lerp(kit.c.wood, smooth(0, 0.6, k)).lerp(kit.col('#120c0a'), smooth(0.6, 1, k)); m.emissive.copy(m.color); },
    };
  },

  clockwork(L) {
    const { parts: P, clock, THREE } = L; let crank = 0, tick = 0, dy = 0, dvel = 0, pulling = false, steam = [0, 0, 0], speed = 1, red = 0; const SP = [1, 2, 3.5, 0.35];
    P.G.forEach((G) => { const [g, w] = G, c = () => L.wpos(g); L.toy(g, { start() { clock.held = true; clock.vel = 0; L.sfx('click'); }, drag(e) { const a = L.twist(e, c()), du = a / w; clock.scrub += du; crank += Math.abs(du); tick += Math.abs(du) * 48; if (tick > 1) { tick = 0; L.sfx('tick'); } if (crank > 0.25) L.did('crank'); }, drop() { clock.held = false; clock.vel = clamp(clock.vel, -1.6, 1.6); }, tap() { clock.vel += 0.35 * Math.sign(w); L.sfx('click'); L.burst(L.wpos(g).add(L.V(0, 0, 0.6)), ['glow', 'light'], { n: 12, up: 3, out: 2.4, size: 0.13 }); } }); });
    const spring = { start() { pulling = true; L.sfx('creak'); }, drag(e) { dy = clamp(dy + e.d.y, -1.05, 0.5); }, drop() { pulling = false; const p = -dy; dvel = p * 34; if (p > 0.3) { L.sfx('boing'); shoot(p); } }, tap() { dvel = 16; L.sfx('boing'); shoot(0.55); } };
    const shoot = (p) => { const at = L.V(-8.35, 1, 0.5); L.burst(at, ['hot', 'light', 'glow'], { n: 18, up: 9 * p + 3, out: 1.6, size: 0.18 }); const g = L.everyone.slice().filter((q) => !L.bodies.has(q)).sort((a, b) => L.wpos(a).distanceTo(at) - L.wpos(b).distanceTo(at))[0]; if (g) { const near = L.wpos(g).distanceTo(at) < 2.6; if (near) L.launch(g, L.V(4 * p, 19 * p + 4, 0), 9); } L.did('spring'); }; L.toy([P.spr, P.pad], spring);
    P.pist.forEach((p, i) => L.toy(p, { tap() { steam[i] = 1; L.sfx('puff'); L.burst(L.wpos(p).add(L.V(0, 0.9, 0.4)), 'light', { n: 22, up: 5, out: 0.7, g: -1, drag: 1.4, life: 1.2, size: 0.42, round: true, grow: true, stagger: 0.3 }); } }));
    const dial = L.wpos(P.dials[1]); L.zone({ sphere: () => ({ c: dial, r: 0.85 }), first: true, tap() { speed = (speed + 1) % 4; clock.base = SP[speed - 1 < 0 ? 3 : speed - 1]; L.sfx('click'); L.shake(0.12); L.did('speed'); } }); speed = 1;
    L.toy(P.bulb, { tap() { red = 1 - red; L.nudge(P.bulb, 8); L.sfx('bell'); } });
    return {
      tries: [['crank', 'Turn a gear by hand to drive the machine'], ['speed', 'Click the dial on the right to change speed'], ['spring', 'Pull the spring down and let it go']], fixed: true,
      floor: (x) => (x > P.cx0 && x < P.cx1 ? P.cy : -0.75), land(b, hit) { if (Math.abs(b.p.x + 8.35) < 1 && b.p.y < 1) { b.v.y = 17; b.v.x = 3; b.hits = 0; b.t = 0; dvel = -14; L.sfx('boing'); L.did('spring'); return 'kept'; } if (b.p.x > P.cx0 && b.p.x < P.cx1) b.v.x += 3; },
      step(dt) { if (!pulling) { dvel += -420 * dy * dt; dvel *= Math.exp(-6 * dt); dy = clamp(dy + dvel * dt, -1.1, 1.2); } steam = steam.map((s) => s * Math.exp(-3 * dt)); if (Math.abs(clock.vel) > 0.1) L.sfx('tick', { every: clamp(0.03 / Math.abs(clock.vel), 0.05, 0.4) }); },
      pose() { L.hold(P.pad).position.y += dy; L.hold(P.spr).scale.y = Math.max(0.15, P.spr.scale.y + dy / 1.3); P.pist.forEach((p, i) => (L.hold(p).position.y += steam[i] * 0.8)); const n = SP.indexOf(clock.base); L.hold(P.dials[1]).rotation.z = [0.6, -0.4, -1.5, 1.7][n] + Math.sin(L.T * 9) * 0.05; if (red) P.lamp.color.copy(L.kit.c.leaf).multiplyScalar(2); },
    };
  },

  islands(L) {
    const { parts: P, live } = L, S = P.isl.map(() => ({ o: L.V(), v: L.V(), to: null, low: 0 })); live.isles = S.map((s) => s.o); let blow = 0, sail = 0;
    const fling = (i, k) => { const t = P.top(i, L.u); L.everyone.forEach((g) => { const b = L.bodies.get(g), p = L.wpos(g); if ((b && b.mode !== 'rest') || Math.hypot(p.x - t[0], p.z - t[2]) > P.isl[i].R + 0.8 || Math.abs(p.y - t[1]) > 2.6) return; L.launch(g, L.V((Math.random() - 0.5) * 3, 9 + k * 5, 0), 8); L.did('fling'); }); L.burst(L.V(...t), ['light', 'leaf', 'glow'], { n: 22, up: 5 + k * 2, out: 3, g: 11 }); };
    P.isl.forEach((q, i) => L.toy(q.g, { g: q.g, start() { S[i].to = S[i].o.clone(); L.clock.base = 0.12; L.sfx('creak'); }, drag(e) { const s = S[i]; s.to.add(e.d); s.want = s.to.clone().multiplyScalar(4.2 * Math.tanh(s.to.length() / 4.2) / (s.to.length() || 1)); }, drop() { const s = S[i]; s.to = s.want = null; L.clock.base = 1; s.low = -s.o.y; L.sfx('boing'); }, tap() { S[i].v.y -= 13; S[i].low = 0.6; L.sfx('thud'); } }));
    const spin = () => { sail = Math.min(26, sail + 9); L.sfx('throw'); }; L.zone({ sphere: () => ({ c: L.wpos(P.sails()), r: 1.25 }), first: true, enter: spin, tap() { spin(); L.did('mill'); } });
    L.toy(P.bal, { ...L.pull(P.bal, { k: 10, c: 1.5, max: 6 }), g: P.bal, tap() { const s = L.elastic(P.bal, { k: 7, c: 1.1 }); s.v.y += 10; L.burst(L.wpos(P.bal).add(L.V(0, -1.5, 0)), ['hot', 'glow'], { n: 24, up: 5, out: 0.6, g: 0, life: 0.5, size: 0.26, stagger: 0.3, hdr: 1.6 }); L.sfx('puff'); L.did('balloon'); } });
    return {
      tries: [['fling', 'Pull an island down with someone on it, then let go'], ['balloon', 'Click the balloon to fire the burner'], ['mill', 'Spin the windmill']], fixed: true,
      floor(x, z, y) { let f = null; P.isl.forEach((q, i) => { const t = P.top(i, L.u); if (Math.hypot(x - t[0] + 0.15, z - t[2] + 0.45) < q.R && y > t[1] - 1) f = t[1]; }); return f; },
      land(b, hit) { let bi = 0, bd = 9e9; P.isl.forEach((q, i) => { const t = P.top(i, L.u), d = Math.hypot(b.p.x - t[0], b.p.z - t[2]); if (d < bd) { bd = d; bi = i; } }); S[bi].v.y -= hit * 0.7; },
      step(dt) { S.forEach((s, i) => { if (s.want) { s.v.copy(s.want).sub(s.o).multiplyScalar(15); s.o.addScaledVector(s.v, dt); return; } const was = s.o.y; s.v.addScaledVector(s.o, -85 * dt).multiplyScalar(Math.exp(-3.4 * dt)); s.o.addScaledVector(s.v, dt); if (was < -0.12 && s.o.y >= -0.12 && s.low > 0.5) { fling(i, clamp(s.low, 0, 3)); s.low = 0; } }); sail *= Math.exp(-0.7 * dt); blow += sail * dt; const c = L.cursor(); if (c) P.cl.forEach(({ g }) => { const p = L.wpos(g), a = L.project(p), d = a.x - L.mouse.x, k = Math.hypot(d * L.asp, a.y - L.mouse.y); if (k < 0.3) L.elastic(g, { k: 9, c: 2 }).v.x += Math.sign(d || 1) * (0.3 - k) * 160 * dt; }); },
      pose() { L.hold(P.sails()).rotation.z -= blow; P.isl.forEach((q, i) => (L.hold(q.g).rotation.z -= clamp(S[i].o.x * 0.09, -0.4, 0.4))); },
    };
  },

  teacup(L) {
    const { parts: P, live } = L, tea = P.tea.material.uniforms, c = L.V(P.CX, P.CY, P.CZ), inCup = (x, z) => Math.hypot(x - P.CX, z - P.CZ) < P.CR; let sv = 0, stir = false, turned = 0, last = null, milk = 0, plop = 0, bv = 0, bend = false, from = 0; const angle = () => { const p = L.onPlane(L.UP, c); return p ? Math.atan2(p.z - P.CZ, p.x - P.CX) : 0; };
    const tw = { start() { stir = true; last = angle(); L.sfx('glug'); }, drag() { const a = angle(), d = ((a - last + Math.PI) % TAU + TAU) % TAU - Math.PI; last = a; live.stir += d; sv = lerp(sv, d * 60, 0.3); turned += Math.abs(d); L.sfx('glug', { every: 0.3 }); if (Math.abs(d) > 0.09) L.burst(L.V(P.CX + Math.cos(a) * 1.9, P.CY + 0.1, P.CZ + Math.sin(a) * 1.9), 'foam', { n: 2, up: 3.4, out: 1, size: 0.16, round: true }); if (turned > 9) L.did('stir'); }, drop() { stir = false; }, tap(h) { plop = 1; L.burst(h.point, 'foam', { n: 18, up: 5, out: 1.4, size: 0.2, round: true }); L.sfx('splash'); } }; L.toy([P.tea, P.bisc], tw);
    P.cubes.forEach((m) => L.toy(m, { ...L.carry(m), g: m, tap() { L.launch(m, L.V(4.4, 15.5, -4), 9); L.sfx('boing'); } }));
    L.toy(P.rul, { start(h) { bend = true; from = 0; L.sfx('creak'); }, drag(e) { from += e.d.y; live.bend = clamp(from * 0.75, -1.9, 1); }, drop() { bend = false; const b = live.bend; bv = 0; L.sfx('boing'); if (b < -0.5) { const tip = L.V(0.4, P.TOP + 0.2, 0.1); L.burst(tip, ['glow', 'light'], { n: 14, up: 7, out: 1.6 }); L.everyone.slice(0).forEach((g) => { const p = L.wpos(g); if (!L.bodies.has(g) && p.y > P.TOP - 1.6 && p.x < 1.8 && p.x > -5.6 && Math.abs(p.z) < 1) L.launch(g, L.V(5, -b * 11, 1), 9); }); const cube = P.cubes.find((m) => !L.bodies.has(m)); if (cube) { const q = L.launch(cube, L.V(3.4, -b * 9.5, 0.9), 11); q.p.copy(tip); } L.did('ruler'); } }, tap() { live.bend = -0.8; bv = 0; L.sfx('boing'); } });
    return {
      tries: [['stir', 'Stir the tea round and round'], ['sugar', 'Drop sugar lumps into the cup'], ['ruler', 'Pull the ruler down and let it flick']],
      deep: true, floor: (x, z, y) => (inCup(x, z) && y > P.CY - 1.5 ? P.CY : x > -6.2 && x < -2 && Math.abs(z + 0.6) < 1.6 && y > P.TOP - 0.7 ? P.TOP : Math.hypot(x, z) < 8.4 ? 0.22 : null),
      land(b) { if (!inCup(b.p.x, b.p.z) || b.p.y < P.CY - 1) return; plop = 1; L.burst(b.p, ['foam', 'water'], { n: 34, up: 7, out: 2, size: 0.22, round: true }); L.sfx('splash'); if (P.cubes.includes(b.g)) { milk = Math.min(0.75, milk + 0.15); L.did('sugar'); } return 'gone'; },
      step(dt) { if (!stir) { live.stir += sv * dt; sv *= Math.exp(-0.7 * dt); if (Math.abs(sv) < 1.6) sv -= Math.sin(live.stir) * 1.4 * dt; } plop *= Math.exp(-2.6 * dt); milk *= Math.exp(-0.02 * dt); if (!bend) { bv += -1500 * live.bend * dt; bv *= Math.exp(-5 * dt); live.bend = clamp(live.bend + bv * dt, -2, 2); } },
      pose() { tea.uSt.value = live.stir; tea.uMilk.value = milk; tea.uS.value = Math.max(tea.uS.value, plop); },
    };
  },

  seasons(L) {
    const { parts: P, live, clock, kit } = L; let w = 0, held = false, want = 0, laps = 0, shake = 0, flowers = 0; const piv = L.V(P.PX, P.PY, 0.05), th = (u) => 0.62 * Math.sin(TAU * u * 6), wrap = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI, season = (u) => { const q = P.W(u); return q.indexOf(Math.max(...q)); };
    const n = L.V(Math.sin(-0.5), 0, Math.cos(-0.5)), side = L.V(Math.cos(0.5), 0, Math.sin(0.5)); const aim = () => { const p = L.onPlane(L.V(0, 0, 1), piv); if (!p) return want; const d = p.sub(piv); return Math.atan2(d.x / Math.max(0.6, side.x), -d.y); };
    const push = { start() { held = true; L.sfx('creak'); }, drag() { const a = aim(), cur = live.swing + th(L.u); want = live.swing + wrap(a - cur); }, drop() { held = false; w = clamp(w, -9.5, 9.5); L.sfx('throw'); if (Math.abs(w) > 2) L.did('swing'); }, tap() { w += 6.5 * (Math.cos(TAU * L.u * 6) > 0 ? 1 : -1); L.sfx('creak'); L.did('swing'); }, g: P.sw }; L.toy(P.sw, push);
    const LEAF = [['leaf2', 'light'], ['leaf', 'leaf2'], ['hot', 'glow'], ['light', 'foam']]; const rattle = () => { shake = 1; const s = season(L.u); L.burst(L.V(-0.4, P.y0 + 6.6, 0.4), LEAF[s], { n: 80, up: 1.5, out: 3, g: 2.6, drag: 1, sway: 2.4, spread: 6.5, life: 2.4, size: s === 3 ? 0.15 : 0.24, round: s === 3, stagger: 0.4, floor: (x, z) => P.hill(x, z), hdr: 1.05 }); L.sfx(s === 3 ? 'snow' : 'rustle'); L.did('shake'); };
    const tree = [P.crown]; L.world.traverse((m) => m.isMesh && m.material === P.bark && tree.push(m)); L.toy(tree, { tap: rattle, enter: () => (shake = Math.max(shake, 0.25)) });
    const skip = { tap() { const u = L.u, at = [0.02, 0.27, 0.52, 0.77], i = season(u); clock.skip = (((at[(i + 1) % 4] - u) % 1) + 1) % 1; L.sfx('grow', { n: i * 2 }); L.did('skip'); } }; P.props.forEach(([g]) => L.toy(g, { ...skip, g }));
    return {
      tries: [['swing', 'Grab the swing and send it right over the top'], ['shake', 'Click the tree to shake it'], ['skip', 'Click the thing on the left to change the season']], actorToy: push,
      floor: (x, z) => P.hill(x, z),
      tap(h) { const s = season(L.u), p = h.point; if (h.object !== P.gnd || flowers > 60) { L.burst(p, LEAF[s], { n: 12, up: 3, out: 1.6, g: 6 }); L.sfx('drip'); return; } flowers++; const g = kit.group(p.toArray()); if (s === 3) { kit.ball(0.3, kit.mat('light', { flat: false, glow: 0.3 }), [0, 0.18, 0], { parent: g, detail: 2 }); L.sfx('snow'); } else { kit.cyl(0.03, 0.03, 0.55, kit.mat('leaf'), [0, 0.27, 0], { parent: g, seg: 5 }); const m = kit.mat(['hot', 'glow', 'leaf2', 'light'][flowers % 4], { glow: 0.3 }); for (let i = 0; i < 5; i++) kit.ball(0.12, m, [Math.cos(i * TAU / 5) * 0.14, 0.6, Math.sin(i * TAU / 5) * 0.14], { parent: g, detail: 1 }); L.sfx('grow', { n: flowers }); } L.grow(g); L.burst(p, LEAF[s], { n: 8, up: 2.5, out: 1.2, g: 6 }); },
      step(dt) { const t0 = live.swing; if (held) { const d = want - live.swing; live.swing += d * (1 - Math.exp(-16 * dt)); w = lerp(w, (live.swing - t0) / dt, 0.3); } else { w += -5.5 * Math.sin(live.swing) * dt; w *= Math.exp(-0.32 * dt); live.swing += w * dt; } if (Math.abs(live.swing) > Math.PI) live.swing = wrap(live.swing); shake *= Math.exp(-3 * dt); },
      pose() { const c = L.hold(P.crown); c.position.x += Math.sin(L.T * 34) * 0.16 * shake; c.position.y += Math.sin(L.T * 27) * 0.08 * shake; if (Math.abs(w) > 2.5 && !L.bodies.size) L.pose(P.me, { sit: 1, arms: 1, pitch: -clamp(w * 0.05, -0.4, 0.4) }); },
    };
  },

  kaiten(L) {
    const { parts: P, clock } = L, mid = L.V(0, P.TOP, 0); let turned = 0, tick = 0;
    // The belt drives the loop itself, so the cat, the curtain and the chef all keep up with it.
    L.toy(P.belt, {
      g: P.belt,
      start() { clock.held = true; clock.vel = 0; L.sfx('grab'); },
      drag(e) {
        const a = L.twist(e, mid); clock.scrub += a / (TAU * P.LAPS); turned += Math.abs(a); tick += Math.abs(a);
        if (tick > 0.16) { tick = 0; L.sfx('tick'); }
        if (turned > 2) L.did('belt');
      },
      drop() { clock.held = false; clock.vel = clamp(clock.vel, -0.9, 0.9); },
      tap() { clock.vel += 0.25; L.sfx('zoom'); },
    });
    P.plates.forEach((g) => {
      const c = L.carry(g);
      L.toy(g, { ...c, g, drop() { c.drop(); L.did('sushi'); }, tap() { L.launch(g, L.V((Math.random() - 0.5) * 5, 11, 2), 7); L.sfx('throw'); L.did('sushi'); } });
    });
    L.toy(P.chef, { g: P.chef, tap() {
      if (L.bodies.has(P.hat)) return;
      L.launch(P.hat, L.V((Math.random() - 0.5) * 4, 11, 1.5), 6); L.nudge(P.chef, 7); L.sfx('boing'); L.did('hat');
      L.burst(L.wpos(P.hat), ['light', 'hot'], { n: 16, up: 5, out: 2 });
    } });
    P.lanterns.forEach((g, i) => L.toy(g, { ...L.pull(g), g, tap() { L.glow(g, 2); L.nudge(g, 8); L.sfx('chime', { n: i }); } }));
    return {
      tries: [['belt', 'Grab the belt and spin it round'], ['sushi', 'Throw some sushi'], ['hat', "Click the chef to pop his hat off"]], fixed: true, deep: true,
      floor: (x, z) => { const d = Math.hypot(x, z); return d < 4.75 ? P.TOP + 0.08 : d < 5.5 ? 0 : null; },
      land(b, hit) { if (P.plates.includes(b.g) && hit > 3) L.burst(b.p, ['light', 'hot', 'leaf2'], { n: 10, up: 3, out: 1.6, size: 0.14 }); },
    };
  },

  /** Worlds from the generator. The landmark brings its own toy; see src/endless/landmarks.js. */
  endless(L) {
    const { parts: P, live } = L, [text, big] = P.mark, turns = /spin|roll|scratch|clock|max/i.test(text), rung = new Set(), mid = L.V();
    const things = P.things.filter((g) => !g.isInstancedMesh && !g.isLight); let v = 0, jv = 0, held = false;
    const cheer = () => { L.did('mark'); L.burst(big.getWorldPosition(L.V()).add(L.V(0, 2, 0.6)), ['glow', 'light', 'hot'], { n: 26, up: 7, out: 3.4, spread: 1.4 }); };
    const poke = { tap() { if (turns) { v += 7; L.sfx('whistle'); } else { jv = 9; L.sfx('boing'); } big.isGroup ? L.nudge(big, 5) : 0; cheer(); } };
    if (turns) Object.assign(poke, {
      start() { held = true; big.getWorldPosition(mid); L.sfx('grab'); },
      drag(e) { const a = L.twist(e, mid); live.spin += a; v = clamp(L.lerp(v, a * 60, 0.4), -16, 16); L.sfx('tick', { every: 0.09 }); },
      drop() { held = false; if (Math.abs(v) > 1.5) cheer(); L.sfx('throw'); },
    });
    things.forEach((g) => L.toy(g, poke));
    P.bits.forEach((g, i) => { const tap = () => { L.nudge(g, 11); L.glow(g, 1.4); L.sfx('chime', { n: i * 2 }); L.burst(L.wpos(g).add(L.V(0, 1.3, 0)), ['glow', 'light'], { n: 7, up: 3, out: 1.4, size: 0.14 }); rung.add(i); if (rung.size === P.bits.length) L.did('bits'); }; L.toy(g, { ...L.pull(g), g, tap });
      L.zone({ tap, behind: true, sphere: () => ({ c: L.wpos(g).add(L.V(0, 1, 0)), r: 0.75 }) }); }); // poles are thin, fingers aren't
    return {
      tries: [['mark', text], ['throw', 'Throw someone off the edge'], ['bits', `Tap all five ${P.kind}s`]],
      deep: true, floor: (x, z) => (Math.hypot(x, z) < 5.1 ? 0 : null),
      step(dt) {
        if (!held) { live.spin += v * dt; v *= Math.exp(-0.9 * dt); }
        jv += (-190 * live.jump - 5 * jv) * dt; live.jump = clamp(live.jump + jv * dt, 0, 1.2); if (!live.jump && jv < 0) jv *= -0.4;
        for (const b of L.bodies.values()) if (b.g.userData.actor && b.mode === 'fly' && b.p.y < -2 && !b.fell) { b.fell = true; L.sfx('whistle'); L.did('throw'); }
      },
    };
  },
};
