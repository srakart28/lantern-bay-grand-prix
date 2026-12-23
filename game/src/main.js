// Lantern Bay Grand Prix — entry point: screens, game loop, event wiring.

import { VIEW, CUPS, RACE } from './config.js';
import { buildTrack, minimapPoints, wrapZ } from './track.js';
import { createRace, stepRace, useItem } from './state.js';
import { renderRace, createParticles, spawnParticles, playerCameraZ } from './render.js';
import { drawHud, drawTitle, drawHelp, drawPause, drawResults } from './hud.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const audio = createAudio();
const particles = createParticles();
const view = { clock: 0, skyOffset: 0, cameraZ: 0, cupIndex: 0 };

let screen = 'title'; // title | help | race | pause | results
let race = null;
let minimap = null;

function startRace(cupIndex) {
  const track = buildTrack(CUPS[cupIndex]);
  race = createRace(track, { seed: (Date.now() % 100000) + cupIndex * 7919 });
  minimap = minimapPoints(track);
  view.cameraZ = wrapZ(track, race.player.z - playerCameraZ());
  view.skyOffset = 0;
  screen = 'race';
  audio.unlock();
  audio.startMusic();
}

function handleTap(code) {
  audio.unlock();
  if (code === 'KeyM') {
    audio.toggleMute();
    return;
  }
  if (screen === 'title') {
    if (code === 'ArrowLeft' || code === 'KeyA') {
      view.cupIndex = (view.cupIndex + CUPS.length - 1) % CUPS.length;
      audio.uiMove();
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      view.cupIndex = (view.cupIndex + 1) % CUPS.length;
      audio.uiMove();
    } else if (code === 'Digit1') view.cupIndex = 0;
    else if (code === 'Digit2') view.cupIndex = 1;
    else if (code === 'KeyH') screen = 'help';
    else if (code === 'Enter' || code === 'Space' || code === 'PointerDown') {
      audio.uiPick();
      startRace(view.cupIndex);
    }
    return;
  }
  if (screen === 'help') {
    if (code === 'Enter' || code === 'Escape' || code === 'KeyH') screen = 'title';
    return;
  }
  if (screen === 'race') {
    if (code === 'KeyE' || code === 'Enter') useItem(race, race.player);
    else if (code === 'KeyP' || code === 'Escape') screen = 'pause';
    else if (code === 'KeyR') startRace(view.cupIndex);
    else if (code === 'KeyQ') { screen = 'title'; audio.stopMusic(); }
    return;
  }
  if (screen === 'pause') {
    if (code === 'KeyP' || code === 'Escape' || code === 'Enter') screen = 'race';
    else if (code === 'KeyR') startRace(view.cupIndex);
    else if (code === 'KeyQ') { screen = 'title'; audio.stopMusic(); }
    return;
  }
  if (screen === 'results') {
    if (code === 'Enter' || code === 'Space') startRace(view.cupIndex);
    else if (code === 'KeyQ' || code === 'Escape') { screen = 'title'; audio.stopMusic(); }
  }
}

const input = createInput(canvas, handleTap);

function drainEvents() {
  for (const event of race.events) {
    const mine = event.kartId === race.player.id;
    switch (event.type) {
      case 'countdown': audio.countdown(event.text === '0'); break;
      case 'go': audio.countdown(true); break;
      case 'coin': if (mine) { audio.coin(); burst('#ffc94d', 'star', 6); } break;
      case 'crate': if (mine) { audio.crate(); burst('#7fd8f7', 'star', 14); } break;
      case 'boost': case 'pad': case 'driftBoost':
        if (mine) { audio.boost(); burst('#ffd23f', 'spark', 12); } break;
      case 'rocket': audio.rocket(); break;
      case 'explosion': audio.explosion(); burst('#ffb36b', 'spark', 22); break;
      case 'spin': if (mine) { audio.spin(); burst('#ffffff', 'star', 10); } break;
      case 'bump': audio.bump(); break;
      case 'splash': if (mine && Math.random() < 0.3) { audio.splash(); burst('#7fd8f7', 'splash', 4); } break;
      case 'shield': if (mine) audio.shield(); break;
      case 'shieldPop': if (mine) { audio.shieldPop(); burst('#7fd8f7', 'spark', 16); } break;
      case 'drop': if (mine) audio.drop(); break;
      case 'lap': if (mine) audio.lap(); break;
      case 'finish': if (mine) { audio.fanfare(); burst('#ffc94d', 'star', 40); } break;
      default: break;
    }
  }
}

function burst(color, kind, count) {
  spawnParticles(particles, kind, VIEW.width / 2, VIEW.height - 150, count, color);
}

let lastStamp = performance.now();
let accumulator = 0;
const STEP = 1 / 120;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastStamp) / 1000;
  lastStamp = now;
  dt = Math.min(dt, 0.1);
  view.clock += dt;

  if (screen === 'title') {
    drawTitle(ctx, view);
    return;
  }
  if (screen === 'help') {
    drawTitle(ctx, view);
    drawHelp(ctx);
    return;
  }
  if (!race) return;

  if (screen === 'race' || screen === 'results') {
    accumulator += dt;
    while (accumulator >= STEP) {
      stepRace(race, input, STEP);
      accumulator -= STEP;
      drainEvents();
      if (race.phase === 'finished' && screen === 'race') {
        screen = 'results';
        audio.stopMusic();
      }
    }
    const player = race.player;
    view.cameraZ = wrapZ(race.track, player.z - playerCameraZ());
    view.skyOffset += (player.speed / RACE.maxSpeed) * dt *
      (race.track.segments[Math.floor(player.z / RACE.segmentLength) % race.track.count].curve * 0.6 + 0.12);
    audio.engine(Math.abs(player.speed) / RACE.maxSpeed, race.phase === 'racing');
  } else {
    audio.engine(0, false);
  }

  renderRace(ctx, race, view, particles, dt);
  drawHud(ctx, race, minimap);
  if (screen === 'pause') drawPause(ctx);
  if (screen === 'results') drawResults(ctx, race, view);
}

// Screenshot staging (?shot=cover|grid|action|finish) renders one frozen,
// fully simulated frame; normal play starts at the title screen.
const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) {
  document.getElementById('hint').style.display = 'none';
  document.getElementById('frame').style.boxShadow = 'none';
  canvas.style.width = '1280px';
  canvas.style.height = '720px';
  document.body.style.background = '#141b4d';
  const staged = stageShot(shotName);
  race = staged.race;
  minimap = minimapPoints(race.track);
  view.cameraZ = wrapZ(race.track, race.player.z - playerCameraZ());
  view.skyOffset = 1.7;
  view.clock = 12.5;
  screen = staged.screen === 'results' ? 'results' : 'race';
  renderRace(ctx, race, view, particles, 1 / 60);
  drawHud(ctx, race, minimap);
  if (screen === 'results') drawResults(ctx, race, view);
  document.title = `shot:${shotName}:ready`;
} else {
  requestAnimationFrame(frame);
}
