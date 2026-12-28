// Plain lists that don't need three.js, so pages and workers can read them without loading it.

/** Characters, and the colour each one comes in. null takes the palette's. */
export const TINT = { ghost: null, cat: 0xf2a65a, frog: 0x7ccf5a, robot: 0xb8c4d6, duck: 0xffd84d, astronaut: null, sprout: 0xd9f0a8, imp: 0xff6b6b, bunny: 0xffc9d6, penguin: 0x3f4c74, panda: 0xf7f4ee, pumpkin: 0xf58a2c };
export const ACTORS = Object.keys(TINT);
export const FORMATS = { story: [1080, 1920], portrait: [1080, 1350], square: [1080, 1080], wide: [1920, 1080] };
