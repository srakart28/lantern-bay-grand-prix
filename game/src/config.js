// Lantern Bay Grand Prix — shared constants: palette, racers, items, cups.
// Everything visual and tunable lives here so the sim and renderer agree.

export const VIEW = { width: 1280, height: 720 };

export const RACE = {
  laps: 3,
  racers: 8,
  segmentLength: 200, // world units per track segment
  roadHalfWidth: 2100, // world units from centre line to each edge
  drawDistance: 110, // segments drawn ahead of the camera
  cameraHeight: 1150,
  cameraDepth: 0.84, // 1 / tan(fov/2), tuned for a wide kart feel
  playerZ: 0, // filled in by track.js from cameraDepth
  maxSpeed: 12400, // world units per second at full throttle
  centrifugal: 0.31, // how hard curves push a kart outward
};

export const PALETTE = {
  skyTop: '#141b4d',
  skyMid: '#3a2a72',
  skyLow: '#b84a6e',
  horizonGlow: '#ffb36b',
  sea: '#0d3b5c',
  seaLight: '#155e7d',
  sand: '#14506e',
  sandDark: '#0f4260',
  plankA: '#9c6a42',
  plankB: '#8a5a36',
  plankEdge: '#5d3a24',
  rumbleA: '#f4ead8',
  rumbleB: '#d94f4f',
  lane: '#ffe9b8',
  ink: '#10131f',
  hudInk: 'rgba(10,14,38,0.72)',
  hudLine: 'rgba(255,214,150,0.85)',
  cream: '#fff6e3',
  gold: '#ffc94d',
};

// The eight festival racers. stats: top speed, acceleration, grip (0..1).
export const RACERS = [
  { name: 'YOU', driver: 'Pip', body: '#e8433f', trim: '#ffd23f', helmet: '#fff6e3', scarf: '#2ec4b6', speed: 0.92, accel: 0.9, grip: 0.9 },
  { name: 'MOMO', driver: 'Momo', body: '#2ec4b6', trim: '#0b5563', helmet: '#ff8fab', scarf: '#ffd23f', speed: 0.9, accel: 0.95, grip: 0.85 },
  { name: 'CAPTAIN BRINE', driver: 'Brine', body: '#2743a6', trim: '#ffd23f', helmet: '#2743a6', scarf: '#e8433f', speed: 0.96, accel: 0.82, grip: 0.8 },
  { name: 'YUKI', driver: 'Yuki', body: '#f4f1de', trim: '#e07a5f', helmet: '#3d405b', scarf: '#81b29a', speed: 0.88, accel: 0.92, grip: 0.97 },
  { name: 'FERN', driver: 'Fern', body: '#3f9d4e', trim: '#f2cc8f', helmet: '#f2cc8f', scarf: '#e07a5f', speed: 0.89, accel: 0.88, grip: 0.93 },
  { name: 'DUCHESS VIOLET', driver: 'Violet', body: '#7b2d8b', trim: '#ffb36b', helmet: '#ffb36b', scarf: '#f4f1de', speed: 0.95, accel: 0.85, grip: 0.83 },
  { name: 'TARO', driver: 'Taro', body: '#f28c28', trim: '#2743a6', helmet: '#2ec4b6', scarf: '#7b2d8b', speed: 0.91, accel: 0.97, grip: 0.82 },
  { name: 'OLD LANTERN', driver: 'Old Lantern', body: '#5d3a24', trim: '#ffc94d', helmet: '#e8433f', scarf: '#f4f1de', speed: 0.94, accel: 0.8, grip: 0.9 },
];

// Items a glowing crate can hand out. weightBehind boosts the odds when a
// racer is far back, so the pack keeps closing up (comeback design).
export const ITEMS = {
  boost: { name: 'Starfruit Boost', short: 'BOOST', color: '#ffd23f', glyph: '★', blurb: 'A burst of starfruit speed.' },
  rocket: { name: 'Firework Rocket', short: 'ROCKET', color: '#e8433f', glyph: '▲', blurb: 'Homes in on the kart ahead. Boom.' },
  ink: { name: 'Ink Slick', short: 'INK', color: '#3d405b', glyph: '●', blurb: 'Drop it behind you. Someone will slip.' },
  shield: { name: 'Bubble Shield', short: 'SHIELD', color: '#7fd8f7', glyph: '◎', blurb: 'Pops on the next hit instead of you.' },
  bomb: { name: 'Lantern Bomb', short: 'BOMB', color: '#f28c28', glyph: '✸', blurb: 'A festival lantern with a short fuse.' },
  magnet: { name: 'Coin Magnet', short: 'MAGNET', color: '#2ec4b6', glyph: 'U', blurb: 'Pulls nearby coins to your kart.' },
};

export function itemOdds(position, fieldSize) {
  // position 1 = leading. Leaders get defence, tail-enders get fireworks.
  const back = (position - 1) / Math.max(1, fieldSize - 1); // 0 front, 1 last
  return [
    ['boost', 26 + back * 14],
    ['rocket', 8 + back * 30],
    ['ink', 22 - back * 10],
    ['shield', 20 - back * 8],
    ['bomb', 10 + back * 12],
    ['magnet', 14],
  ];
}

export const CUPS = [
  {
    id: 'lantern-bay',
    name: 'Lantern Bay',
    tagline: 'Boardwalk straights, a lighthouse hairpin, and the sandbar shortcut.',
    sky: ['#141b4d', '#3a2a72', '#b84a6e'],
    sea: '#0d3b5c',
    seed: 20261223,
  },
  {
    id: 'coral-docks',
    name: 'Coral Docks',
    tagline: 'Tighter turns between the fishing boats. Mind the ink.',
    sky: ['#0b2a4a', '#14506e', '#e07a5f'],
    sea: '#0a3550',
    seed: 777001,
  },
];

export const CONTROLS = [
  ['↑ / W', 'Accelerate'],
  ['↓ / S', 'Brake / reverse'],
  ['← → / A D', 'Steer'],
  ['Shift / Space', 'Hold to drift, release for boost'],
  ['E / Enter', 'Use item'],
  ['P', 'Pause'],
  ['M', 'Mute'],
  ['R', 'Restart race'],
];

export function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function formatTime(seconds) {
  if (!isFinite(seconds) || seconds == null) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

// Small deterministic RNG so screenshot staging and tests repeat exactly.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
