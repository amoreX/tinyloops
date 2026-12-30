/*
 * What you see while a page loads: a flight through the logo. Every loop is a hole into another
 * loop, drawn in another style, and the last one opens onto the finished page.
 *
 * A plain script, so it starts before anything else has arrived. It draws in a worker (this same
 * file), because building a 3D scene holds up the page and must not hold up the flight.
 *
 *   loader.done()   the page is ready: fly out through the next loop
 */
(function () {
  const BEAT = .46, OUT = .36; // seconds per loop, and once the page is waiting. Never over 3 a second.

  const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';
  const FRAGMENT = `
precision highp float;
uniform vec2 size;      // canvas pixels
uniform float unit;     // canvas pixels per page pixel
uniform float time, at; // seconds; loops flown through
uniform float last;     // the loop that opens onto the page
uniform float seed;
uniform float bare;    // 1 + the only style wanted, with nothing behind it: for the sprites

const float C = 1.42, R = 1., PI = 3.14159265; // each half: a circle and its distance from the middle
const float RUNNERS = 9.;

float hash(float n) { return fract(sin(n * 91.7 + seed) * 4375.85); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
float bayer(vec2 a) { return bayer2(a * .25) / 16. + bayer2(a * .5) / 4. + bayer2(a); }

// The way round the infinity sign. x: distance to the line. y: how far along it. zw: which way is out.
float whole;
vec4 path(vec2 p, float fat) {
  float L = sqrt(C * C - R * R), f = asin(R / C), bend = R * (PI + 2. * f);
  whole = 4. * L + 2. * bend;
  float side = p.x < 0. ? -1. : 1.;
  vec2 q = vec2(abs(p.x), p.y), up = vec2(cos(f), sin(f));
  // Where the two strands cross, this one is on top.
  float over = dot(p, vec2(-up.y, up.x)), along = dot(p, up);
  if (abs(over) < fat && abs(along) < .8)
    return vec4(abs(over), along > 0. ? along : whole + along, vec2(-up.y, up.x) * sign(over));
  vec2 a = vec2(q.x, abs(q.y));
  float l = clamp(dot(a, up), 0., L), dLine = length(a - up * l);
  vec2 c = q - vec2(C, 0.);
  float angle = atan(c.y, c.x), dBend = abs(length(c) - R);
  if (abs(angle) < PI / 2. + f && dBend < dLine) {
    vec2 n = normalize(c) * sign(length(c) - R);
    return vec4(dBend, L + R * (PI / 2. + f - angle) + (side < 0. ? whole / 2. : 0.), n * vec2(side, 1.));
  }
  vec2 n = normalize(a - up * l + 1e-5) * vec2(side, q.y < 0. ? -1. : 1.);
  return vec4(dLine, (q.y > 0. ? l : 2. * L + bend - l) + (side < 0. ? whole / 2. : 0.), n);
}

struct Look { vec3 ground, tube, pop, ink; float cell; };
Look look(float s) {
  if (s < .5) return Look(vec3(.980, .976, .965), vec3(.13, .12, .11), vec3(.85, .46, .34), vec3(.13, .12, .11), 0.);      // the page itself
  if (s < 1.5) return Look(vec3(.16, .07, .29), vec3(1., .33, .56), vec3(1., .88, .35), vec3(.09, .03, .17), 7.);         // pixel
  if (s < 2.5) return Look(vec3(.24, .76, .90), vec3(1., .86, .22), vec3(1., .28, .40), vec3(.08, .07, .15), 0.);         // comic
  if (s < 3.5) return Look(vec3(.04, .05, .07), vec3(.93, .92, .85), vec3(1.), vec3(.04, .05, .07), 3.);                   // 1-bit
  if (s < 4.5) return Look(vec3(.07, .26, .62), vec3(.10, .33, .74), vec3(1., .72, .52), vec3(.93, .97, 1.), 0.);          // blueprint
  if (s < 5.5) return Look(vec3(.73, .79, .27), vec3(.29, .42, .17), vec3(.11, .20, .09), vec3(.11, .20, .09), 5.);        // handheld
  if (s < 6.5) return Look(vec3(.10, .03, .30), vec3(1., .52, .10), vec3(1., .95, .62), vec3(.30, .03, .42), 3.);          // heat camera
  return Look(vec3(.98, .33, .24), vec3(.99, .95, .87), vec3(.12, .26, .66), vec3(.12, .16, .42), 0.);                     // riso
}
// The first loop is ink on paper, like the logo. After that, a shuffled deck.
float style(float k) { return bare > .5 ? bare - 1. : k < .5 ? 0. : 1. + mod(k * 3. + floor(hash(1.) * 7.), 7.); }
float roll(float k) { return (mod(k, 2.) < .5 ? 1. : -1.) * (.75 + .7 * hash(k + 9.)); }
float hole(float k) { return hash(k + 4.) < .5 ? -C : C; }

void main() {
  bool tall = size.y > size.x;
  float corner = length(size) / 2.;
  vec2 most = (tall ? size.yx : size) / 2. / corner;
  float whole1 = .84 * min(most.x / (C + 1.36), most.y / 1.36); // a loop at rest fits the window
  float gone = 1.75, deeper = gone / whole1;                     // and passes when its hole is wider than it

  float first = floor(at), x = at - first;
  // Rest, then drop: the landing is a hard stop, with a thump.
  float drop = .05 * x + .95 * x * x * x;
  float thump = exp(-9. * x * BEATS) * cos(26. * x * BEATS) * step(bare, .5);
  float zoom = whole1 * pow(deeper, drop);

  vec4 done = vec4(0.);
  for (int i = 0; i < 5; i++) {
    float k = first + float(i), s = style(k);
    Look o = look(s);
    // Some styles draw in blocks. Everything in this loop is worked out per block.
    vec2 pixel = gl_FragCoord.xy, block = floor(pixel / (o.cell * unit + 1e-5));
    if (o.cell > 0.) pixel = (block + .5) * o.cell * unit;
    vec2 view = (pixel - size / 2.) / corner;
    if (tall) view = vec2(view.y, -view.x);

    // Out from the window to loop number k, one hole after another.
    float target = hole(first), to = roll(first + 1.);
    vec2 p = vec2(target * drop, 0.) + turn(-to * drop) * view / zoom;
    float scale = zoom;
    for (int j = 0; j < 5; j++) {
      if (j >= i) break;
      float n = first + float(j);
      p = turn(roll(n + 1.)) * (p - vec2(hole(n), 0.)) * deeper;
      scale /= deeper;
    }

    float soft = o.cell > 0. ? 1e-4 : 1.2 / (corner * scale);
    float fat = .33 * (1. + (i == 0 ? .3 * thump : 0.));
    vec4 w = path(p, fat);
    float d = w.x / fat, body = 1. - smoothstep(1. - soft / fat, 1. + soft / fat, d);
    // The very first loop is drawn on in one stroke.
    if (k < .5 && bare < .5) body *= step(w.y, whole * smoothstep(0., .26, time) * 1.01);

    vec3 n = vec3(w.zw * min(d, 1.), sqrt(max(0., 1. - d * d)));
    if (tall) n.xy = vec2(-n.y, n.x);
    float light = .5 + .5 * dot(n, normalize(vec3(-.45, .65, .62))), shine = pow(max(0., dot(n, normalize(vec3(-.35, .55, .85)))), 26.);

    // Little runners, seen from above, all late for something.
    float space = whole / RUNNERS, lap = w.y - time * 3.1 - k;
    vec2 r = vec2(mod(lap, space) - space / 2., w.x) / .27;
    float who = floor(mod(lap / space, RUNNERS)), step1 = sin(time * 30.23 + who * 2.);
    r.y *= dot(w.zw, vec2(.3, .9)) < 0. ? -1. : 1.;
    float guy = length(r * vec2(.88, 1.)) - .8;
    float feet = min(length((r - vec2(.35 * step1, .86)) * vec2(1., 1.5)), length((r - vec2(-.35 * step1, -.86)) * vec2(1., 1.5))) - .3;
    float eyes = min(length((r - vec2(.36, .3)) * vec2(1., 1.25)), length((r - vec2(.36, -.3)) * vec2(1., 1.25)));
    float edge = o.cell > 0. ? .02 : soft / .27;
    float run = (1. - smoothstep(-edge, edge, min(guy, feet))) * (k < .5 && bare < .5 ? step(.3, time) : 1.);

    // Is this inside one of the two holes, and which?
    vec2 to1 = vec2(abs(p.x) - C, p.y);
    bool through = length(to1) < R && w.x > fat * .6 || body > 0. && length(to1) < R;
    bool mine = bare < .5 && through && p.x * hole(k) > 0.;

    vec3 tube = o.tube, ground = o.ground, guyC = o.pop;
    vec2 q = gl_FragCoord.xy / unit;
    if (s < .5) {
      tube *= .75 + .55 * light; tube += shine * .55;
    } else if (s < 1.5) {
      float l = light + (bayer(block) - .45) * .34;
      tube = l > .86 ? vec3(1., .72, .72) : l > .6 ? o.tube : l > .36 ? vec3(.66, .17, .55) : vec3(.36, .10, .47);
      ground = mix(ground, vec3(.28, .12, .45), step(.72, bayer(block) * .5 + .5 * (view.y + .6)));
    } else if (s < 2.5) {
      vec2 g = fract(turn(.6) * q / 9.) - .5;
      tube = light > .52 ? o.tube : mix(o.tube, vec3(.95, .45, .15), smoothstep(.06, -.06, length(g) - .62 * sqrt(.6 - light)));
      tube = mix(tube, vec3(1.), step(.55, shine));
      tube = mix(tube, o.ink, smoothstep(.80, .84, d));
      ground *= .9 + .13 * step(.5, fract(atan(view.y, view.x) * 3.1831 + time * .2));
      ground = mix(ground, vec3(.98), .5 * smoothstep(.06, -.06, length(g) - .1 - .4 * length(view)));
    } else if (s < 3.5) {
      tube = vec3(step(bayer(block) * .92 + .04, light * light * 1.25)) * vec3(.96, .94, .86);
      tube = mix(tube, vec3(.96, .94, .86), step(.86, d));
      ground = mix(ground, vec3(.96, .94, .86), step(.985, hash2(block + floor(time * 9.))));
    } else if (s < 4.5) {
      vec2 g = abs(fract(q / 24.) - .5), h = abs(fract(q / 120.) - .5);
      float grid = .10 * step(.475, max(g.x, g.y)) + .16 * step(.493, max(h.x, h.y));
      ground = mix(ground, o.ink, grid);
      tube = mix(tube, o.ink, .5 * step(.8, fract((q.x + q.y) / 7.)) * step(light, .62));
      tube = mix(tube, o.ink, smoothstep(.86, .9, d) + (1. - smoothstep(.02, .05, d)) * step(.4, fract(w.y * 3.)));
    } else if (s < 5.5) {
      float l = light + (bayer(block) - .45) * .5;
      tube = l > .92 ? vec3(.58, .66, .20) : l > .5 ? o.tube : o.ink;
      vec2 g = step(fract(gl_FragCoord.xy / (o.cell * unit)), vec2(.16));
      ground *= 1. - .10 * max(g.x, g.y); tube = mix(tube, ground, .22 * max(g.x, g.y));
    } else if (s < 6.5) {
      float h = light * .95 + shine * .3;
      tube = h < .35 ? mix(vec3(.42, .04, .50), vec3(.86, .14, .40), h / .35) : h < .7 ? mix(vec3(.86, .14, .40), o.tube, (h - .35) / .35) : mix(o.tube, o.pop, (h - .7) / .4);
      ground = mix(ground, vec3(.55, .06, .48), .75 * exp(-2.2 * max(0., w.x - fat)));
      ground *= .9 + .1 * step(.5, fract(block.y * .5));
    } else {
      vec2 g = fract(turn(.26) * q / 7.) - .5;
      float shade = smoothstep(.62, .1, light);
      tube = mix(o.tube, o.pop, smoothstep(.07, -.07, length(g) - .72 * sqrt(shade)));
      ground = mix(ground, vec3(1., .78, .25), smoothstep(.07, -.07, length(fract(turn(1.3) * q / 7.) - .5) - .62 * smoothstep(.1, 1., length(view))));
    }
    // The strand on top throws a shadow on the one below.
    float near = abs(dot(p, vec2(-R / C, sqrt(1. - R * R / C / C)))) / fat;
    if (length(p) < .85 && near > 1. && !(s > 3.5 && s < 4.5)) tube *= s < .5 ? .35 + .65 * smoothstep(1., 2., near) : mix(1., .5, step(near, 1.4));

    vec3 face = guyC * (guy < 0. ? 1. : .62);
    if (s > 4. && s < 5.) face = guy < 0. ? guyC : o.ink;
    face = mix(face, vec3(1.), step(eyes, .27)); face = mix(face, o.ink, step(length((r - vec2(.44, r.y > 0. ? .3 : -.3)) * vec2(1., 1.2)), .14));
    if (s > 2.5 && s < 3.5) face = eyes < .27 || abs(guy) < .16 ? vec3(.04) : vec3(1.);
    if (s > 4.5 && s < 5.5) face = eyes < .27 ? o.ground : o.ink;
    if (s > 1.5 && s < 2.5) face = mix(face, o.ink, step(abs(guy + .02), .1));
    vec3 front = mix(tube, face, run);
    float solid = max(body, run * step(w.x, .6));

    done.rgb += (1. - done.a) * solid * front;
    done.a += (1. - done.a) * solid;
    if (done.a > .995) break;
    if (mine) {
      if (k > last - .5) break; // clear: the page shows
      continue;
    }
    // Shadow of the tube on the ground, so it stands off it.
    float drop1 = path(p + (tall ? vec2(.16, .12) : vec2(-.12, .16)), fat).x;
    float hard = o.cell > 0. || s > 1.5 && s < 4.5 ? step(drop1, fat) : 1. - smoothstep(fat * .7, fat * 1.5, drop1);
    if (bare > .5) {
      done.a += (1. - done.a) * .3 * hard;
      break;
    }
    if (s > .5 && !(s > 3.5 && s < 4.5)) ground *= 1. - .34 * hard;
    else if (s < .5) ground *= 1. - .10 * hard * smoothstep(.2, .4, time);
    done.rgb += (1. - done.a) * ground;
    done.a = 1.;
    break;
  }
  gl_FragColor = done;
}`.replace(/BEATS/g, BEAT.toFixed(2));

  /** Flies until told to leave, through loop `least` or a later one. */
  function fly(canvas, { width, height, dpr, least, seed }, tell) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('No WebGL');
    // Sharp on a phone, and never more than a small graphics chip can fill 60 times a second.
    let unit = Math.min(dpr, 2, Math.sqrt(2.6e6 / (width * height)));
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)).join('\n'));
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, 'p');
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
    const set = (name, ...values) => gl['uniform' + values.length + 'f'](gl.getUniformLocation(program, name), ...values);
    function fit() {
      canvas.width = Math.round(width * unit);
      canvas.height = Math.round(height * unit);
      gl.viewport(0, 0, canvas.width, canvas.height);
      set('size', canvas.width, canvas.height);
      set('unit', unit);
    }
    fit();
    set('seed', seed);

    let time = 0, at = 0, then = 0, last = Infinity, slow = 0;
    function draw() {
      set('time', time);
      set('at', at);
      set('last', Math.min(last, 1e6));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function frame(now) {
      // A stall must not skip the flight ahead.
      const dt = then ? Math.min(.05, (now - then) / 1000) : 0;
      then = now;
      // Too much for this machine: fewer pixels, same speed.
      if (dt > .024 && ++slow % 4 === 0 && unit > .5) {
        unit = Math.max(.5, unit * .7);
        fit();
      }
      time += dt;
      at += dt / (last < Infinity ? OUT : BEAT);
      if (at >= last + 1) {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return tell('over');
      }
      draw();
      if (!time) tell('off');
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return {
      // The next loop is still small, so nobody sees its hole change from a loop to the page.
      leave() { last = Math.min(last, Math.max(least, Math.floor(at) + 1)); },
      show(t, a, l = Infinity) { time = t; at = a; last = l; draw(); },
      set,
    };
  }

  if (typeof document === 'undefined') {
    let flight;
    onmessage = ({ data }) => {
      if (data === 'leave') return flight?.leave();
      try {
        flight = fly(data.canvas, data, word => postMessage(word));
      } catch (error) {
        console.warn('No flight', error);
        postMessage('over');
      }
    };
    return;
  }

  let leave = () => {}, asked = false, off = false, canvas;
  const land = () => {
    canvas?.remove();
    canvas = null;
    clearTimeout(limit);
  };
  let over = land;
  const done = () => {
    if (asked) return;
    asked = true;
    // Still not off the ground, and the page is here: don't wait for it.
    if (canvas && !off) setTimeout(() => off || over(), 350);
    leave();
  };
  const tell = word => {
    if (word !== 'off') return over();
    off = true;
    canvas.style.background = 'none'; // paper until the first frame, so nothing flashes
  };
  // Whatever is stuck, the page underneath can say so.
  const limit = setTimeout(done, 9000);
  self.loader = { done, fly };

  const script = document.currentScript;
  // The full flight is for arriving. Between pages it is one loop shorter, and going back has none.
  const least = document.referrer.startsWith(location.origin + '/') ? 1 : Number(script.dataset.least ?? 1);
  const back = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  if (back || matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return;
  canvas = document.createElement('canvas');
  canvas.id = 'loader';
  canvas.ariaHidden = 'true';
  script.after(canvas);
  const start = { width: innerWidth, height: innerHeight, dpr: devicePixelRatio, least, seed: Math.random() * 50 };
  try {
    if (canvas.transferControlToOffscreen) {
      const ink = canvas.transferControlToOffscreen(), worker = new Worker(script.src);
      over = () => {
        land();
        worker.terminate();
      };
      worker.onmessage = ({ data }) => tell(data);
      worker.onerror = () => over();
      worker.postMessage({ canvas: ink, ...start }, [ink]);
      leave = () => worker.postMessage('leave');
    } else {
      const flight = fly(canvas, start, tell);
      leave = flight.leave;
    }
    if (asked) leave();
  } catch {
    over();
  }
})();
