# tinyloops

Seamless little 3D loops, generated from a recipe. Thirteen places made by hand, fifteen styles, and a generator that never stops making new ones.

Watch and play with them at **[yourtinyloops.vercel.app](https://yourtinyloops.vercel.app)**.

## Make your own with an agent

Give this to any coding agent, with an idea at the end:

    Read https://raw.githubusercontent.com/amoreX/tinyloops/main/skills/tinyloops/SKILL.md and follow it to make me a tinyloops film.

Or install it as a skill with `npx skills add amoreX/tinyloops`. The skill covers remixing
the existing places and building new ones: [skills/tinyloops/SKILL.md](skills/tinyloops/SKILL.md).

## Make your own by hand

    npm install

    npm run gallery        # film library at http://localhost:4848
    npm run site           # build the static site in dist/
    npm run render         # render every film in recipes/gallery.json to out/

    node bin/tinyloops.mjs render --place reef --style riso --palette neon --actor cat --format square --seed 7
    node bin/tinyloops.mjs render --place endless --seed 42  # world 42 of 222,300
    node bin/tinyloops.mjs random --count 10  # ten surprise films
    node bin/tinyloops.mjs list            # every place, style, palette, character and format

Rendering needs Node 22 or newer, Google Chrome and ffmpeg. The films themselves aren't in this
repository; `npm run render` makes them. Building the site only needs Node and ffmpeg.

## Endless worlds

Scroll past the handmade films and the library keeps making new ones. Each is built from its
number by `src/endless/`: one of 25 grounds, 36 landmarks, 19 stories and 13 kinds of weather,
dealt so that a combination first repeats after 222,300 worlds. Nothing is stored. The browser
draws them live, composes the music and makes the MP4 when someone asks for it.

To add to it, write one more function in `grounds.js`, `landmarks.js`, `stories.js` or `air.js`,
and give it a name in `index.js`. Keep the number of each free of common factors, or
combinations come round sooner.

## Film library

Open a film to play with its live scene, go full screen or download the MP4. **Edit**
changes its style, colours, characters and shape. **Save** keeps your version in that
browser, and the download becomes your version, made on the spot; an unsaved change is
dropped. The library shows one film per place, so restyled versions in `out/` are not
listed. Names live in `src/places/`.
Choose another local port with `npm run gallery -- --port 5050`.

Serve `dist/` from the root of a static host. It includes the original films,
posters, silent previews, extracted AAC soundtracks and all browser modules.
The studio and render APIs are local only. Both commands reuse previews in
`dist/previews/`. Run `npm run site` again after adding films to `out/`.

For absolute Open Graph links, run `npm run site -- --url https://example.com`
with your public site origin. Without `--url`, the build omits the Open Graph
page and image URLs, and visits aren't counted.

## Publishing

Vercel builds and publishes the live site on every push to `main` (`vercel.json`), and makes a
preview for every other branch. The films are too big for the repository, so the build gets them
from the [films release](https://github.com/amoreX/tinyloops/releases/tag/films). After changing
or adding a film, build the site and upload them before pushing:

    npm run site
    node bin/films.mjs put

## Playing with a scene

Every place has its own things to do; the site lists three beside each film and ticks them off. Characters can be picked up and thrown anywhere. The interactions live in `src/play/index.js` (one entry per place), their sounds in `src/play/sfx.js`, and the shared grabbing, throwing and particles in `src/live.js`. None of it affects rendered videos.

## Recipe

| Key | What it does |
| --- | --- |
| `place` | The world and its story; `endless` makes a new one for every `seed` |
| `style` | How it is drawn |
| `palette` | Colours |
| `actor`, `crew` | Who is in it, and how many |
| `format` | `story`, `portrait`, `square` or `wide` |
| `seed` | Rearranges the scenery and the music |
| `seconds`, `fps`, `crf` | Length, frame rate, quality |
| `sway`, `orbit`, `zoom` | Camera |

## In your own page

**Copy code** on any film gives you this, with your edits in it. Paste it into any page:

    <canvas id="tinyloops-touch-grass"></canvas>
    <script type="module">
      import { play } from 'https://yourtinyloops.vercel.app/src/embed.js';
      play('#tinyloops-touch-grass', { place: 'planet', style: 'lcd', palette: 'dotmatrix' });
    </script>

It loads from the site; copy `src/` to serve it yourself. To drive the drawing by hand:

    import { createLive } from './src/live.js';
    const scene = createLive(canvas, { place: 'falls', style: 'pixel' });
    scene.draw(u);   // u runs 0 to 1 and joins up with itself

A new place is one file in `src/places/`: `build(ctx)` returns `update(u)`, and everything must be a function of `u`.
