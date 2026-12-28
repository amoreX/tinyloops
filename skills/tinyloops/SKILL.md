---
name: tinyloops
description: Make seamless looping 3D diorama videos (MP4 with music) from code, either by remixing a ready-made scene or by building a new one. Use when someone asks for a tinyloops film, a looping 3D scene, a little animated diorama, or a cute looping background video.
---

# tinyloops

tinyloops turns a short recipe into a looping 3D film with its own soundtrack. No AI video model and no API key: everything is three.js drawn frame by frame in headless Chrome.

There are three ways to make a film. Pick one from the request:

- **Remix**: the idea fits one of the 13 places below. One command, usually under a minute.
- **Surprise**: they want something new but don't mind what. `--place endless --seed <any whole number>` builds a different world for each seed, with its own ground, landmark and story. Look at stills of a few seeds and render the best.
- **New place**: the idea needs its own world. Write one file, look at stills, render. Prefer this when the person describes something the places don't have.

If they gave no idea, invent one small, funny, specific story and build a new place for it.

## Set up

Needs Node 22+, Google Chrome and ffmpeg (`ffmpeg -version`).

```sh
git clone https://github.com/amoreX/tinyloops.git
cd tinyloops
npm install
```

If Chrome isn't in its usual location, set `CHROME=/path/to/chrome`. If you are already inside a copy of the repo, use it.

## Remix a place

```sh
node bin/tinyloops.mjs list     # every option
node bin/tinyloops.mjs still --place reef --style riso --palette neon --actor cat --at 0,0.25,0.5,0.75 --out still.png
node bin/tinyloops.mjs render --place reef --style riso --palette neon --actor cat --format square --seed 7 --id my-reef
```

`render` writes `out/my-reef.mp4`, a poster `.jpg` and the recipe `.json`. Always pass `--id`; use only letters, digits, `-` and `_`.

| Option | Values |
| --- | --- |
| `--place` | falls, lighthouse, snowglobe, walkup, planet, caravan, reef, volcano, clockwork, islands, teacup, seasons, kaiten (a sushi belt), endless (a new world for every seed) |
| `--style` | pixel, onebit, riso, ascii, crt, etch, mini, lcd, blueprint, stitch, papercut, led, comic, chalk, thermal |
| `--palette` | grotto, tide, alpine, neon, meadow, dune, trench, ember, steel, picnic, parlour, orchard, dotmatrix, bubblegum, sakura, citrus, popsicle, royal |
| `--actor` | ghost, cat, frog, robot, duck, astronaut, sprout, imp, bunny, penguin, panda, pumpkin (comma-separate for a mixed crew) |
| `--format` | story 1080×1920, portrait 1080×1350, square 1080×1080, wide 1920×1080 |
| `--crew` | 1 to 8 characters, spread evenly through the story |
| `--seed` | any number; rearranges scenery and melody |
| `--seconds --fps` | 2 to 60, 10 to 60 |
| `--zoom --sway --orbit --light --glow --cell` | camera, brightness, bloom, pixel size. `--orbit` must be a whole number or the loop jumps |

`still` takes the same options, makes one sheet of frames in seconds, and is how you check anything before rendering. Frames are 480 pixels wide; for faces and small details use two frames at `--width 800`.

## Build a new place

A place is one file in `src/places/`. Two edits in `src/index.js` register it: an `import`, and its name in the `PLACES` array.

### The one rule

**Everything is a pure function of `u`**, the loop time, which runs from 0 to 1 and wraps. That is what makes the film loop.

- Repeating motion: `Math.sin(TAU * (u * N + phase))` with **N a whole number**.
- Travelling things: `fract(u * N + phase)`, N whole, faded or hidden where they wrap.
- One-off moments: `pulse(u, at, attack, decay)` rises just before `at` and dies away, wrapping correctly.
- Never use `Date`, `Math.random()` or values carried over from the previous frame. For randomness use `k.r()` inside `build`, not inside `update`.
- To swap a costume or prop, do it while it is hidden (in a tunnel, behind a curtain), and swap it back before the loop ends.
- The state at `u = 0.999` must meet the state at `u = 0`. A character that walks off has to come back, or go round.

### A complete example

Save as `src/places/campfire.js`. It renders as is; copy it and change it.

