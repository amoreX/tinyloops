import { rng } from '../core/math.js';
import { ACTORS } from '../core/lists.js';
import { AIR, PROPS } from './air.js';
import { GROUNDS } from './grounds.js';
import { LANDMARKS } from './landmarks.js';
import { STORIES } from './stories.js';

/*
 * World number n, for any n. Every part is dealt from its own deck in a fixed order, so the same
 * landmark can't come back for 36 worlds, the same ground for 25, or the same story for 19. Those
 * counts (and 13 kinds of air) share no factors, so a combination first repeats after 222,300 worlds.
 */
const deal = (cards, n, stride, shift = 0) => cards[(n * stride + shift) % cards.length];

// Where it is, and names for what's there.
const WHERE = {
  island: 'A floating island', cake: 'On top of a birthday cake', record: 'On a spinning record', book: 'Inside a pop-up book', drum: 'On a very large drum',
  moon: 'A moon nobody else knows about', pizza: 'On a pizza', rink: 'An ice rink', stump: 'On a tree stump', sandbox: 'In a sandbox', bed: 'On an unmade bed',
  pancakes: 'On a stack of pancakes', chess: 'In the middle of a chess game', cloud: 'On a rain cloud', cheese: 'On a wheel of cheese', pan: 'In a frying pan', turtle: 'On the back of a turtle',
  burger: 'On top of a burger', tophat: 'On a magician’s hat', whale: 'On the back of a whale', lily: 'On a lily pad', keyboard: 'On a giant keyboard', cassette: 'On a mixtape', tv: 'On top of the telly', jelly: 'On a plate of jelly',
};
const NAMES = {
  ferris: ['Here We Go Again', 'Emotional Rollercoaster', 'Full Circle Moment', 'What Goes Around'], rocket: ['To the Moon', 'Houston, We Have a Vibe', 'Send Tweet', 'Not Rocket Science'],
  carousel: ['Hold Your Horses', 'Merry Go Rizz', 'Horse Girl Era', 'Round Two'], teapot: ['Spill the Tea', 'Sips Tea', 'Big Tea Energy', 'The Tea Is Scalding'],
  donut: ['Donut Care', 'Glazed and Confused', 'Donut Disturb', 'Bagel in Denial'], toadstool: ['Shroom With a View', 'Goblin Mode', 'Cottagecore', 'Not Mushroom in Here'],
  windmill: ['Big Fan', 'Just Winging It', 'Spin Cycle', 'I’m a Huge Fan'], candle: ['It’s Giving Birthday', 'Lit, Literally', 'Another Year Older', 'Make a Wish, Bestie'],
  ufo: ['I Want to Believe', 'Cow Go Up', 'Take Me to Your Group Chat', 'Aliens Did It'], popcorn: ['Here for the Comments', 'Pop Off King', 'Grab the Popcorn', 'Drama Alert'],
  gramophone: ['This Is My Jam', 'Certified Banger', 'Skip Ad', 'It’s a Vibe'], jackbox: ['Jump Scare', 'Shocked Face', 'Plot Twist', 'Didn’t See That Coming'],
  cactus: ['Free Hugs', 'Can’t Touch This', 'Looking Sharp', 'Prickly Before Coffee'], crystal: ['Mercury Is in Retrograde', 'Good Vibes Only', 'Crystal Girl Summer', 'Rock Solid Advice'],
  cone: ['Ice Cream So Good', 'Brain Freeze', 'Gang Gang', 'Lickety Split'], clock: ['It’s Later Than You Think', 'Five More Minutes', 'Time Is a Flat Circle', 'Cuckoo for This'],
  fountain: ['Stay Hydrated', 'Water You Looking At', 'Main Splash Energy', 'Drip Check'], disco: ['Last Night a DJ', 'Everybody Dance Now', 'Dance Like Nobody’s Watching', 'Party Parrot'],
  egg: ['World Record Egg', 'Which Came First', 'Egg-istential Crisis', 'Good Egg'], robot: ['Beep Boop', 'I Am Not a Robot', 'Error 404', 'Have You Tried Turning It Off'],
  washer: ['Money Laundering', 'Where Is My Other Sock', 'Laundry Day Fit', 'Rinse and Repeat'], dino: ['Before It Was Cool', 'Rawr Means Hello', 'Extinct Behaviour', 'OK Boomer'],
  octopus: ['Eight Arms, No Help', 'Release the Kraken', 'Touchy Feely', 'Ink Outside the Box'], luckycat: ['Manifesting', 'Lucky Girl Syndrome', 'Wave Check', 'Stonks'],
  toaster: ['Bread Winner', 'You’re Toast', 'Let’s Get This Bread', 'Pop Up Ad'], rubberduck: ['What the Duck', 'Debugging', 'Quack Attack', 'Duck Around and Find Out'],
  lavalamp: ['Slow and Lowkey', 'Blob Era', 'Hot Mess', 'Mood Lighting'], gumball: ['Bubble Trouble', 'Chew on That', 'Loot Box', 'Random Drop'],
  moai: ['Bruh', 'Stone Cold Stare', 'Zero Emotion', 'Rock and a Hard Face'], rubik: ['Big Brain Time', 'Skill Issue', 'It’s Complicated', 'Peeled the Stickers Off'],
  sunflower: ['Sunny Disposition', 'Golden Hour', 'Touch Some Petals', 'Glow Up'], hourglass: ['Running Out of Time', 'Hourglass Figure', 'Sand Gets Everywhere', 'Deadline Mode'],
  trophy: ['Participation Award', 'We Did It Joe', 'Winner Winner', 'Peaked in High School'], boombox: ['Drop the Bass', 'Aux Cord Privileges', 'Neighbours Hate This', 'Turn It Up'],
  snowman: ['Chill Guy', 'Ice in My Veins', 'Snow Way', 'Do You Wanna'], pirateship: ['I’m the Captain Now', 'Ship Happens', 'Motion Sick', 'Yo Ho No'],
};
// After four rounds of those, three rounds named for what's going on: 252 films before a name returns.
const ACTS = {
  hurdles: ['Main Character Cardio', 'Leg Day', 'Hot Girl Walk', 'Clearing My Schedule', 'Jumping to Conclusions', 'Personal Best'],
  stones: ['The Floor Is Lava', 'One Step at a Time', 'Do Not Touch Grass', 'Mind the Gap', 'Frogger IRL', 'Skipping Leg Day'],
  kart: ['Tokyo Drift', 'Get In Loser', 'Are We There Yet', 'License Pending', 'Skrrt', 'Parallel Parking Lore'],
  balloon: ['Up and Never Coming Down', 'High Hopes', 'Let That Sink In', 'Inflation Is Real', 'It Popped Off', 'Floating Through Monday'],
  trampoline: ['Bouncing Back', 'Ups and Downs', 'Boing Boing Boing', 'Mood Swings', 'Jump King', 'Gravity Who'],
  conga: ['The Group Chat', 'Follow the Leader', 'Us After One Song', 'Left on Beat', 'Squad Goals', 'And I Took That Personally'],
  plane: ['Airplane Mode', 'Frequent Flyer', 'No Notes Just Vibes', 'Delayed Again', 'Window Seat Energy', 'Landing Is Optional'],
  chase: ['Outrunning My Problems', 'Deadline Approaching', 'It’s Right Behind Me', 'Fight or Flight', 'Rent Is Due', 'Student Loans'],
  juggle: ['Work Life Balance', 'Five Tabs Open', 'Multitasking', 'Everything Is Under Control', 'Balls in the Air', 'Unpaid Intern'],
  seesaw: ['It’s Giving Codependent', 'You Hang Up First', 'Emotional Support Friend', 'Balanced Diet', 'Back and Forth', 'No You Go'],
  cannon: ['Yeet', 'Human Resources', 'Launch Day', 'New Year New Me', 'Fired Up', 'Career Change'],
  snail: ['Slow Burn', 'Monday Commute', 'In My Slow Era', 'Not in a Rush', 'Buffering', 'Snail Mail'],
  wheel: ['The Grind Never Stops', 'Nine to Five', 'Running in Circles', 'Going Places', 'Hamster Mentality', 'Productivity Hack'],
  jumprope: ['Skipping Work', 'Day Nine of Cardio', 'Ropes Course', 'Know the Ropes', 'Skip Intro', 'Double Dutch'],
  pogo: ['Hop to It', 'Alternative Transport', 'Bounce House Resident', 'Low Rider', 'Jump Scared', 'Spring Break'],
  carpet: ['Magic Carpet Rizz', 'Rug Pull', 'Premium Economy', 'A Whole New Mess', 'No Seatbelts', 'Rug Life'],
  bubble: ['In My Bubble', 'Social Distancing', 'Protect Your Peace', 'Bubble Burst', 'Do Not Pop', 'Personal Space'],
  halfpipe: ['Kickflip Goes Here', 'How Do You Do Fellow Kids', 'Dad’s Still Got It', 'Pro Skater', 'Clip It', 'Peaks and Valleys'],
  fishing: ['Gone Fishing', 'Plenty of Fish', 'Catch Feelings', 'Catfished', 'Phishing Attempt', 'Out of Office'],
};
function called(n, mark, plot) {
  const marks = Object.keys(LANDMARKS).length, plots = Object.keys(STORIES).length, round = Math.floor(n / marks) % 7;
  return round < 4 ? NAMES[mark][round] : ACTS[plot][Math.floor(((round - 4) * marks + (n % marks)) / plots)];
}
const WHO = { imp: 'An imp', astronaut: 'An astronaut' };
const FORMAT = ['square', 'portrait', 'portrait', 'square', 'portrait'];
// Drawing styles, clearest ones most often, and the colours that suit each.
const LOOKS = ['pixel', 'papercut', 'comic', 'crt', 'mini', 'riso', 'led', 'papercut', 'chalk', 'mini', 'etch', 'onebit', 'comic', 'stitch', 'mini', 'blueprint', 'papercut', 'thermal', 'pixel', 'mini', 'lcd', 'comic', 'ascii'];
const SUITS = {
  pixel: 'tide citrus trench steel royal bubblegum', onebit: 'alpine tide bubblegum trench meadow', riso: 'steel alpine dune meadow parlour bubblegum tide',
  ascii: 'bubblegum tide royal', crt: 'royal citrus bubblegum trench tide steel', etch: 'sakura meadow dune parlour alpine steel orchard tide',
  mini: 'alpine meadow dune steel parlour bubblegum orchard tide picnic sakura popsicle citrus royal', papercut: 'sakura popsicle citrus royal steel dune alpine bubblegum meadow orchard tide parlour', lcd: 'bubblegum steel alpine tide meadow',
  blueprint: 'alpine steel orchard dune parlour tide', stitch: 'popsicle trench bubblegum dune ember grotto meadow parlour', led: 'ember bubblegum tide steel',
  comic: 'popsicle sakura steel citrus dune bubblegum meadow royal alpine', chalk: 'steel alpine dune popsicle meadow parlour', thermal: 'steel popsicle alpine bubblegum tide',
};
function look(n) {
  const at = (i) => { const style = deal(LOOKS, i, 1), all = SUITS[style].split(' '); return { style, all, k: (i % LOOKS.length + Math.floor(i / LOOKS.length)) % all.length }; };
  const { style, all, k } = at(n), before = n ? at(n - 1) : null;
  return { style, palette: before?.all[before.k] === all[k] ? all[(k + 1) % all.length] : all[k] };
}
const CHORDS = [[0, 3, 5, 4], [0, 5, 3, 4], [0, 4, 5, 3], [0, 2, 3, 4], [5, 3, 0, 4], [0, 3, 4, 0]];

