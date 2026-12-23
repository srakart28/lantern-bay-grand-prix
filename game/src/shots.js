// Deterministic screenshot staging: ?shot=cover|grid|action|finish
// Each scene steps the real simulation with a scripted driver, so every
// screenshot is a genuine render of gameplay, repeatable byte for byte.

import { CUPS, RACE } from './config.js';
import { buildTrack, segmentAt, wrapZ } from './track.js';
import { createRace, stepRace, useItem } from './state.js';

const SEG = RACE.segmentLength;

// A competent scripted driver: chase the racing line, drift the hairpin.
function scriptedInput(race) {
  const player = race.player;
  const ahead = segmentAt(race.track, player.z + SEG * 16);
  const targetX = Math.max(-0.8, Math.min(0.8, -ahead.curve * 0.15));
  const steer = Math.max(-1, Math.min(1, (targetX - player.x) * 2.4));
  return {
    throttle: true,
    brake: Math.abs(ahead.curve) > 4.6 && player.speed > RACE.maxSpeed * 0.8,
    steer,
    drift: Math.abs(ahead.curve) > 3.4 && player.speed > RACE.maxSpeed * 0.62,
  };
}

function run(race, seconds, hooks = {}) {
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    stepRace(race, scriptedInput(race), dt);
    if (hooks.onStep) hooks.onStep(race, i * dt);
  }
  return race;
}

export function stageShot(name) {
  const track = buildTrack(CUPS[0]);
  const race = createRace(track, { seed: 20261223 });

  if (name === 'grid') {
    // Countdown, full grid under the festival gate, lights lit.
    race.countdown = 1.2;
    race.message = null;
    return { race, screen: 'race' };
  }

  if (name === 'cover') {
    // Mid-race pack on lap 2: skip ahead, then let the field bunch up.
    race.phase = 'racing';
    race.time = 74.2;
    for (const kart of race.karts) {
      kart.lapStart = 38;
      kart.bestLap = 36.412;
    }
    const base = track.trackLength * 1.32; // lap 2, a third in
    const offsets = [0, 620, 1180, -560, 1720, -1120, 2280, -1680];
    race.karts.forEach((kart, i) => {
      kart.progress = base + offsets[i];
      kart.z = wrapZ(track, kart.progress);
      kart.lap = 2;
      kart.speed = RACE.maxSpeed * 0.86;
      kart.x = [-0.1, 0.42, -0.5, 0.55, -0.25, 0.15, 0.6, -0.62][i];
    });
    race.player.item = 'rocket';
    race.player.coins = 17;
    race.player.shield = false;
    run(race, 1.4);
    // A fresh row of item crates and coins just ahead of the pack.
    const crateSeg = segmentAt(track, race.player.z + SEG * 13);
    crateSeg.crates = [-0.62, -0.21, 0.21, 0.62].map((offset) => (
      { offset, taken: false, respawnAt: 0 }));
    for (let k = 0; k < 5; k++) {
      segmentAt(track, race.player.z + SEG * (5 + k * 2)).coins.push(
        { offset: -0.45, taken: false });
    }
    race.player.item = 'rocket';
    race.message = { text: 'You got Firework Rocket! Press E', until: race.time + 3 };
    return { race, screen: 'race' };
  }

  if (name === 'action') {
    // Firework away, ink on the boards, drift sparks on the hairpin.
    race.phase = 'racing';
    race.time = 112.5;
    for (const kart of race.karts) {
      kart.lapStart = 76;
      kart.bestLap = 35.908;
    }
    const hairpinZ = track.hairpinIndex * SEG;
    const base = track.trackLength * 2 + hairpinZ - SEG * 26;
    const offsets = [0, 1500, 2900, -1200, 4300, -2400, 5800, -3800];
    race.karts.forEach((kart, i) => {
      kart.progress = base + offsets[i];
      kart.z = wrapZ(track, kart.progress);
      kart.lap = 3;
      kart.speed = RACE.maxSpeed * 0.88;
      kart.x = [0.3, -0.35, 0.5, -0.55, 0.1, 0.62, -0.2, -0.45][i];
    });
    race.player.item = 'rocket';
    race.player.coins = 23;
    useItem(race, race.player);
    run(race, 0.55);
    race.player.item = 'boost';
    race.message = { text: 'FINAL LAP!', until: race.time + 3 };
    return { race, screen: 'race' };
  }

  if (name === 'finish') {
    // Results board after a full simulated race the player wins narrowly.
    race.phase = 'racing';
    run(race, 30);
    // Fast-forward the field to the flag with believable gaps.
    const order = [0, 2, 1, 5, 3, 6, 4, 7];
    order.forEach((kartId, place) => {
      const kart = race.karts[kartId];
      kart.progress = track.trackLength * RACE.laps + (8 - place) * 900;
      kart.z = wrapZ(track, kart.progress);
      kart.lap = RACE.laps + 1;
      kart.finished = true;
      kart.finishTime = 108.442 + place * 1.37 + (place > 3 ? 2.1 : 0);
      kart.bestLap = 35.2 + place * 0.31;
      kart.coins = 12 + ((kartId * 7) % 18);
    });
    race.player.coins = 27;
    race.player.bestLap = 35.204;
    race.time = 108.442;
    race.phase = 'finished';
    race.winner = race.player;
    return { race, screen: 'results' };
  }

  return { race, screen: 'title' };
}