```js
import { TAU, clamp, fract, lerp, pulse, smooth } from '../core/math.js';

export default {
  id: 'campfire', name: 'Main Character Energy', where: 'A hilltop campfire',
  story: 'Does laps of the fire and hops the log every time.',
  defaults: { format: 'square', style: 'pixel', palette: 'neon', actor: 'ghost', seconds: 8 },
  // chords are scale degrees, one per bar; steps should divide evenly by the number of chords
  music: { root: 57, mode: 'dorian', lead: 'pluck', steps: 32, chords: [0, 3, 5, 4] },
  beats: [[0.21, 'hop'], [0.29, 'land'], [0.65, 'owl']],
  build(k) {
    const { r } = k, R = 3.4;
    k.sky({ top: 'bg', bottom: 'bg2', stars: 0.3 });

    // a floating island with its top at y = 0
    k.cyl(5, 4.9, 0.4, k.mat('ground'), [0, -0.2, 0], { seg: 40 });
    k.lathe([[0, -3], [2.4, -2], [4.2, -0.9], [4.9, 0]], k.mat('stone'), [0, -0.4, 0], { seg: 12 });
    for (const [x, z, s] of [[-2.6, -3.2, 1.5], [-0.6, -4.1, 1.9], [2.2, -3.5, 1.4], [3.9, -1.8, 1]]) k.pine([x, 0, z], s);
    for (let i = 0; i < 40; i++) { const a = r() * TAU, d = r.range(3.8, 4.7); k.cone(0.06, 0.3, k.mat('leaf'), [Math.cos(a) * d, 0.14, Math.sin(a) * d], { seg: 4 }); }

    // the fire: three flames that flicker a whole number of times per loop
    const fire = k.group([0, 0, 0]);
    for (let i = 0; i < 3; i++) k.cyl(0.13, 0.13, 1.5, k.mat('wood'), [0, 0.15, 0], { parent: fire, rot: [0, (i * TAU) / 6, Math.PI / 2] });
    const flames = [['hot', 0.55, 1.6], ['glow', 0.36, 1.1], ['light', 0.2, 0.6]].map(([c, w, h], i) => {
      const g = k.group([0, 0.2, i * 0.16], fire); k.cone(w, h, k.lit(c, 1.5), [0, h / 2, 0], { parent: g, seg: 7 }); return g;
    });
    const lamp = k.point('glow', 5, 14, [0, 2.2, 0.8]);
    k.swarm(30, k.dot(0.06), k.lit('glow', 2), (o, i, u, q) => {
      const t = fract(u * 3 + q[0]);
      o.position.set((q[1] - 0.5) * 0.7 + Math.sin(TAU * (t + q[2])) * 0.4 * t, 0.9 + t * 3.6, (q[3] - 0.5) * 0.7);
      o.scale.setScalar(smooth(0, 0.1, t) * (1 - t));
    });

    // the log it hops, across the path at the front
    k.cyl(0.32, 0.32, 1.9, k.mat('wood', { glow: 0.25 }), [0, 0.32, R], { rot: [Math.PI / 2, 0, 0], seg: 10 });

    return {
      frame: { center: [0, 0.6, 0], w: 10.8, h: 10.4 },
      view: { el: 30, fov: 20 }, sway: 7, actorScale: 1.4, shadow: 9, keyAt: [-7, 12, 9],
      // where the character is at moment u: called for each crew member with its own offset
      story(u) {
        const a = TAU * u, t = clamp((u - 0.2) / 0.1), air = 4 * t * (1 - t);
        return {
          p: [-Math.cos(a) * R, air * 1.4, Math.sin(a) * R],
          pose: air > 0 ? { arms: 1, squash: -0.3 * air } : { walk: u * 16, arms: 0.1, squash: 0.6 * pulse(u, 0.305, 0.01, 0.05) },
        };
      },
      update(u) {
        flames.forEach((g, i) => { const f = 1 + 0.16 * Math.sin(TAU * (u * (13 + i * 4) + i / 3)); g.scale.set(lerp(1.1, 0.9, f - 0.5), f, 1); });
        lamp.intensity = 40 + 7 * Math.sin(TAU * u * 11) + 4 * Math.sin(TAU * u * 17);
      },
    };
  },
};
```

### What `build(k)` can use

Units: a character is about 1 tall. `y` is up, `+z` is towards the camera. Positions are `[x, y, z]`.

