import { TAU, clamp, fract, lerp, pulse, smooth } from '../core/math.js';

const LAPS = 2, START = 0.3, SLOTS = 10, R = 3.15, TOP = 1.05; // the belt: radius and height
const GATE = 0.115, HALF = 0.62; // where the curtain hatch sits (in laps) and half its depth
const wrap = (x) => fract(x + 0.5) - 0.5;

export default {
  id: 'kaiten', name: 'Let Him Cook', where: 'A sushi bar with one conveyor belt',
  story: 'Rides the sushi belt round and round, ducks under the little curtain, and comes out as nigiri. The chef sees everything.',
  defaults: { format: 'square', style: 'papercut', palette: 'picnic', actor: 'cat', seconds: 12 },
  music: { root: 57, mode: 'dorian', lead: 'pluck', steps: 32, chords: [0, 3, 5, 4] },
  beats: [[0.1, 'clank'], [0.41, 'rustle'], [0.452, 'boing'], [0.66, 'clank3'], [0.91, 'rustle3'], [0.952, 'pop2']],
  build(k) {
    const { r, THREE } = k, NORI = '#1f2a2a';
    const rice = k.mat('light', { flat: false, glow: 0.12 }), salmon = k.mat(k.mixc('hot', 'glow', 0.18), { flat: false, glow: 0.2 }), nori = k.mat(NORI, { flat: false });
    const wood = k.mat('wood'), pale = k.mat(k.mixc('wood', 'light', 0.45)), dark = k.mat('#2b2430'), egg = k.mat('glow', { glow: 0.15 }), white = k.mat('light', { flat: false });
    const at = (lap, rad, y = 0) => [-Math.cos(lap * TAU) * rad, y, Math.sin(lap * TAU) * rad];
    k.sky({ top: 'bg2', bottom: 'bg', sun: [0, 0.4, 0.5], sunColor: k.mixc('bg', 'hot', 0.3) });

    // floor: a round tray of a room
    k.lathe([[0, -0.8], [5, -0.8], [5.45, -0.5], [5.6, -0.12], [5.45, 0], [0, 0]], k.mat('ground', { flat: false }), [0, 0, 0], { seg: 72 });
    k.lathe([[5.47, -0.5], [5.62, -0.14], [5.47, 0.015], [5.3, 0.015]], k.mat('ground2', { flat: false }), [0, 0, 0], { seg: 72 });

    // counter, belt trough and the ledge the tea stands on
    const ring = (pts, m) => k.lathe(pts.reverse(), /* a lathe faces outwards when its profile runs up, and upwards when it runs in */ m, [0, 0, 0], { seg: 80 });
    ring([[2.25, 0], [2.25, TOP + 0.08], [2.42, TOP + 0.08], [2.42, TOP - 0.05]], wood);
    ring([[2.42, TOP - 0.02], [3.88, TOP - 0.02]], k.mat(NORI));
    ring([[3.88, TOP - 0.05], [3.88, TOP + 0.08], [4.75, TOP + 0.08], [4.75, TOP - 0.1], [4.35, TOP - 0.1], [4.35, 0]], k.mat(k.mixc('wood', 'light', 0.3)));
    ring([[4.36, 0.62], [4.42, 0.62], [4.42, 0.35], [4.36, 0.35]], k.mat('hot'));

    // everything that travels hangs off this group
    const belt = k.group([0, TOP, 0]), B = (o) => ({ parent: belt, ...o }), slat = [0.3, 0.42].map((m) => k.mat(k.mixc('#30384a', 'stone', m - 0.24))), N = 40;
    for (let i = 0; i < N; i++) k.mesh(new THREE.RingGeometry(2.46, 3.84, 4, 1, (i / N) * TAU, (0.93 / N) * TAU), slat[i % 2], [0, 0.025, 0], B({ rot: [-Math.PI / 2, 0, 0], cast: false }));

    const plateAt = (slot, color) => {
      const g = k.group(at(slot / SLOTS, R, 0.03), belt); g.rotation.y = (slot / SLOTS) * TAU;
      k.lathe([[0, 0], [0.34, 0], [0.6, 0.1], [0.62, 0.13], [0.58, 0.13], [0.34, 0.05], [0, 0.05]], k.mat(color, { flat: false }), [0, 0, 0], { parent: g, seg: 28 });
      return g;
    };
    const lump = (g, x, z, w = 0.23, l = 0.42) => k.ball(1, rice, [x, 0.2, z], { parent: g, s: [w, 0.17, l] });
    const menu = {
      nigiri(g) { for (const x of [-0.24, 0.24]) { lump(g, x, 0); k.ball(1, salmon, [x, 0.35, 0], { parent: g, s: [0.25, 0.13, 0.48] }); for (const z of [-0.2, 0, 0.2]) k.box(0.4, 0.03, 0.045, white, [x, 0.468 - z * z * 0.6, z], { parent: g, rot: [0, 0.35, 0], cast: false }); } },
      maki(g) { [[-0.24, 0.16], [0.24, 0.16], [0, -0.22]].forEach(([x, z], i) => { k.cyl(0.22, 0.22, 0.3, nori, [x, 0.2, z], { parent: g, seg: 20 }); k.cyl(0.18, 0.18, 0.02, rice, [x, 0.36, z], { parent: g, seg: 20 }); k.cyl(0.08, 0.08, 0.02, i === 1 ? k.mat('leaf2') : salmon, [x, 0.38, z], { parent: g, seg: 10 }); }); },
      tamago(g) { for (const x of [-0.24, 0.24]) { lump(g, x, 0); k.box(0.36, 0.17, 0.8, egg, [x, 0.41, 0], { parent: g }); k.box(0.39, 0.32, 0.16, nori, [x, 0.35, 0], { parent: g }); } },
      ikura(g) { for (const x of [-0.25, 0.25]) { k.cyl(0.22, 0.21, 0.32, nori, [x, 0.21, 0], { parent: g, s: [1, 1, 1.45], seg: 20 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.055 * Math.sqrt(i); k.ball(0.075, k.mat('hot', { flat: false, glow: 0.5 }), [x + Math.cos(a) * d, 0.42 - d * 0.2, Math.sin(a) * d * 1.6], { parent: g, detail: 1 }); } } },
      pudding(g) { k.cyl(0.24, 0.36, 0.38, k.mat('glow', { flat: false, glow: 0.2 }), [0, 0.24, 0], { parent: g, seg: 24 }); k.cyl(0.24, 0.265, 0.09, wood, [0, 0.43, 0], { parent: g, seg: 24 }); k.ball(0.15, white, [0, 0.52, 0], { parent: g, s: [1, 0.7, 1] }); k.ball(0.09, k.mat('hot', { flat: false, glow: 0.4 }), [0, 0.67, 0], { parent: g }); },
    };

    // riders: slot 0 for one character, evenly spaced for a crew
    const kinds = [].concat(k.recipe.actor), crew = k.recipe.crew ?? 1, taken = new Map();
    const riders = Array.from({ length: crew }, (_, i) => {
      const slot = Math.round((i * SLOTS) / crew), g = plateAt(slot, 'light'), seat = k.group([0, 0.05, 0], g), a = k.extra(kinds[i % kinds.length]);
      taken.set(slot, i); seat.add(a.group); a.group.scale.setScalar(1.75);
      const body = a.group.children[0].children[0];
      if (kinds[i % kinds.length] === 'cat') {
        const line = k.mat('#7a3f1d', { glow: 0.1 }); k.ball(0.036, k.mat('hot', { glow: 0.4 }), [0, 0.655, 0.318], { parent: body, s: [1.3, 0.85, 0.7], cast: false });
        for (const s of [-1, 1]) {
          for (const t of [-1, 0, 1]) k.box(0.2, 0.014, 0.014, line, [s * 0.3, 0.6 + t * 0.045, 0.24], { parent: body, rot: [0, s * 0.45, s * t * 0.22], cast: false });
          k.mesh(new THREE.TorusGeometry(0.036, 0.011, 5, 10, Math.PI), line, [s * 0.035, 0.615, 0.315], { parent: body, rot: [0, 0, Math.PI], cast: false });
          k.cone(0.065, 0.14, k.mat('hot', { glow: 0.3 }), [s * 0.178, 1.02, 0.055], { parent: body, seg: 4, rot: [0, 0, -s * 0.25], cast: false });
        }
      }
      // the sushi costume: a rice bed to stand in, a slab of salmon on the head, a nori belt
      const bed = k.group([0, 0, 0], seat); k.ball(1, rice, [0, 0.16, 0], { parent: bed, s: [0.66, 0.24, 0.62] });
      for (let j = 0; j < 26; j++) { const t = r() * TAU, h = r(); k.ball(0.085, rice, [Math.cos(t) * 0.62 * Math.sqrt(1 - h * h * 0.6), 0.1 + h * 0.25, Math.sin(t) * 0.58 * Math.sqrt(1 - h * h * 0.6)], { parent: bed, detail: 1, s: [1.3, 0.8, 0.9] }); }
      const suit = k.group([0, 0, 0], body), slab = k.group([0, 0.9, -0.08], suit); slab.rotation.x = -0.14; // rides along with squash
      k.mesh(new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, Math.PI * 0.5), k.mat(salmon.color, { flat: false, glow: 0.25, double: true }), [0, 0, 0], { parent: slab, s: [0.36, 0.27, 0.5] });
      for (const z of [-0.3, -0.12, 0.06, 0.24]) k.mesh(new THREE.TorusGeometry(1, 0.055, 5, 24, Math.PI), white, [0, 0, z], { parent: slab, s: [0.365 * Math.sqrt(1 - (z / 0.5) ** 2), 0.278 * Math.sqrt(1 - (z / 0.5) ** 2), 0.45], rot: [0, 0.18, 0], cast: false });
      k.cyl(0.338, 0.345, 0.17, nori, [0, 0.36, 0], { parent: suit, seg: 28 });
      return { g, seat, a, bed, suit, slab, slot };
    });
    const order = ['nigiri', 'maki', 'pudding', 'ikura', 'tamago', 'nigiri', 'maki', 'ikura', 'tamago', 'pudding'], rims = ['water', 'hot', 'leaf', 'glow'];
    const plates = []; for (let s = 0; s < SLOTS; s++) if (!taken.has(s)) { const g = plateAt(s, rims[s % 4]); menu[order[(s + 9) % 10]](g); plates.push(g); }

    // the hatch with a curtain at each end. local +z is the way the belt runs
    const gate = k.group(at(GATE, R, TOP)); gate.rotation.y = GATE * TAU;
    for (const s of [-1, 1]) { k.box(0.13, 2.0, HALF * 2, pale, [s * 0.97, 0.98, 0], { parent: gate }); for (const z of [-HALF, HALF]) k.box(0.19, 2.04, 0.16, wood, [s * 0.97, 1.0, z], { parent: gate }); }
    for (const s of [-1, 1]) k.box(1.3, 0.11, HALF * 2 + 0.4, k.mat('hot'), [s * 0.59, 2.17, 0], { parent: gate, rot: [0, 0, -s * 0.28] });
    k.box(0.2, 0.16, HALF * 2 + 0.5, wood, [0, 2.38, 0], { parent: gate });
    const cloth = k.mat(k.mixc('water', '#1c2c6a', 0.45), { double: true, glow: 0.12 }), strips = [];
    for (const z of [-HALF, HALF]) {
      k.box(2.1, 0.13, 0.13, wood, [0, 1.92, z * 1.06], { parent: gate });
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.45, up = k.group([x, 1.88, z * 1.06], gate), low = k.group([0, -0.5, 0], up);
        k.box(0.43, 0.5, 0.035, cloth, [0, -0.25, 0], { parent: up }); k.box(0.43, 0.46, 0.035, cloth, [0, -0.23, 0], { parent: low });
        k.cyl(0.13, 0.13, 0.05, white, [0, -0.02, 0], { parent: low, rot: [Math.PI / 2, 0, 0], seg: 16, cast: false });
        strips.push({ up, low, x, i, lap: GATE + (z * 1.06) / (TAU * R) });
      }
    }

    // the chef, in the middle of it all
    const skin = k.mat('#eeb08a', { flat: false, glow: 0.2 }), coat = k.mat('light', { flat: false, glow: 0.12 }), apron = k.mat(cloth.color, { flat: false, glow: 0.1 });
    const chef = k.group([0, 0.15, -0.15]), torso = k.group([0, 0, 0], chef);
    k.lathe([[0, 0], [0.8, 0], [0.98, 0.7], [0.98, 1.3], [0.82, 1.9], [0.5, 2.25], [0, 2.32]], coat, [0, 0, 0], { parent: torso, seg: 32 });
    k.lathe([[0.84, 0], [1.02, 0.7], [1.02, 1.25], [0.98, 1.4]], k.mat(cloth.color, { double: true, flat: false, glow: 0.1 }), [0, 0, 0.01], { parent: torso, seg: 32 });
    k.mesh(new THREE.TorusGeometry(0.44, 0.12, 8, 24), k.mat('hot', { flat: false }), [0, 2.24, 0], { parent: torso, rot: [Math.PI / 2, 0, 0] });
    const head = k.group([0, 2.3, 0], chef);
    k.ball(0.68, skin, [0, 0.55, 0], { parent: head, s: [1, 0.95, 0.95] }); k.ball(0.15, k.mat(k.mixc('hot', 'light', 0.45), { flat: false, glow: 0.25 }), [0, 0.5, 0.68], { parent: head });
    for (const s of [-1, 1]) k.ball(0.14, skin, [s * 0.67, 0.52, 0], { parent: head });
    const eyes = [-1, 1].map((s) => k.ball(0.085, dark, [s * 0.24, 0.7, 0.585], { parent: head, s: [1, 1.4, 0.6], cast: false }));
    const brows = [-1, 1].map((s) => k.box(0.27, 0.075, 0.08, dark, [s * 0.25, 0.92, 0.58], { parent: head, cast: false }));
    const tache = [-1, 1].map((s) => k.ball(1, dark, [s * 0.2, 0.33, 0.62], { parent: head, s: [0.25, 0.095, 0.1], rot: [0, s * 0.3, -s * 0.28], cast: false }));
    const hat = k.group([0, 1.0, -0.04], head); k.cyl(0.52, 0.5, 0.34, white, [0, 0.13, 0], { parent: hat, seg: 28 }); k.cyl(0.535, 0.53, 0.1, k.mat('hot', { flat: false }), [0, 0.02, 0], { parent: hat, seg: 28 });
    for (let i = 0; i < 6; i++) k.ball(0.3, coat, [Math.cos((i * TAU) / 6) * 0.33, 0.42, Math.sin((i * TAU) / 6) * 0.33], { parent: hat }); k.ball(0.38, coat, [0, 0.52, 0], { parent: hat });
    const arm = (s) => { const g = k.group([s * 0.8, 1.8, 0.1], torso); k.mesh(new THREE.CapsuleGeometry(0.2, 0.62, 4, 10), coat, [0, -0.36, 0], { parent: g }); k.ball(0.19, skin, [0, -0.86, 0], { parent: g }); return g; };
    const armL = arm(-1), armR = arm(1), knife = k.group([0, -0.92, 0.05], armR);
    k.box(0.09, 0.1, 0.3, dark, [0, 0, 0.12], { parent: knife }); k.box(0.035, 0.24, 0.72, k.mat('foam', { glow: 0.3 }), [0, -0.03, 0.6], { parent: knife });
    // his block, just clear of the belt
    k.box(1.9, 0.16, 0.72, pale, [0.15, 1.2, 1.72]); k.box(1.6, 1.1, 0.5, wood, [0.15, 0.56, 1.72]);
    k.ball(1, salmon, [-0.1, 1.38, 1.74], { s: [0.5, 0.14, 0.24] });

    // a cat-sized bar: stools, tea, soy, lanterns
    for (const lap of [0.07, 0.19, 0.31, 0.43]) { const p = at(lap, 5.05); k.cyl(0.36, 0.36, 0.13, k.mat('hot'), [p[0], 0.62, p[2]], { seg: 20 }); k.cyl(0.07, 0.07, 0.6, dark, [p[0], 0.3, p[2]]); k.cyl(0.26, 0.28, 0.05, dark, [p[0], 0.03, p[2]]); }
    const teas = [0.2, 0.34, 0.45].map((lap) => { const p = at(lap, 4.35, TOP + 0.24); k.cyl(0.17, 0.13, 0.3, k.mat('leaf'), p, { seg: 18 }); k.cyl(0.14, 0.14, 0.02, k.mat('leaf2', { glow: 0.3 }), [p[0], p[1] + 0.15, p[2]], { seg: 18 }); return p; });
    for (const lap of [0.27, 0.41]) { const p = at(lap, 4.35, TOP + 0.24); k.cyl(0.09, 0.13, 0.3, dark, p, { seg: 14 }); k.cyl(0.08, 0.08, 0.09, k.mat('hot'), [p[0], p[1] + 0.19, p[2]], { seg: 14 }); }
    k.swarm(18, k.dot(0.13), k.mat('light', { glow: 0.5, opacity: 0.32, flat: false }), (o, i, u, q) => { const p = teas[i % 3], t = fract(u * 4 + i / 18 + q[0] * 0.1); o.position.set(p[0] + Math.sin(TAU * (t + q[1])) * 0.08, p[1] + 0.2 + t * 0.9, p[2]); o.scale.setScalar(Math.sin(Math.PI * t) * (0.6 + q[2] * 0.5)); });
    const posts = [0.6, 0.9].map((lap) => at(lap, 4.98)); posts.forEach((p) => { k.cyl(0.11, 0.13, 5.2, wood, [p[0], 2.6, p[2]]); k.ball(0.2, k.mat('hot'), [p[0], 5.28, p[2]]); });
    const rope = (t) => [lerp(posts[1][0], posts[0][0], t), 5.1 - 4 * t * (1 - t) * 0.45, lerp(posts[1][2], posts[0][2], t)]; k.tube([0, 0.25, 0.5, 0.75, 1].map(rope), 0.035, dark);
    const lanterns = [0.1, 0.3, 0.5, 0.7, 0.9].map((t, i) => { const g = k.group(rope(t)); k.ball(0.42, k.lit(i % 2 ? 'glow' : 'hot', 1.15), [0, -0.62, 0], { parent: g, s: [1, 1.12, 1] }); for (const y of [-0.14, -1.1]) k.cyl(0.2, 0.2, 0.1, dark, [0, y, 0], { parent: g }); return g; });

    return {
      parts: { belt, plates, chef, hat, lanterns, TOP, LAPS },
      frame: { center: [0, 1.72, 0], w: 11.5, h: 11.4 },
      view: { el: 29, fov: 20 }, sway: 7, shadow: 8.5, keyAt: [-4, 13, 11],
      update(u) {
        const turn = u * LAPS + START; belt.rotation.y = turn * TAU;
        let seen = 0;
        riders.forEach(({ g, seat, a, bed, suit, slab, slot }, i) => {
          const lap = turn + slot / SLOTS, d = wrap(lap - GATE) * TAU * R; // distance past the middle of the hatch
          const sushi = Math.floor(lap - GATE) % 2 === 1;
          const duck = smooth(-1.95, -1.2, d) * smooth(1.75, 1.15, d), up = smooth(1.2, 1.7, d) * smooth(2.7, 1.9, d);
          const face = 0.5 * Math.cos((fract(lap) - GATE) * TAU);
          seat.rotation.y = face - lap * TAU; bed.visible = suit.visible = sushi;
          a.group.position.y = sushi ? 0.12 : 0;
          a.group.scale.set(1.75 * lerp(1, 0.84, duck), 1.75 * lerp(1, 0.72, duck), 1.75 * lerp(1, 0.9, duck)); slab.rotation.x = -0.14 - 0.3 * duck; slab.scale.y = 1 - 0.45 * duck;
          a.pose({ squash: 0.85 * duck - 0.35 * up, arms: up * 0.9 + (sushi ? 0.12 : 0), pitch: -0.2 * duck, wave: null, walk: null, roll: 0.05 * Math.sin(TAU * (u * 8 + i / 3)) * (1 - duck), blink: fract(u * 4 + 0.13) < 0.04 });
          if (i === 0) seen = sushi ? 1 : 0;
        });

        // each strip is shoved along by whoever is under it, then flaps itself quiet
        strips.forEach((s) => {
          let push = 0;
          riders.forEach(({ slot }) => { const d = wrap(u * LAPS + START + slot / SLOTS - s.lap) * TAU * R, side = 1 - 0.28 * Math.abs(s.x); push += d < 0.55 ? 1.5 * side * smooth(-1.05, -0.1, d) * smooth(0.56, 0.5, d) : 0; if (d >= 0.5) push += 1.5 * side * smooth(0.5, 0.55, d) * Math.exp(-(d - 0.55) * 0.9) * Math.cos((d - 0.55) * 3.1) * smooth(8, 5, d); });
          const idle = 0.05 * Math.sin(TAU * (u * LAPS * SLOTS + s.i / 5));
          s.up.rotation.x = -(push * 0.75 + idle); s.low.rotation.x = -(push * 0.3 + idle);
        });

        // the chef: follows the cat to his limit, then whips round to wait at the curtain
        const p = fract(turn - 0.02), hold = 0.62, back = smooth(0.7, 0.8, p), yaw = lerp((Math.min(p, hold) - 0.25) * TAU * 0.86, (GATE - 0.25) * TAU * 0.86, back);
        const early = p < GATE ? (GATE - 0.25) * TAU * 0.86 : yaw, shock = pulse(u, 0.456, 0.016, 0.16), huh = pulse(u, 0.956, 0.02, 0.12);
        head.rotation.set(0.12 - 0.2 * shock, early, 0.2 * huh); torso.rotation.y = early * 0.16;
        hat.position.y = 1.0 + 0.75 * shock; hat.rotation.z = 0.35 * shock * Math.sin(TAU * u * 12);
        const blink = fract(u * 3 + 0.4) < 0.035 ? 0.2 : 1; eyes.forEach((e) => e.scale.set(1 + 0.5 * shock, 1.4 * blink * (1 + 0.5 * shock), 0.6));
        brows.forEach((b, i) => { b.position.y = 0.92 + 0.2 * shock + (i ? 0.1 * seen : 0); b.rotation.z = (i ? -1 : 1) * (-0.22 + 0.5 * shock); });
        tache.forEach((m, i) => { m.rotation.z = (i ? -1 : 1) * (0.28 - 0.5 * shock + 0.06 * Math.sin(TAU * u * 9)); });
        const work = smooth(0.02, 0.06, u) * smooth(0.27, 0.22, u) + smooth(0.6, 0.64, u) * smooth(0.82, 0.77, u), chop = work * Math.abs(Math.sin(TAU * u * 14));
        armR.rotation.set(-1.02 - 0.42 * chop - 0.9 * shock, 0, -0.25 + 0.5 * shock); knife.rotation.x = 0.75 + 0.1 * chop;
        armL.rotation.set(-1.0 - 0.9 * shock, 0, 0.32 - 0.8 * shock);
        lanterns.forEach((l, i) => { l.rotation.z = 0.09 * Math.sin(TAU * (u * 3 + i / 5)); l.rotation.x = 0.05 * Math.sin(TAU * (u * 2 + i / 4)); });
      },
    };
  },
};
