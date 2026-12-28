import * as THREE from 'three';
import { TAU, fract, pulse } from './math.js';
import { PALETTES } from './palettes.js';
import { STYLES, styleHead } from './styles.js';
import { makeKit } from './kit.js';
import { TINT, makeActor } from './actor.js';
import { FORMATS } from './lists.js';

export { FORMATS };
const QUAD = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

function palArray(pal, extra = []) {
  const out = [], add = (c) => { if (out.length < 48) out.push(new THREE.Vector3(c.r, c.g, c.b)); };
  const bg = new THREE.Color(pal.bg), W = new THREE.Color(1, 1, 1); add(bg); add(new THREE.Color(pal.bg2)); add(bg.clone().lerp(new THREE.Color(pal.bg2), 0.5));
  const dark = new THREE.Color(pal.amb).multiplyScalar(0.06);
  for (const [k, steps] of [['ground', [0.12, 0.32, 0.62, 1]], ['ground2', [0.15, 0.5, 1]], ['stone', [0.15, 0.4, 0.7, 1]], ['leaf', [0.15, 0.4, 0.75, 1.15]], ['leaf2', [0.2, 0.5, 1]], ['water', [0.15, 0.4, 0.8, 1.3]], ['foam', [0.6, 1]], ['glow', [0.35, 0.7, 1]], ['hot', [0.2, 0.55, 1]], ['wood', [0.2, 0.5, 1]], ['light', [0.4, 0.75, 1]], ['body', [0.7, 1]]])
    for (const s of steps) { const c = new THREE.Color(pal[k]).multiplyScalar(Math.min(s, 1)); if (s < 1) c.lerp(dark, 0.22 * (1 - s)); if (s > 1) c.lerp(W, s - 1); add(c); }
  for (const c of extra) { add(c); add(c.clone().multiplyScalar(0.55)); }
  return out;
}