| Call | Makes |
| --- | --- |
| `k.sky({ top, bottom, stars, sun: [x, y, radius], sunColor, bands })` | the background. `stars` 0 to 1; sun x, y from -1 to 1; a sun radius of 0.5 is half the width of a square frame |
| `k.mat(color, { glow, flat, double, opacity })` | a normal surface. `flat: false` for smooth shading |
| `k.lit(color, 1.6)` | something that shines; above 1 it blooms |
| `k.box(w, h, d, mat, p, o)` `k.ball(r, mat, p, o)` `k.cyl(top, bottom, h, mat, p, o)` `k.cone(r, h, mat, p, o)` | solids, centred on `p` |
| `k.lathe([[radius, y], …], mat, p, o)` | anything round: vases, islands, domes. **List points from the bottom up** for an outside wall, and from the rim inwards for a top surface. In the wrong order it is inside out: you see through it to the far wall |
| `k.tube([[x, y, z], …], r, mat, { closed })` | ropes, pipes, rails |
| `k.rock(r, mat, p, o)` `k.pine(p, size)` `k.tree(p, size)` `k.house(p, size, wall, roof, { rot })` `k.mushroom(p, size, color)` `k.cloud(p, size)` | ready-made props |
| `k.terrain(w, d, sx, sz, (x, z) => height, mat, p)` | ground with hills |
| `k.water(w, d, y, [x, z], { round, ripples: [[x, z, u], …] })` | reflective water |
| `k.group(p, parent)` | an empty to move several things together |
| `k.swarm(n, geometry, mat, (o, i, u, q) => { … })` | many small things. Set `o.position`, `o.scale`, `o.rotation`; `q` is six fixed random numbers; return `false` to hide one |
| `k.point(color, strength, distance, p)` | a lamp. When animating `intensity`, note it starts at `strength * 8`. Pale palettes (alpine, parlour) wash out above a strength of about 2 |
| `k.extra(kind)` | another character to place yourself: move `.group`, call `.pose({…})` in `update` |

`o` is `{ parent, rot: [x, y, z], s: scale or [x, y, z], seg, cast }`. Anything else in three.js is there as `k.THREE`, added with `k.mesh(geometry, mat, p, o)`.

**Colours are roles**, so every palette works: `bg bg2 ground ground2 stone leaf leaf2 water foam glow hot wood light body`. Blend two with `k.mixc('stone', 'light', 0.3)`. Use a hex code only for the few things that must never change, such as black eyes, skin or seaweed: `k.mat('#1f2a2a')`.

### What it returns

| Key | Meaning |
| --- | --- |
| `frame` | `{ center, w, h }`: the box the camera must fit. Add `story`, `portrait`, `square` or `wide` with their own `{ center, w, h }` when a shape needs a different crop |
| `view` | `{ el, az, fov }`: camera height and side angle in degrees; keep `fov` 18 to 24 for the miniature look |
| `sway` | degrees the camera drifts each way, 0 to 14 |
| `story(u, i)` | `{ p, face, scale, hide, pose }` for the main character. It turns to face its direction of travel unless `face` (radians, 0 = the camera) is given. Leave `story` out if characters ride something (see below) |
| `actorScale` | size of the main character |
| `shadow` | half-width of the lit area; a little more than the scene's radius |
| `keyAt` | position of the main light |
| `update(u)` | moves everything else |

### Characters

Poses: `walk` (turns; use `u * whole number`), `sit`, `arms`, `squash`, `inflate` (0 to 1), `roll`, `pitch` (radians), `bob`, `wave` (turns), `blink`.

A full `squash` makes a character 35% shorter and wider; a negative one stretches it. To fit under something low, scale its group down as well.

Size, before scaling: feet at y = 0, facing +z, body 0.33 in radius, top of the head at 1.02 (cat ears 1.14), eyes at y 0.72, z 0.29.

When a character rides something, leave `story` out and hang it from the thing that moves. You then have to scale, turn and blink it yourself, and read `--actor` and `--crew` from the recipe:

