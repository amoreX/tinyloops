import * as THREE from 'three';
import { TAU, fract, lerp, rng, makeNoise, smooth, clamp } from './math.js';

/** Tileable 4-octave noise texture: integer scrolls per loop are seamless. */
function noiseTexture(seed, n = 128) {
  const r = rng(seed + 5), d = new Float32Array(n * n * 4);
  for (let ch = 0; ch < 4; ch++) {
    const oct = [8, 16, 32, 64].map((f) => ({ f, g: Float32Array.from({ length: f * f }, () => r()) }));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let s = 0, a = 0.5;
      for (const { f, g } of oct) {
        const X = (x / n) * f, Y = (y / n) * f, i = Math.floor(X), j = Math.floor(Y), u = smooth(0, 1, X - i), v = smooth(0, 1, Y - j);
        const at = (p, q) => g[(q % f) * f + (p % f)];
        s += a * lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v); a *= 0.5;
      }
      d[(y * n + x) * 4 + ch] = clamp((s / 0.9375 - 0.5) * 1.6 + 0.5);
    }
  }
  const b = Uint8Array.from(d, (v) => v * 255);
  const t = new THREE.DataTexture(b, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

export function makeKit(scene, pal, seed, opts = {}) {
  const r = rng(seed), noise = makeNoise(seed);
  const c = Object.fromEntries(Object.entries(pal).filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, new THREE.Color(v)]));
  const shared = { uU: { value: 0 }, uNoise: { value: opts.noise === false ? null : noiseTexture(seed) }, uGrid: { value: new THREE.Vector2(1, 1) }, uReflect: { value: null }, uFade: { value: new THREE.Vector4(0, 0, 1e5, 1e6) }, uBg: { value: c.bg.clone() } };
  const waters = [], swarms = [];
  const col = (v) => (v instanceof THREE.Color ? v : c[v] ? c[v] : new THREE.Color(v));
  const mixc = (a, b, k) => col(a).clone().lerp(col(b), k);
  const shade = (a, k) => col(a).clone().multiplyScalar(k);
  const V = (p) => (p.isVector3 ? p : new THREE.Vector3(...p));

  const kit = {
    THREE, r, noise, c, col, mixc, shade, V, scene, shared, waters, swarms, pal,

    mat(color, o = {}) {
      const { glow = 0, flat = true, double, opacity, vertex, emissive } = o;
      const m = new THREE.MeshLambertMaterial({ color: vertex ? 0xffffff : col(color), flatShading: flat, vertexColors: !!vertex, side: double ? THREE.DoubleSide : THREE.FrontSide });
      if (glow) { m.emissive = col(emissive ?? color).clone(); m.emissiveIntensity = glow; }
      if (opacity != null) { m.transparent = true; m.opacity = opacity; m.depthWrite = false; }
      m.onBeforeCompile = (s) => {
        s.uniforms.uFade = shared.uFade; s.uniforms.uBg = shared.uBg;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wpF = vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwpF = instanceMatrix*wpF;\n#endif\nvWp=(modelMatrix*wpF).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform vec4 uFade; uniform vec3 uBg;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uBg, smoothstep(uFade.z,uFade.w,length((vWp.xz-uFade.xy)*vec2(1.,1.25))));');
      };
      return m;
    },
    /** unlit glow; `hdr` > 1 blooms */
    lit(color, hdr = 1.6, o = {}) {
      const m = new THREE.MeshBasicMaterial({ color: col(color).clone().multiplyScalar(hdr), side: o.double ? THREE.DoubleSide : THREE.FrontSide });
      if (o.opacity != null) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
      if (o.add) { m.blending = THREE.AdditiveBlending; m.transparent = true; m.depthWrite = false; }
      return m;
    },
    group(p = [0, 0, 0], parent = scene) { const g = new THREE.Group(); g.position.set(...p); parent.add(g); return g; },
    mesh(geo, mat, p = [0, 0, 0], o = {}) {
      const m = new THREE.Mesh(geo, mat); m.position.set(...p);
      if (o.rot) m.rotation.set(...o.rot);
      if (o.s != null) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s);
      m.castShadow = o.cast ?? !mat.transparent; m.receiveShadow = o.receive ?? true;
      if (mat.transparent || o.noLine) m.layers.set(1);
      (o.parent ?? scene).add(m); return m;
    },
    box: (w, h, d, mat, p, o) => kit.mesh(new THREE.BoxGeometry(w, h, d), mat, p, o),
    ball: (rad, mat, p, o = {}) => kit.mesh(new THREE.IcosahedronGeometry(rad, o.detail ?? 3), mat, p, o),
    cyl: (r0, r1, h, mat, p, o = {}) => kit.mesh(new THREE.CylinderGeometry(r0, r1, h, o.seg ?? 16, 1, !!o.open), mat, p, o),
    cone: (rad, h, mat, p, o = {}) => kit.mesh(new THREE.ConeGeometry(rad, h, o.seg ?? 12), mat, p, o),
    lathe: (pts, mat, p, o = {}) => kit.mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), o.seg ?? 28), mat, p, o),
    curve: (pts, closed = false, tension = 0.5) => new THREE.CatmullRomCurve3(pts.map(V), closed, 'catmullrom', tension),
    tube: (pts, rad, mat, o = {}) => kit.mesh(new THREE.TubeGeometry(kit.curve(pts, o.closed), o.seg ?? 32, rad, o.sides ?? 6, !!o.closed), mat, [0, 0, 0], o),

    rockGeo(rad, detail = 3, rough = 0.35, squash = [1, 1, 1]) {
      const g = new THREE.IcosahedronGeometry(rad, detail), p = g.attributes.position, o = r() * 50;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) / rad, y = p.getY(i) / rad, z = p.getZ(i) / rad;
        const k = 1 + rough * 1.6 * noise.fbm(x * 1.1 + o, y * 1.1, z * 1.1 - o, 3);
        p.setXYZ(i, x * k * rad * squash[0], y * k * rad * squash[1], z * k * rad * squash[2]);
      }
      g.computeVertexNormals(); return g;
    },
    rock: (rad, mat, p, o = {}) => { const m = kit.mesh(kit.rockGeo(rad, o.detail ?? 2, o.rough ?? 0.35, o.squash), mat, p, { rot: [0, r() * TAU, 0], ...o }); m.userData.kind = 'rock'; m.userData.size = rad; return m; },

    /** Height field. fn(x,z) -> height, or [height, Color] */
    terrain(w, d, sx, sz, fn, mat, p = [0, 0, 0], o = {}) {
      const g = new THREE.PlaneGeometry(w, d, sx, sz); g.rotateX(-Math.PI / 2);
      const pos = g.attributes.position, cols = new Float32Array(pos.count * 3); let any = false;
      for (let i = 0; i < pos.count; i++) {
        const v = fn(pos.getX(i), pos.getZ(i));
        if (Array.isArray(v)) { any = true; pos.setY(i, v[0]); cols.set([v[1].r, v[1].g, v[1].b], i * 3); } else pos.setY(i, v);
      }
      if (any) g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      g.computeVertexNormals(); return kit.mesh(g, mat, p, o);
    },

    /** Flat ribbon along a curve. uv.y runs along the length, for flow(). */
    ribbon(curve, width, side, mat, o = {}) {
      const n = o.seg ?? 160, pos = [], uv = [], idx = [], len = curve.getLength(); side = V(side).clone().normalize();
      for (let i = 0; i <= n; i++) {
        const k = i / n, p = curve.getPoint(k), w = (typeof width === 'function' ? width(k) : width) / 2;
        const sd = typeof o.sideAt === 'function' ? V(o.sideAt(k)).normalize() : side, bow = o.bow ?? 0.12;
        for (let j = 0; j <= 4; j++) { const s = j / 2 - 1; pos.push(p.x + sd.x * w * s, p.y + sd.y * w * s - bow * s * s, p.z + sd.z * w * s); uv.push(j / 4, k * len); }
        if (i < n) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      return kit.mesh(g, mat, [0, 0, 0], { cast: false, ...o });
    },
    /** Streaky moving liquid. `tiles` integer texture lengths travelled per loop. */
    flow(deep, mid, foam, o = {}) {
      return new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { ...shared, uA: { value: col(deep) }, uB: { value: col(mid) }, uC: { value: col(foam) }, uT: { value: o.tiles ?? 6 }, uS: { value: new THREE.Vector2(...(o.scale ?? [0.28, 0.045])) }, uH: { value: o.hdr ?? 1.15 } },
        vertexShader: `varying vec2 vUv; varying vec3 vWp; void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vWp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader: `uniform sampler2D uNoise;uniform float uU,uT,uH;uniform vec2 uS;uniform vec3 uA,uB,uC;varying vec2 vUv;varying vec3 vWp;
        void main(){ float a=texture2D(uNoise,vec2(vUv.x*uS.x,vUv.y*uS.y-uU*uT)).r; float b=texture2D(uNoise,vec2(vUv.x*uS.x*2.3+.4,vUv.y*uS.y*2.-uU*uT*2.)).g;
          float s=a*.62+b*.38; float e=abs(vUv.x-.5)*2.; vec3 c=mix(uA,uB,smoothstep(.3,.5,s)); c=mix(c,uC*uH,smoothstep(.54,.62,s+(1.-e)*.05)); c=mix(c,uA*.8,smoothstep(.75,1.,e)*.6);
          gl_FragColor=vec4(c,1.);}`,
      });
    },

    /** Mirror water at height y. Ripples: [x, z, start] in loop time. */
    water(w, d, y, p, o = {}) {
      const ripples = (o.ripples ?? []).slice(0, 8); while (ripples.length < 8) ripples.push([0, 0, -1]);
      const m = new THREE.ShaderMaterial({
        uniforms: { ...shared, uDeep: { value: col(o.deep ?? mixc('water', 'bg', 0.72)) }, uFoam: { value: col(o.foam ?? 'foam') }, uMir: { value: o.mirror ?? 0.65 }, uGl: { value: o.glint ?? 0.62 }, uRip: { value: ripples.map((q) => new THREE.Vector3(...q)) }, uRad: { value: o.radius ?? 4 }, uTap: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -1, 1)) } },
        vertexShader: `varying vec3 vWp; void main(){vec4 w=modelMatrix*vec4(position,1.);vWp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader: `uniform sampler2D uNoise,uReflect;uniform float uU,uMir,uGl,uRad;uniform vec2 uGrid;uniform vec3 uDeep,uFoam,uBg;uniform vec4 uFade;uniform vec3 uRip[8];uniform vec4 uTap[8];varying vec3 vWp;
        void main(){ vec2 q=vWp.xz; float n=texture2D(uNoise,q*vec2(.03,.11)+vec2(uU,uU*2.)).r; float n2=texture2D(uNoise,q*vec2(.05,.16)-vec2(uU,uU)).g;
          vec2 s=gl_FragCoord.xy/uGrid; vec3 rf=texture2D(uReflect,s+vec2((n-.5)*.03,(n2-.5)*.012)).rgb;
          vec3 c=mix(uDeep,rf*.8+uDeep*.3,uMir); float g=smoothstep(uGl,uGl+.03,(n+n2)*.5); c=mix(c,uFoam,g*.8);
          for(int i=0;i<8;i++){ if(uRip[i].z<0.) continue; float t=fract(uU-uRip[i].z); if(t>.22) continue; float dd=length((q-uRip[i].xy)*vec2(1.,1.15)); float R=t/.22*uRad; float ring=smoothstep(.14,.0,abs(dd-R))+.7*smoothstep(.1,.0,abs(dd-R*.55)); c=mix(c,uFoam*1.1,ring*(1.-t/.22)); }
          for(int i=0;i<8;i++){ float t=uTap[i].z; if(t<0.||t>1.) continue; float dd=length((q-uTap[i].xy)*vec2(1.,1.15)); float R=sqrt(t)*uRad*uTap[i].w; float ring=smoothstep(.16,.0,abs(dd-R))+.7*smoothstep(.1,.0,abs(dd-R*.6)); c=mix(c,uFoam*1.2,clamp(ring*(1.-t),0.,1.)); }
          c=mix(c,uBg,smoothstep(uFade.z,uFade.w,length((q-uFade.xy)*vec2(1.,1.25))));
          gl_FragColor=vec4(c,1.);}`,
      });
      const g = o.round ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
      const mesh = kit.mesh(g, m, [p[0], y, p[1]], { cast: false }); waters.push({ mesh, y }); return mesh;
    },

    /** n instances placed analytically each frame: fn(obj, i, u, rand[6]) ; return false to hide */
    swarm(n, geo, mat, fn, o = {}) {
      const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = !!o.cast; if (!o.line) m.layers.set(1);
      const rand = Array.from({ length: n }, () => Array.from({ length: 6 }, () => r())), d = new THREE.Object3D();
      if (o.colors) { for (let i = 0; i < n; i++) m.setColorAt(i, col(o.colors[i % o.colors.length])); }
      const zero = new THREE.Matrix4().makeScale(0, 0, 0); (o.parent ?? scene).add(m);
      swarms.push((u) => { for (let i = 0; i < n; i++) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); if (fn(d, i, u, rand[i], m) === false) m.setMatrixAt(i, zero); else { d.updateMatrix(); m.setMatrixAt(i, d.matrix); } } m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
      return m;
    },
    bit: (s = 0.1) => new THREE.BoxGeometry(s, s, s),
    dot: (s = 0.1) => new THREE.IcosahedronGeometry(s, 1),

    point(color, intensity, dist, p, parent = scene) { const l = new THREE.PointLight(col(color), intensity * 8, dist, 1.4); l.position.set(...p); parent.add(l); return l; },

    sky(o = {}) {
      const u = { ...shared, uTop: { value: col(o.top ?? 'bg2').clone() }, uBot: { value: col(o.bottom ?? 'bg').clone() }, uStars: { value: o.stars ?? 0 }, uStarC: { value: col(o.starColor ?? 'light') }, uSun: { value: new THREE.Vector3(...(o.sun ?? [0, 0, 0])) }, uSunC: { value: col(o.sunColor ?? 'glow').clone() }, uBands: { value: o.bands ?? 0 }, uLow: { value: o.starsAbove ?? -1 } };
      const m = new THREE.ShaderMaterial({
        depthTest: false, depthWrite: false, uniforms: u, vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,.9999,1.);}`,
        fragmentShader: `uniform vec2 uGrid;uniform float uStars,uU,uBands,uLow;uniform vec3 uTop,uBot,uStarC,uSun,uSunC;varying vec2 v;
        float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        void main(){ float a=uGrid.x/uGrid.y; float y=v.y*.5+.5; if(uBands>0.) y=floor(y*uBands+.5)/uBands; vec3 c=mix(uBot,uTop,smoothstep(0.,1.,y));
          if(uSun.z>0.){ vec2 d=(v-uSun.xy)*vec2(max(a,1.),1./min(a,1.)); float l=length(d); c=mix(c,uSunC,smoothstep(uSun.z,uSun.z-.012,l)); }
          if(uStars>0.){ vec2 q=(v*.5+.5)*vec2(a,1.)*34.*max(1.,1./a)*.62; vec2 id=floor(q); vec2 f=fract(q); float k=h(id+3.); if(k<uStars){ vec2 pp=vec2(h(id+7.),h(id+9.))*.7+.15; float px=34.*max(1.,1./a)*.62/uGrid.y; float tw=.5+.5*sin(6.28318*(uU*floor(1.+h(id)*4.)+h(id+1.))); vec2 dd=abs(f-pp); if(max(dd.x,dd.y)<px*.55*(k<uStars*.12?2.:1.)) c=mix(c,uStarC,(.2+.55*tw)*smoothstep(uLow-.02,uLow+.12,v.y*.5+.5)); } }
          gl_FragColor=vec4(c,1.);}`,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); mesh.frustumCulled = false; mesh.renderOrder = -1000; mesh.layers.set(1); mesh.userData.sky = true; scene.add(mesh);
      return u;
    },

    // ---- props ---------------------------------------------------------------
    mushroom(p, s, cap, o = {}) {
      const g = kit.group(p, o.parent), k = col(cap); g.userData.kind = 'mushroom'; g.scale.setScalar(s); g.rotation.set(-(o.lean ?? 0), 0, o.tilt ?? 0);
      kit.lathe([[0.2, 0], [0.17, 0.5], [0.24, 1.05]], kit.mat(shade(k, 0.55), { glow: 0.2 }), [0, 0, 0], { parent: g, seg: 12 });
      kit.lathe([[1.0, 0.95], [1.08, 1.06], [0.98, 1.24], [0.62, 1.46], [0, 1.54]], kit.mat(k, { glow: o.glow ?? 0.35, flat: false }), [0, 0, 0], { parent: g });
      const gill = kit.group([0, 0.98, 0], g), gm = kit.lit(o.gill ?? mixc(k, 'light', 0.6), o.hdr ?? 1.0);
      kit.mesh(new THREE.CircleGeometry(1.0, 24), kit.mat(shade(k, 0.45), { double: true, glow: 0.3 }), [0, 0.01, 0], { parent: gill, rot: [Math.PI / 2, 0, 0], cast: false });
      const n = 18; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; kit.box(0.62, 0.05, 0.055, gm, [Math.cos(a) * 0.62, -0.015, Math.sin(a) * 0.62], { parent: gill, rot: [0, -a, 0], cast: false }); }
      return g;
    },
    pine(p, s, leaf = 'leaf', o = {}) {
      const g = kit.group(p, o.parent); g.userData.kind = 'pine'; g.scale.setScalar(s); g.rotation.y = r() * 6;
      kit.cyl(0.12, 0.16, 0.6, kit.mat('wood'), [0, 0.3, 0], { parent: g, seg: 7 });
      for (let i = 0; i < 3; i++) { const w = 0.85 - i * 0.2, y = 0.85 + i * 0.55; kit.cone(w, 0.95, kit.mat(leaf), [0, y, 0], { parent: g, seg: 9, rot: [0, i, 0] }); if (o.snow) kit.cone(w * 0.72, 0.6, kit.mat(o.snow), [0, y + 0.22, 0], { parent: g, seg: 9, rot: [0, i + 0.3, 0] }); }
      return g;
    },
    tree(p, s, leaf = 'leaf', o = {}) {
      const g = kit.group(p, o.parent); g.userData.kind = 'tree'; g.scale.setScalar(s);
      kit.cyl(0.1, 0.17, 1.1, kit.mat('wood'), [0, 0.5, 0], { parent: g, seg: 7 });
      const m = kit.mat(leaf); [[0, 1.5, 0, 0.72], [0.45, 1.25, 0.2, 0.46], [-0.42, 1.3, 0.1, 0.5], [0.05, 1.3, -0.4, 0.5]].forEach(([x, y, z, q]) => kit.rock(q, m, [x, y, z], { parent: g, rough: 0.2 }));
      return g;
    },
    cloud(p, s, mat, o = {}) {
      const g = kit.group(p, o.parent); g.userData.kind = 'cloud'; g.scale.setScalar(s); mat ??= kit.mat('light', { glow: 0.25, flat: false });
      [[0, 0.25, 0, 0.75], [0.8, 0.05, 0, 0.55], [-0.8, 0.05, 0.1, 0.58], [1.35, -0.1, 0, 0.35], [-1.35, -0.1, 0, 0.36], [0.35, 0.1, 0.45, 0.5], [-0.35, 0.1, 0.4, 0.5]].forEach(([x, y, z, q]) => kit.ball(q, mat, [x, y, z], { parent: g, s: [1, 0.8, 1], detail: 2, cast: o.cast }));
      return g;
    },
    house(p, s, wall = 'light', roof = 'hot', o = {}) {
      const g = kit.group(p, o.parent); g.userData.kind = 'house'; g.scale.setScalar(s); if (o.rot) g.rotation.y = o.rot;
      kit.box(1.2, 1, 1, kit.mat(wall), [0, 0.5, 0], { parent: g });
      const sh = new THREE.Shape([new THREE.Vector2(-0.8, 0), new THREE.Vector2(0.8, 0), new THREE.Vector2(0, 0.75)]);
      kit.mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.25, bevelEnabled: false }), kit.mat(roof), [0, 0.98, -0.62], { parent: g });
      kit.box(0.2, 0.5, 0.2, kit.mat('stone'), [0.38, 1.6, -0.2], { parent: g });
      kit.box(0.26, 0.5, 0.06, kit.mat('wood'), [-0.28, 0.25, 0.51], { parent: g });
      kit.box(0.32, 0.32, 0.06, kit.lit('glow', 1.5), [0.24, 0.56, 0.51], { parent: g });
      return g;
    },
  };
  return kit;
}