const worlds = new Map();
export function world(n) {
  if (worlds.has(n)) return worlds.get(n);
  const r = rng(n * 13 + 5);
  const ground = deal(Object.keys(GROUNDS), n, 7), mark = deal(Object.keys(LANDMARKS), n, 7), plot = deal(Object.keys(STORIES), n, 5);
  const air = deal(Object.keys(AIR), n, 4), props = deal(Object.keys(PROPS), n, 3), actor = deal(ACTORS, n, 5);
  const w = {
    id: 'endless', n, ground, mark, plot, air,
    name: called(n, mark, plot), where: WHERE[ground],
    defaults: {
      ...look(n), format: deal(FORMAT, n, 1), seconds: 8,
      actor: plot === 'conga' || plot === 'seesaw' ? [0, 1, 2, 3, 4].map((i) => ACTORS[(n * 5 + i * 5) % ACTORS.length]) : actor,
      crew: { conga: 5, seesaw: 2 }[plot] ?? 1,
    },
    music: { root: 50 + Math.floor(r() * 13), mode: r.pick(['major', 'minor', 'dorian', 'lydian', 'mixolydian']), lead: deal(['glass', 'pluck', 'musicbox', 'chip', 'accordion', 'music', 'square'], n, 3), steps: r.pick([32, 32, 48, 24]), chords: r.pick(CHORDS) },
    most: facts('s', STORIES, plot).max ?? 5, beats: [], build: (k) => build(k, w, props),
  };
  // Sounds come from what happens, so ask the parts. `probe` records them without drawing.
  w.beats = BEATS(mark, plot);
  w.story = (plot === 'seesaw' ? 'Two friends' : WHO[actor] ?? 'A ' + actor) + ' ' + SAYS(plot) + '.';
  worlds.set(n, w);
  if (worlds.size > 200) worlds.delete(worlds.keys().next().value);
  return w;
}