```js
// in build: a turntable with a rider for each crew member, each in a hat
const table = k.group([0, 0.3, 0]), kinds = [].concat(k.recipe.actor), crew = k.recipe.crew;
k.cyl(3, 3, 0.3, k.mat('wood'), [0, -0.15, 0], { parent: table, seg: 40 });
const riders = Array.from({ length: crew }, (_, i) => {
  const a = k.extra(kinds[i % kinds.length]), t = (TAU * i) / crew;
  table.add(a.group);
  a.group.position.set(Math.sin(t) * 2.2, 0, Math.cos(t) * 2.2);
  a.group.rotation.y = t;                 // look outwards
  a.group.scale.setScalar(1.4);
  k.cone(0.24, 0.4, k.mat('hot'), [0, 1.18, 0], { parent: a.body });   // .body squashes and tilts, so hats stay on
  return a;
});
// in update: one turn per loop, bouncing six times
table.rotation.y = TAU * u;
riders.forEach((a, i) => a.pose({ squash: 0.3 * Math.sin(TAU * (u * 6 + i / crew)), arms: 0.5, blink: fract(u * 3 + i * 0.3) < 0.04 }));
```

### Music and sounds

`music.mode`: major minor dorian phrygian lydian mixolydian. `music.lead`: glass musicbox pluck chip square accordion music. `music.root`: a MIDI note, 50 to 64.

`beats` are sounds pinned to moments, `[u, name]`:

- Water: `splash`, `plunge` (deep, with bubbles), `drip`, `bubble`, `oar` (soft stroke), `spout` (long spray)
- Movement: `hop` (rising blip), `land` (soft bump), `boing` (spring), `whoosh`, `slide` (falling whistle), `tumble` (three knocks), `step` (four footsteps), `patter` (nine quick taps), `rocket`
- Hits: `pop`, `thud`, `cannon`, `rumble`, `door` (low knock), `clank` (metal ring), `ratchet` (clicks), `stir` (teaspoon on china)
- Bells: `bell` (one note), `ding` (two high notes), `chest` (rising flourish), `sleigh`
- Air and cloth: `puff` (steam and a chime), `umbrella` (cloth flap), `rustle` (leaves), `shake` (maraca), `whistle` (train)
- Animals: `bird`, `cricket`, `owl`, `whale`

Add 2 to 6 for another pitch (`hop2`). Use three to six, each on something you can see happen, and don't repeat one unchanged.

For a richer example read `src/places/islands.js` (a crew leaping between islands). `src/places/kaiten.js` has characters riding a sushi belt, with a costume change. Some places also return `parts` and `k.live`; those only serve the interactive website and you can ignore them.

### What makes a good one

- One character, one clear thing it does, one small surprise. The story should read with the sound off.
- One big readable landmark, filling the frame. The world should end neatly: an island, a table, a globe.
- Something small moving everywhere: embers, birds, steam, water, a flag.
- Anticipate and settle: squash before a jump, stretch in the air, squash on landing.
- Name films after a meme that fits what happens: "This Is Fine" for surfing lava, "Let Him Cook" for a sushi chef.

## Check it before you hand it over

1. **Look at stills**, at the story's key moments, and open the image:
   ```sh
   node bin/tinyloops.mjs still --place campfire --at 0,0.15,0.25,0.5,0.75 --out still.png
   ```
   Is the character big enough to follow? Is anything cropped, floating, buried or passing through something? Is the subject brighter than its background? Fix and repeat; expect three or four rounds.
2. **Check the seam**: `--at 0.98,0.99,0,0.01`. Neighbouring frames should differ by the same small amount all the way across.
3. **Try two or three styles.** `pixel`, `onebit`, `lcd` and `led` need bold shapes; `etch`, `riso`, `papercut` and `mini` keep more detail. Set the best as the default.
4. **Check the other shapes**: one still each with `--format wide` and `--format story`. If something is cropped, give `frame` its own `wide` or `story`.
5. **Render, then look at the real file**:
   ```sh
   node bin/tinyloops.mjs render --place campfire --id my-campfire
   ffprobe -v error -show_entries stream=codec_type,width,height,duration -of csv=p=0 out/my-campfire.mp4
   ffmpeg -v error -y -i out/my-campfire.mp4 -vf "fps=1,scale=320:-1,tile=4x3" -frames:v 1 check.png
   ```
   That sheet holds one frame a second for 12 seconds; use a bigger `tile` for a longer film.
   There should be a video and an audio stream of the same length.

Any `page:` line printed while making stills or rendering is an error in the scene. Fix it even if a picture came out.

Then give the person the path to the MP4 and say in a sentence what happens in it. `npm run gallery` opens a local library at http://localhost:4848 where they can play with a new place's film. The library lists one film per place; open any other version at `http://localhost:4848/film/?id=its-id`.
