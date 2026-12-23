// Race simulation: karts, AI drivers, items, laps and positions.
// Pure logic with no DOM access, so playtests can drive it headlessly.

import { RACE, RACERS, ITEMS, itemOdds, makeRng } from './config.js';
import { segmentAt, wrapZ, loopDelta } from './track.js';

const SEG = RACE.segmentLength;
const OFFROAD_LIMIT = 0.32; // fraction of top speed kept in the sand/water
const SPIN_TIME = 1.15;

export function createRace(track, options = {}) {
  const rng = makeRng(options.seed ?? 4242);
  const karts = RACERS.map((racer, i) => ({
    id: i,
    racer,
    isPlayer: i === 0,
    // Staggered grid behind the line: two columns, player at the back.
    gridSlot: i === 0 ? 7 : i - 1,
    x: 0,
    z: 0,
    lap: 1,
    progress: 0,
    speed: 0,
    steer: 0, // visual lean -1..1
    drift: 0, // 0..1 charge while drifting
    drifting: false,
    boostUntil: 0,
    spinUntil: 0,
    shield: false,
    magnetUntil: 0,
    item: null,
    itemRolledAt: 0,
    coins: 0,
    finished: false,
    finishTime: null,
    lapStart: 0,
    bestLap: null,
    lastLap: null,
    position: (i === 0 ? 7 : i - 1) + 1,
    ai: {
      skill: 0.9 + rng() * 0.12,
      laneBias: (rng() - 0.5) * 1.1,
      aggression: rng(),
      itemTimer: 2 + rng() * 5,
      wobble: rng() * Math.PI * 2,
    },
  }));

  for (const kart of karts) {
    const row = Math.floor(kart.gridSlot / 2);
    const col = kart.gridSlot % 2;
    kart.x = col === 0 ? -0.45 : 0.45;
    kart.z = wrapZ(track, -(row + 1) * SEG * 2.2 - col * SEG * 0.4);
    kart.progress = -(row + 1) * SEG * 2.2 - col * SEG * 0.4;
  }

  return {
    track,
    karts,
    player: karts[0],
    rng,
    phase: 'countdown', // countdown | racing | finished
    countdown: 3.6,
    time: 0,
    rockets: [], // {owner, z, x, targetId, bornAt}
    events: [], // {type, kartId, text} drained by HUD/audio each frame
    message: null, // {text, until}
    winner: null,
  };
}

function emit(race, type, kart, text) {
  race.events.push({ type, kartId: kart ? kart.id : -1, text: text || '' });
}

function say(race, text, seconds = 2.2) {
  race.message = { text, until: race.time + seconds };
}