function build(k, w, props) {
  const { r } = k, seen = new Map(), moves = [];
  Object.assign(k.live, { spin: 0, jump: 0 });
  const m = (color, o = {}) => { // one material per look, however many things wear it
    const key = (color.isColor ? color.getHexString() : color) + JSON.stringify(o);
    if (!seen.has(key)) seen.set(key, k.mat(color, { flat: false, ...o }));
    return seen.get(key);
  };
  const crew = Math.max(1, k.recipe.crew ?? 1), s = { k, m, r, crew, live: k.live };
  const add = (fn) => { if (typeof fn === 'function') moves.push(fn); };
  const part = (make) => { const at = k.world.children.length, out = make(); return [out, k.world.children.slice(at)]; };

  const night = r() < 0.5, sun = r() < 0.55;
  k.sky({ top: night ? 'bg' : 'bg2', bottom: night ? 'bg2' : 'bg', stars: night ? 0.3 : 0, sun: sun ? [r.range(-0.45, 0.45), r.range(0.25, 0.6), r.range(0.22, 0.5)] : undefined, sunColor: k.mixc(night ? 'bg2' : 'bg', r.pick(['glow', 'hot', 'light']), 0.4), bands: r() < 0.25 ? 6 : 0 });
  add(GROUNDS[w.ground](s));
  const [mark, things] = part(() => LANDMARKS[w.mark](s)); add(mark.update);
  const plot = STORIES[w.plot](s); add(plot.update);
  add(AIR[w.air](s));
  // Five props round the back, leaving the middle clear so the landmark hides none of them.
  const [kind, make] = PROPS[props], flip = r.sign(), bits = [];
  [1.05, 1.165, 1.28, 1.72, 1.88].forEach((at, i) => { const a = Math.PI * (at + r.range(-0.02, 0.02)); bits.push(make(s, [Math.cos(a) * 4.35 * flip, 0, Math.sin(a) * 4.35], i, moves)); });

  const wide = { pan: 2.6, turtle: 2, record: 1.2, pizza: 0.8, whale: 2.4, cassette: 1.6, lily: 1.4, tophat: 1, jelly: 1, burger: 0.4, keyboard: 0.6 }[w.ground] ?? 0, tall = plot.high || w.air === 'rain' || w.mark === 'cone' || w.mark === 'clock' || w.mark === 'pirateship' ? 0.7 : 0;
  const box = (W, H, y) => ({ center: [wide * 0.25, y + tall / 2, 0], w: W + wide, h: H + tall });
  return {
    parts: { mark: mark.toy, things, bits, kind },
    frame: { ...box(12.8, 12.4, 0.9), portrait: box(11.9, 14.8, 0.9), wide: box(17, 10.8, 1.1), story: box(12, 21, 1) },
    view: { el: r.range(17, 27), fov: 20, az: r.range(-14, 14) }, sway: r.range(5, 10), actorScale: 1.3 * (plot.scale ?? 1), shadow: 9, keyAt: [r.pick([-8, 8]), 14, 9], depth: 34,
    story: plot.story, update(u) { for (const f of moves) f(u); },
  };
}

// Beats and captions live beside each part, inside functions that need a scene. A stand-in scene that
// accepts anything lets them be read without WebGL, so names and music work anywhere.
const blank = () => new Proxy(function () {}, { get: (t, p) => (p === Symbol.toPrimitive ? () => 0 : p === 'length' ? 0 : p === Symbol.iterator ? function* () {} : blank()), set: () => true, apply: () => blank(), construct: () => blank() });
const read = new Map();
function facts(kind, all, key) {
  if (!read.has(kind + key)) read.set(kind + key, all[key]({ k: blank(), m: blank(), r: Object.assign(() => 0.5, { range: (a, b) => (a + b) / 2, pick: (a) => a[0] }), crew: 1, live: { spin: 0, jump: 0 } }));
  return read.get(kind + key);
}
const BEATS = (mark, plot) => [...facts('m', LANDMARKS, mark).beats, ...facts('s', STORIES, plot).beats].filter(([, a], i, all) => all.findIndex(([, b]) => a === b) === i);
const SAYS = (plot) => facts('s', STORIES, plot).says;
