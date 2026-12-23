// Track construction: a closed loop of segments with curves, hills,
// scenery, item crates, boost pads, coins and one sandbar shortcut.
// The renderer projects these segments; the sim only reads curve + zones.

import { RACE, makeRng } from './config.js';

const SEG = RACE.segmentLength;

function easeInOut(a, b, t) {
  return a + (b - a) * (0.5 - 0.5 * Math.cos(t * Math.PI));
}

// A track recipe is a list of stretches: [enter, hold, leave, curve, hillY].
// Positive curve bends right. Hills are absolute heights at the stretch end.
const RECIPES = {
  'lantern-bay': [
    [51, 51, 51, 0, 0], // start straight past the festival gate
    [42, 42, 42, 2.2, 600], // gentle right up to the lantern strings
    [34, 34, 34, -3.4, 200], // left sweeper down to the water
    [31, 31, 31, 0, 900], // climb to the lighthouse
    [24, 44, 24, 5.2, 900], // lighthouse hairpin (sandbar inside)
    [37, 37, 37, -2.0, 100], // falling left along the boats
    [27, 27, 27, 3.6, 500], // right kink between the stalls
    [27, 27, 27, -4.4, 500], // S-bend back
    [44, 44, 44, 1.4, 0], // long boardwalk run home
    [34, 34, 34, -1.8, 300],
    [41, 41, 41, 0, 0], // finish straight
  ],
  'coral-docks': [
    [44, 44, 44, 0, 0],
    [27, 34, 27, -4.6, 400],
    [27, 27, 27, 4.8, 400],
    [37, 37, 37, 0, 1100],
    [24, 37, 24, -5.4, 1100], // dockyard hairpin (sandbar inside)
    [34, 34, 34, 2.6, 200],
    [24, 24, 24, -3.8, 700],
    [24, 24, 24, 3.8, 700],
    [41, 41, 41, -1.2, 0],
    [31, 31, 31, 2.4, 250],
    [37, 37, 37, 0, 0],
  ],
};

const SCENERY_KINDS = ['lanternPole', 'palm', 'stall', 'boat', 'rock', 'barrel'];