export function standings(race) {
  return [...race.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}

function rollItem(race, kart) {
  const odds = itemOdds(kart.position, race.karts.length);
  const total = odds.reduce((sum, [, w]) => sum + w, 0);
  let pick = race.rng() * total;
  for (const [key, weight] of odds) {
    pick -= weight;
    if (pick <= 0) return key;
  }
  return 'boost';
}

function spinOut(race, kart, cause) {
  if (kart.shield) {
    kart.shield = false;
    emit(race, 'shieldPop', kart);
    if (kart.isPlayer) say(race, 'Bubble Shield popped — saved!');
    return;
  }
  if (race.time < kart.spinUntil) return;
  kart.spinUntil = race.time + SPIN_TIME;
  kart.speed *= 0.25;
  kart.drift = 0;
  kart.drifting = false;
  emit(race, 'spin', kart, cause);
  if (kart.isPlayer) say(race, cause === 'ink' ? 'You slipped on ink!' : 'Spun out!');
}

export function useItem(race, kart) {
  if (!kart.item || race.phase !== 'racing') return;
  const item = kart.item;
  kart.item = null;
  const seg = segmentAt(race.track, kart.z);
  if (item === 'boost') {
    kart.boostUntil = race.time + 1.6;
    emit(race, 'boost', kart);
  } else if (item === 'shield') {
    kart.shield = true;
    emit(race, 'shield', kart);
  } else if (item === 'magnet') {
    kart.magnetUntil = race.time + 6;
    emit(race, 'magnet', kart);
  } else if (item === 'ink') {
    const behind = segmentAt(race.track, kart.z - SEG * 1.5);
    behind.slicks.push({ offset: clamp(kart.x, -0.9, 0.9), owner: kart.id, bornAt: race.time });
    emit(race, 'drop', kart);
  } else if (item === 'bomb') {
    const behind = segmentAt(race.track, kart.z - SEG * 1.5);
    behind.bombs.push({ offset: clamp(kart.x, -0.9, 0.9), owner: kart.id, fuseAt: race.time + 1.4 });
    emit(race, 'drop', kart);
  } else if (item === 'rocket') {
    const ahead = standings(race).filter(
      (other) => other.id !== kart.id && !other.finished && other.progress > kart.progress,
    );
    const target = ahead.length ? ahead[ahead.length - 1] : null;
    race.rockets.push({
      owner: kart.id,
      z: wrapZ(race.track, kart.z + SEG),
      x: kart.x,
      targetId: target ? target.id : -1,
      bornAt: race.time,
    });
    emit(race, 'rocket', kart);
    if (kart.isPlayer) say(race, target ? `Firework away — chasing ${target.racer.name}!` : 'Firework away!');
  }
  if (kart.isPlayer && item !== 'rocket') say(race, `${ITEMS[item].name}!`);
  void seg;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function driveKart(race, kart, input, dt) {
  const track = race.track;
  const seg = segmentAt(track, kart.z);
  const speedPct = kart.speed / RACE.maxSpeed;
  const spinning = race.time < kart.spinUntil;
  const boosting = race.time < kart.boostUntil;

  const pace = kart.isPlayer ? 1 : kart.ai.skill * (kart.ai.pace || 1);
  const topSpeed = RACE.maxSpeed * kart.racer.speed * pace * (boosting ? 1.32 : 1);
  const accelRate = RACE.maxSpeed * 0.34 * kart.racer.accel;

  if (spinning) {
    kart.speed = Math.max(0, kart.speed - RACE.maxSpeed * 0.8 * dt);
    kart.steer = Math.sin(race.time * 22 + kart.id) * 0.9;
  } else {
    if (input.throttle) kart.speed += accelRate * dt * (1 - speedPct * 0.55);
    else kart.speed -= RACE.maxSpeed * 0.12 * dt;
    if (input.brake) kart.speed -= RACE.maxSpeed * 0.55 * dt;
    if (boosting) kart.speed += RACE.maxSpeed * 0.5 * dt;

    // Steering bites harder at speed; drift trades grip for charge.
    const steerPower = 2.5 * kart.racer.grip * (0.35 + speedPct * 0.85);
    const wantDrift = input.drift && Math.abs(input.steer) > 0.1 && speedPct > 0.45;
    if (wantDrift) {
      kart.drifting = true;
      kart.drift = clamp(kart.drift + dt * 0.55, 0, 1);
      kart.x += input.steer * steerPower * 1.25 * dt;
      kart.speed -= RACE.maxSpeed * 0.05 * dt;
    } else {
      if (kart.drifting && kart.drift > 0.35) {
        kart.boostUntil = race.time + 0.5 + kart.drift * 1.1;
        emit(race, 'driftBoost', kart);
        if (kart.isPlayer) say(race, 'Drift boost!', 1.1);
      }
      kart.drifting = false;
      kart.drift = 0;
      kart.x += input.steer * steerPower * dt;
    }
    kart.steer += (input.steer - kart.steer) * Math.min(1, dt * 10);
  }

  // Curves fling karts outward; the sandbar shortcut is the inside line.
  kart.x -= seg.curve * speedPct * RACE.centrifugal * dt * (kart.drifting ? 0.55 : 1);
  kart.x = clamp(kart.x, -2.6, 2.6);

  const offRoad = Math.abs(kart.x) > 1.05 && !(seg.shortcut && Math.abs(kart.x) < 1.75);
  if (offRoad && kart.speed > RACE.maxSpeed * OFFROAD_LIMIT) {
    kart.speed -= RACE.maxSpeed * 1.1 * dt;
    if (kart.isPlayer && speedPct > 0.4) emit(race, 'splash', kart);
  }
  kart.speed = clamp(kart.speed, input.brake && !spinning ? -RACE.maxSpeed * 0.18 : 0, topSpeed * 1.05);

  const dz = kart.speed * dt;
  kart.z = wrapZ(track, kart.z + dz);
  kart.progress += dz;

  // Lap bookkeeping: progress crosses a multiple of the track length.
  const lapNow = Math.floor(kart.progress / track.trackLength) + 1;
  if (lapNow > kart.lap && race.phase === 'racing') {
    const lapTime = race.time - kart.lapStart;
    kart.lastLap = lapTime;
    if (kart.bestLap == null || lapTime < kart.bestLap) kart.bestLap = lapTime;
    kart.lapStart = race.time;
    kart.lap = lapNow;
    if (kart.isPlayer) {
      if (lapNow === RACE.laps) say(race, 'FINAL LAP!', 2.4);
      else if (lapNow <= RACE.laps) say(race, `Lap ${lapNow} of ${RACE.laps} — ${lapTime.toFixed(1)}s`, 2);
      emit(race, 'lap', kart);
    }
    if (lapNow > RACE.laps && !kart.finished) {
      kart.finished = true;
      kart.finishTime = race.time;
      emit(race, 'finish', kart);
      if (!race.winner) race.winner = kart;
      if (kart.isPlayer) {
        race.phase = 'finished';
        say(race, 'FINISH!', 4);
      }
    }
  }
}

function aiInput(race, kart, dt) {
  const track = race.track;
  const lookAhead = segmentAt(track, kart.z + SEG * 14);
  const here = segmentAt(track, kart.z);
  // Racing line: lean into the coming curve, wander a little, dodge slicks.
  let targetX = clamp(-lookAhead.curve * 0.16 + kart.ai.laneBias * 0.5, -0.85, 0.85);
  targetX += Math.sin(race.time * 0.7 + kart.ai.wobble) * 0.12;
  for (const slick of here.slicks) {
    if (Math.abs(slick.offset - kart.x) < 0.4) targetX = slick.offset + (kart.x < slick.offset ? -0.7 : 0.7);
  }
  // Overtake: if a kart is just ahead in our lane, swing around it.
  for (const other of race.karts) {
    if (other.id === kart.id) continue;
    const gap = other.progress - kart.progress;
    if (gap > 0 && gap < SEG * 4 && Math.abs(other.x - kart.x) < 0.45) {
      targetX = clamp(other.x + (kart.x <= other.x ? -0.75 : 0.75), -0.95, 0.95);
    }
  }
  const steer = clamp((targetX - kart.x) * 2.2, -1, 1);
  const curveAhead = Math.max(Math.abs(here.curve), Math.abs(lookAhead.curve));
  const brake = curveAhead > 4.4 && kart.speed > RACE.maxSpeed * 0.78 * kart.ai.skill;
  const drift = curveAhead > 3.2 && kart.speed > RACE.maxSpeed * 0.6 && kart.ai.aggression > 0.35;

  // Rubber-banding keeps the festival pack together, gently.
  const playerGap = race.player.progress - kart.progress;
  kart.ai.pace = clamp(1 + playerGap / (SEG * 220), 0.94, 1.06);

  kart.ai.itemTimer -= dt;
  if (kart.item && kart.ai.itemTimer <= 0) {
    useItem(race, kart);
    kart.ai.itemTimer = 2.5 + race.rng() * 5;
  }
  return { throttle: true, brake, steer, drift };
}

function kartCollisions(race) {
  for (let i = 0; i < race.karts.length; i++) {
    for (let j = i + 1; j < race.karts.length; j++) {
      const a = race.karts[i];
      const b = race.karts[j];
      const gap = Math.abs(a.progress - b.progress);
      if (gap < SEG * 0.85 && Math.abs(a.x - b.x) < 0.42) {
        const push = (0.42 - Math.abs(a.x - b.x)) * 0.5;
        const dir = a.x <= b.x ? -1 : 1;
        a.x += dir * push;
        b.x -= dir * push;
        const slower = Math.min(a.speed, b.speed);
        a.speed = slower + (a.speed - slower) * 0.4;
        b.speed = slower + (b.speed - slower) * 0.4;
        if (a.isPlayer || b.isPlayer) emit(race, 'bump', race.player);
      }
    }
  }
}

function pickups(race, kart) {
  const seg = segmentAt(race.track, kart.z);
  for (const crate of seg.crates) {
    if (!crate.taken && !kart.item && Math.abs(crate.offset - kart.x) < 0.34) {
      crate.taken = true;
      crate.respawnAt = race.time + 6;
      kart.item = rollItem(race, kart);
      kart.itemRolledAt = race.time;
      emit(race, 'crate', kart, kart.item);
      if (kart.isPlayer) say(race, `You got ${ITEMS[kart.item].name}! Press E`, 2.4);
    }
  }
  const magnet = race.time < kart.magnetUntil;
  for (const coin of seg.coins) {
    if (!coin.taken && Math.abs(coin.offset - kart.x) < (magnet ? 1.6 : 0.44)) {
      coin.taken = true;
      kart.coins += 1;
      if (kart.coins % 10 === 0) kart.boostUntil = Math.max(kart.boostUntil, race.time + 0.7);
      emit(race, 'coin', kart);
    }
  }
  for (const pad of seg.pads) {
    if (Math.abs(pad.offset - kart.x) < 0.42 && kart.speed > RACE.maxSpeed * 0.3) {
      if (race.time >= kart.boostUntil) {
        kart.boostUntil = race.time + 1.1;
        emit(race, 'pad', kart);
        if (kart.isPlayer) say(race, 'Boost pad!', 1);
      }
    }
  }
  for (const slick of seg.slicks) {
    if (slick.owner !== kart.id && race.time - slick.bornAt > 0.4 &&
        Math.abs(slick.offset - kart.x) < 0.3 && kart.speed > RACE.maxSpeed * 0.25) {
      spinOut(race, kart, 'ink');
    }
  }
}

function updateHazards(race, dt) {
  const track = race.track;
  for (const seg of track.segments) {
    for (const crate of seg.crates) {
      if (crate.taken && race.time >= crate.respawnAt) crate.taken = false;
    }
    seg.slicks = seg.slicks.filter((s) => race.time - s.bornAt < 25);
    for (const bomb of seg.bombs) {
      if (race.time >= bomb.fuseAt && !bomb.exploded) {
        bomb.exploded = true;
        emit(race, 'explosion', null);
        for (const kart of race.karts) {
          const dz = Math.abs(loopDelta(track, wrapZ(track, seg.index * SEG), kart.z));
          if (dz < SEG * 2.2 && Math.abs(kart.x - bomb.offset) < 0.85 && kart.id !== bomb.owner) {
            spinOut(race, kart, 'bomb');
          }
        }
      }
    }
    seg.bombs = seg.bombs.filter((b) => !b.exploded);
  }

  // Firework rockets chase their target along the loop.
  race.rockets = race.rockets.filter((rocket) => {
    rocket.z = wrapZ(track, rocket.z + RACE.maxSpeed * 1.55 * dt);
    const target = race.karts[rocket.targetId];
    if (target) rocket.x += clamp(target.x - rocket.x, -dt * 2.4, dt * 2.4);
    if (race.time - rocket.bornAt > 6) return false;
    for (const kart of race.karts) {
      if (kart.id === rocket.owner || kart.finished) continue;
      const dz = Math.abs(loopDelta(track, rocket.z, kart.z));
      if (dz < SEG * 0.8 && Math.abs(kart.x - rocket.x) < 0.45) {
        spinOut(race, kart, 'rocket');
        emit(race, 'explosion', kart);
        return false;
      }
    }
    return true;
  });
}

export function stepRace(race, playerInput, dt) {
  race.events.length = 0;
  if (race.phase === 'countdown') {
    const before = Math.ceil(race.countdown);
    race.countdown -= dt;
    const after = Math.ceil(race.countdown);
    if (after !== before && after >= 0) emit(race, 'countdown', null, String(after));
    if (race.countdown <= 0) {
      race.phase = 'racing';
      race.time = 0;
      for (const kart of race.karts) kart.lapStart = 0;
      emit(race, 'go', null);
      say(race, 'GO! GO! GO!', 1.6);
    }
    return race;
  }
  if (race.phase === 'finished') {
    // Let the field roll home behind the results panel.
    for (const kart of race.karts) {
      if (!kart.isPlayer) driveKart(race, kart, aiInput(race, kart, dt), dt);
      else driveKart(race, kart, { throttle: false, brake: true, steer: 0, drift: false }, dt);
    }
    race.time += dt;
    return race;
  }

  race.time += dt;
  for (const kart of race.karts) {
    const input = kart.isPlayer ? playerInput : aiInput(race, kart, dt);
    driveKart(race, kart, input, dt);
    pickups(race, kart);
  }
  kartCollisions(race);
  updateHazards(race, dt);

  standings(race).forEach((kart, i) => {
    kart.position = i + 1;
  });
  return race;
}

// Gap in seconds from the leader, for the leaderboard column.
export function gapSeconds(race, kart) {
  const leader = standings(race)[0];
  if (kart.id === leader.id) return 0;
  const dist = leader.progress - kart.progress;
  return dist / (RACE.maxSpeed * 0.82);
}