function glyphs() {
  const chars = [' ', '.', ':', '-', '~', '=', '+', 'c', 'o', 'x', '%', '8', '&', '#', 'M', '@'], w = 36, h = 60, cv = typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas'); cv.width = w * 16; cv.height = h;
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, h); g.fillStyle = '#fff'; g.font = `700 ${h * 0.86}px Menlo, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
  chars.forEach((c, i) => g.fillText(c, w * (i + 0.5), h * 0.54));
  const t = new THREE.CanvasTexture(cv); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; return t;
}

/** One renderer that many loops can draw with: browsers only allow a page a handful of them. */
export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

/**
 * recipe -> { draw(u), recipe, width, height, dispose() }
 * With a `shared` renderer the loop draws into the bottom left corner of that renderer's canvas.
 */
export function createEngine(canvas, recipe, place, shared) {
  const [bw, bh] = recipe.size ?? FORMATS[recipe.format], sc = recipe.scale ?? 1, W = Math.round(bw * sc), H = Math.round(bh * sc);
  const style = STYLES[recipe.style], pal = { ...PALETTES[recipe.palette], ...(recipe.colors ?? {}) };
  const renderer = shared ?? createRenderer(canvas); if (!shared) renderer.setSize(W, H, false);

  const cell = (recipe.cell ?? style.cell) * sc, grid = style.glyph ? [Math.round(W / (style.glyph[0] * sc)), Math.round(H / (style.glyph[1] * sc))] : [Math.round(W / cell), Math.round(H / cell)];
  const scene = new THREE.Scene(), world = new THREE.Group(); scene.add(world);
  const kit = makeKit(world, pal, recipe.seed, { noise: place.id !== 'endless' }); kit.shared.uGrid.value.set(...grid);
  const cam = new THREE.PerspectiveCamera(24, W / H, 1, 200); cam.layers.enable(1);

  // light rig, tinted by the palette
  const key = new THREE.DirectionalLight(kit.c.key, pal.keyI * (recipe.light ?? 1)); key.position.set(-9, 16, 11); key.castShadow = true; key.shadow.mapSize.setScalar(shared ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05;
  const hemi = new THREE.HemisphereLight(kit.c.amb, kit.mixc('amb', 'ground2', 0.7), pal.ambI * 1.5 * (recipe.light ?? 1)); world.add(key, key.target, hemi);

  const crew = Math.max(1, recipe.crew ?? 1), cast = Array.isArray(recipe.actor) ? recipe.actor : [recipe.actor];
  // Live input. Stays neutral for exports, so rendered files never depend on it.
  const live = { az: 0, el: 0, zoom: 1, before: null, after: null, turn: 0, day: 0, fish: null, sea: null, rain: null, stir: 0, swirl: 0, churn: 0, storm: 0, train: 0, swing: 0, bend: 0, rocket: 0, rooms: null, letters: null, isles: null }, everyone = [];
  const ctx = {
    live,
    ...kit, kit, pal, recipe, key, hemi, cam, THREE, world,
    /** how strongly any crew member is at story moment `at` */
    beat: (u, at, a, d) => { let m = 0; for (let i = 0; i < crew; i++) m = Math.max(m, pulse(fract(u + i / crew), at, a, d)); return m; },
    extra: (kind, color) => { const a = makeActor(kit, kind ?? cast[cast.length - 1], color); world.add(a.group); a.group.userData.actor = a; everyone.push(a.group); return a; },
  };
  const film = place.build(ctx), S0 = film.actorScale ?? 1;
  const b = film.shadow ?? 14; Object.assign(key.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: 1, far: 60 });
  if (film.keyAt) key.position.set(...film.keyAt);
  const actors = film.story && film.selfCast !== true ? Array.from({ length: crew }, (_, i) => { const a = makeActor(kit, cast[i % cast.length], i && cast.length === 1 && recipe.crewColors ? recipe.crewColors[i % recipe.crewColors.length] : undefined); world.add(a.group); a.group.userData.actor = a; everyone.push(a.group); return a; }) : [];

  const view = { az: 0, el: 16, fov: 22, ...film.view }; if (recipe.view) Object.assign(view, recipe.view);
  const frame = film.frame, fr = frame[recipe.format] ?? frame;
  cam.fov = view.fov;
  const place3 = (u) => {
    const az = ((view.az + (recipe.sway ?? view.sway ?? 0) * Math.sin(u * TAU) + (recipe.orbit ?? view.orbit ?? 0) * 360 * u + live.az) * Math.PI) / 180, el = (Math.min(85, Math.max(1, view.el + live.el)) * Math.PI) / 180;
    const t = Math.tan((view.fov * Math.PI) / 360), z = (recipe.zoom ?? 1) * live.zoom, dist = Math.max(fr.h / 2 / t, fr.w / 2 / t / (W / H)) / z, c = fr.center;
    cam.position.set(c[0] + dist * Math.sin(az) * Math.cos(el), c[1] + dist * Math.sin(el), c[2] + dist * Math.cos(az) * Math.cos(el)); cam.lookAt(...c);
    const R = film.depth ?? 26; cam.near = Math.max(0.5, dist - R); cam.far = dist + R; cam.updateProjectionMatrix();
  };

  const filt = style.smooth ? THREE.LinearFilter : THREE.NearestFilter;
  const mk = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: filt, magFilter: filt, ...o });
  const rtC = mk(...grid, { samples: style.smooth ? 4 : 0, depthTexture: new THREE.DepthTexture(...grid, THREE.UnsignedIntType) }), rtN = mk(...grid, { samples: 0 }), rtR = mk(...grid, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const bw2 = 270, bh2 = Math.round((270 * H) / W), rtB = [0, 1].map(() => mk(bw2, bh2, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }));
  const nmat = new THREE.MeshNormalMaterial();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
  const blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } }, vertexShader: QUAD, fragmentShader: `uniform sampler2D t;uniform vec2 d;uniform float th;varying vec2 vUv;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-7;i<=7;i++){float g=exp(-float(i*i)/18.);vec3 c=min(texture2D(t,vUv+d*float(i)).rgb,vec3(4.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th+.5,l);}s+=c*g;w+=g;}gl_FragColor=vec4(s/w,1.);}` });
  const tints = [...new Set([...cast, ...(film.cast ?? [])])].map((a) => TINT[a]).filter(Boolean).map((h) => new THREE.Color(h)), pa = palArray(pal, tints), palN = pa.length, inks = recipe.inks ?? style.inks ?? [pal.bg, pal.light], hx = (i) => { const c = new THREE.Color(inks[i] ?? inks[0]).convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); };
  while (pa.length < 48) pa.push(new THREE.Vector3());
  const fin = new THREE.ShaderMaterial({
    uniforms: { tC: { value: rtC.texture }, tN: { value: rtN.texture }, tD: { value: rtC.depthTexture }, tB: { value: rtB[1].texture }, tG: { value: style.glyph ? glyphs() : null }, uRes: { value: new THREE.Vector2(W, H) }, uGrid: { value: new THREE.Vector2(...grid) }, uCell: { value: cell }, uU: { value: 0 }, uNear: { value: 1 }, uFar: { value: 100 }, uPal: { value: pa }, uPalN: { value: palN }, uGlow: { value: recipe.glow ?? style.glow }, uDither: { value: recipe.dither ?? style.dither ?? 0 }, uInk: { value: hx(0) }, uPaper: { value: hx(1) }, uA1: { value: hx(2) }, uA2: { value: hx(3) }, uA3: { value: hx(4) } },
    vertexShader: QUAD, fragmentShader: styleHead + style.frag,
  });
  const pass = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(qs, qc); };

  function draw(u) {
    u = fract(u); kit.shared.uU.value = u; place3(u);
    film.update?.(u); kit.swarms.forEach((f) => f(u));
    actors.forEach((a, i) => {
      const w = fract(u + i / crew), s = film.story(w, i), p = s.p; a.group.visible = !s.hide; a.group.position.set(...p); a.group.scale.setScalar(S0 * (s.scale ?? 1));
      if (s.face == null) { const q = film.story(fract(w + 0.004), i).p; const dx = q[0] - p[0], dz = q[2] - p[2]; a.last = Math.hypot(dx, dz) > 1e-3 ? Math.atan2(dx, dz) * (film.turn ?? 0.62) : a.last ?? 0; a.group.rotation.y = a.last; } else a.group.rotation.y = s.face;
      a.pose({ blink: Math.floor(w * 40) % 13 === 5, ...s.pose });
    });
    live.before?.(u);
    renderer.shadowMap.autoUpdate = true;
    if (kit.waters.length) {
      const { y } = kit.waters[0]; world.scale.y = -1; world.position.y = 2 * y; kit.waters.forEach((w) => (w.mesh.visible = false));
      renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), y + 0.02)]; renderer.setRenderTarget(rtR); renderer.setClearColor(kit.c.bg, 1); renderer.clear(); renderer.render(scene, cam);
      renderer.clippingPlanes = []; world.scale.y = 1; world.position.y = 0; kit.waters.forEach((w) => (w.mesh.visible = true)); kit.shared.uReflect.value = rtR.texture;
    }
    renderer.setRenderTarget(rtC); renderer.setClearColor(kit.c.bg, 1); renderer.clear(); renderer.render(scene, cam);
    if (style.normals) { renderer.shadowMap.autoUpdate = false; cam.layers.disable(1); scene.overrideMaterial = nmat; renderer.setRenderTarget(rtN); renderer.setClearColor(0x8080ff, 1); renderer.clear(); renderer.render(scene, cam); scene.overrideMaterial = null; cam.layers.enable(1); }
    if (fin.uniforms.uGlow.value > 0) {
      const B = blur.uniforms; const go = (t, d, th, rt) => { B.t.value = t; B.d.value.set(...d); B.th.value = th; pass(blur, rt); };
      go(rtC.texture, [1 / bw2, 0], recipe.bloomAt ?? 0.62, rtB[0]); go(rtB[0].texture, [0, 1 / bh2], 0, rtB[1]); go(rtB[1].texture, [1.6 / bw2, 0], 0, rtB[0]); go(rtB[0].texture, [0, 1.6 / bh2], 0, rtB[1]);
    }
    fin.uniforms.uU.value = u; fin.uniforms.uNear.value = cam.near; fin.uniforms.uFar.value = cam.far; if (shared) { renderer.setRenderTarget(null); renderer.setViewport(0, 0, W, H); } pass(fin, null); live.after?.();
  }
  /** Compiles every shader without waiting on it, so the first draw doesn't stall. */
  async function ready() {
    const all = [renderer.compileAsync(scene, cam)];
    for (const m of [fin, blur]) { quad.material = m; all.push(renderer.compileAsync(qs, qc)); }
    if (style.normals) { scene.overrideMaterial = nmat; all.push(renderer.compileAsync(scene, cam)); scene.overrideMaterial = null; }
    await Promise.all(all);
  }
  return { draw, ready, recipe, width: W, height: H, renderer, film, live, cam, world, kit, everyone, place, gone: false, dispose() {
    if (this.gone) return; this.gone = true;
    if (!shared) { renderer.dispose(); renderer.forceContextLoss?.(); return; }
    const used = new Set([rtC, rtC.depthTexture, rtN, rtR, ...rtB, nmat, quad.geometry, blur, fin, kit.shared.uNoise.value, fin.uniforms.tG.value, key.shadow.map]);
    scene.traverse((m) => { if (m.isInstancedMesh) used.add(m); if (m.geometry) used.add(m.geometry); if (m.material) used.add(m.material); });
    used.forEach((x) => x?.dispose());
  } };
}