export function buildTrack(cup) {
  const rng = makeRng(cup.seed);
  const segments = [];
  let lastY = 0;

  const pushSegment = (curve, y) => {
    const n = segments.length;
    segments.push({
      index: n,
      curve,
      p1: { world: { y: lastY, z: n * SEG }, camera: {}, screen: {} },
      p2: { world: { y, z: (n + 1) * SEG }, camera: {}, screen: {} },
      sprites: [],
      crates: [], // item boxes: {offset, taken, respawnAt}
      coins: [], // {offset, taken}
      pads: [], // boost pads: {offset}
      slicks: [], // dropped ink: {offset, owner, bornAt}
      bombs: [], // dropped lantern bombs: {offset, owner, fuseAt}
      shortcut: false, // sandbar inside the hairpin: no off-road slowdown
      gate: false, // festival gate arch spans the road here
      fog: 0,
      looped: false,
      clip: 0,
    });
    lastY = y;
  };

  const addStretch = (enter, hold, leave, curve, hillY) => {
    const startY = lastY;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) {
      pushSegment(easeInOut(0, curve, n / enter), easeInOut(startY, hillY, n / total));
    }
    for (let n = 0; n < hold; n++) {
      pushSegment(curve, easeInOut(startY, hillY, (enter + n) / total));
    }
    for (let n = 0; n < leave; n++) {
      pushSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, hillY, (enter + hold + n) / total));
    }
  };

  for (const [enter, hold, leave, curve, hillY] of RECIPES[cup.id]) {
    addStretch(enter, hold, leave, curve, hillY);
  }

  const count = segments.length;
  const trackLength = count * SEG;

  // --- scenery: lantern poles line the boardwalk, the rest is sprinkled ---
  for (let n = 0; n < count; n += 6) {
    const side = (n / 6) % 2 === 0 ? -1 : 1;
    segments[n].sprites.push({ kind: 'lanternPole', offset: side * 1.35, scale: 1 });
  }
  for (let n = 4; n < count; n += 3) {
    if (rng() < 0.55) continue;
    const kind = SCENERY_KINDS[1 + Math.floor(rng() * (SCENERY_KINDS.length - 1))];
    const side = rng() < 0.5 ? -1 : 1;
    const offset = side * (1.7 + rng() * 2.6);
    segments[n].sprites.push({ kind, offset, scale: 0.85 + rng() * 0.7, flip: rng() < 0.5 });
  }
  // Landmarks: lighthouse by the hairpin, ferris wheel near the finish.
  const hairpin = findHairpin(segments);
  segments[(hairpin + 6) % count].sprites.push({ kind: 'lighthouse', offset: 3.4, scale: 1 });
  segments[(count - 40 + count) % count].sprites.push({ kind: 'ferris', offset: -4.2, scale: 1 });
  segments[2].gate = true; // start/finish festival gate
  segments[Math.floor(count * 0.52)].gate = true;

  // --- gameplay furniture ---
  const crateRows = [0.06, 0.24, 0.42, 0.6, 0.78, 0.92];
  for (const frac of crateRows) {
    const seg = segments[Math.floor(count * frac)];
    for (const offset of [-0.62, -0.21, 0.21, 0.62]) {
      seg.crates.push({ offset, taken: false, respawnAt: 0 });
    }
  }
  for (let row = 0; row < 9; row++) {
    const base = Math.floor(count * (0.1 + row * 0.1));
    const lane = [-0.55, 0, 0.55][row % 3];
    for (let k = 0; k < 5; k++) {
      segments[(base + k * 2) % count].coins.push({ offset: lane, taken: false });
    }
  }
  for (const frac of [0.16, 0.5, 0.84]) {
    const seg = segments[Math.floor(count * frac)];
    seg.pads.push({ offset: -0.45 }, { offset: 0.45 });
  }

  // Sandbar shortcut: inside lane of the hairpin keeps full speed off-road.
  for (let n = hairpin - 4; n < hairpin + 22; n++) {
    segments[((n % count) + count) % count].shortcut = true;
  }

  return { cup, segments, count, trackLength, hairpinIndex: hairpin };
}

function findHairpin(segments) {
  let best = 0;
  let bestCurve = 0;
  segments.forEach((seg, i) => {
    if (Math.abs(seg.curve) > bestCurve) {
      bestCurve = Math.abs(seg.curve);
      best = i;
    }
  });
  return best;
}

export function segmentAt(track, z) {
  const n = track.segments.length;
  const idx = Math.floor(z / SEG) % n;
  return track.segments[(idx + n) % n];
}

export function wrapZ(track, z) {
  const len = track.trackLength;
  return ((z % len) + len) % len;
}

// Signed distance from a to b along the loop, in (-len/2, len/2].
export function loopDelta(track, a, b) {
  const len = track.trackLength;
  let d = wrapZ(track, b - a);
  if (d > len / 2) d -= len;
  return d;
}

// Minimap outline: integrate heading from segment curves once.
export function minimapPoints(track) {
  const pts = [];
  let x = 0;
  let y = 0;
  let heading = -Math.PI / 2;
  const totalCurve = track.segments.reduce((sum, seg) => sum + seg.curve, 0);
  const turnRate = 0.02;
  for (const seg of track.segments) {
    heading += seg.curve * turnRate * Math.sign(totalCurve || 1);
    x += Math.cos(heading);
    y += Math.sin(heading);
    pts.push({ x, y });
  }
  // Close the loop smoothly by spreading the endpoint error back.
  const errX = pts[pts.length - 1].x;
  const errY = pts[pts.length - 1].y;
  pts.forEach((p, i) => {
    const t = i / pts.length;
    p.x -= errX * t;
    p.y -= errY * t;
  });
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  return { pts, minX, maxX, minY, maxY };
}
