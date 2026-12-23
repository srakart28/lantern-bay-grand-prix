// Pseudo-3D renderer: projects track segments, paints the dusk harbour,
// the boardwalk road, scenery, karts and particle effects back to front.

import { VIEW, RACE, PALETTE, ITEMS } from './config.js';
import { segmentAt, wrapZ, loopDelta } from './track.js';
import { SCENERY_DRAW, drawKart, drawItemCrate, drawCoin, drawPaperLantern } from './sprites.js';

const SEG = RACE.segmentLength;
const ROAD_W = RACE.roadHalfWidth;
const CAMERA_DEPTH = RACE.cameraDepth;
const PLAYER_Z = RACE.cameraHeight * CAMERA_DEPTH;

export function playerCameraZ() {
  return PLAYER_Z;
}

function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(width / 2 + (p.screen.scale * p.camera.x * width) / 2);
  p.screen.y = Math.round(height / 2 - (p.screen.scale * p.camera.y * height) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_W * width) / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

export function createParticles() {
  return { list: [] };
}

export function spawnParticles(particles, kind, x, y, count, color) {
  for (let i = 0; i < count; i++) {
    particles.list.push({
      kind,
      x, y,
      vx: (Math.random() - 0.5) * 260,
      vy: -Math.random() * 240 - 40,
      life: 0.5 + Math.random() * 0.7,
      age: 0,
      size: 3 + Math.random() * 7,
      color,
    });
  }
}

function updateParticles(ctx, particles, dt) {
  particles.list = particles.list.filter((p) => {
    p.age += dt;
    if (p.age > p.life) return false;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.kind === 'splash' ? 900 : 320) * dt;
    const fade = 1 - p.age / p.life;
    ctx.globalAlpha = fade;
    ctx.fillStyle = p.color;
    if (p.kind === 'star') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.age * 6);
      ctx.fillRect(-p.size / 2, -p.size / 6, p.size, p.size / 3);
      ctx.fillRect(-p.size / 6, -p.size / 2, p.size / 3, p.size);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * fade + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return true;
  });
}

function drawSky(ctx, race, skyOffset, time) {
  const { width, height } = VIEW;
  const cup = race.track.cup;
  const grad = ctx.createLinearGradient(0, 0, 0, height * 0.62);
  grad.addColorStop(0, cup.sky[0]);
  grad.addColorStop(0.55, cup.sky[1]);
  grad.addColorStop(1, cup.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // stars
  ctx.fillStyle = 'rgba(255,246,227,0.85)';
  for (let i = 0; i < 90; i++) {
    const sx = ((i * 173.3 - skyOffset * 30) % (width + 40) + width + 40) % (width + 40) - 20;
    const sy = (i * 97.7) % (height * 0.34);
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.4 + i));
    ctx.globalAlpha = tw * (1 - sy / (height * 0.4));
    ctx.fillRect(sx, sy, 2.2, 2.2);
  }
  ctx.globalAlpha = 1;

  // moon with halo
  const moonX = width * 0.82 - skyOffset * 46;
  const moonY = height * 0.14;
  const halo = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 130);
  halo.addColorStop(0, 'rgba(255,240,200,0.5)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(moonX, moonY, 130, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.arc(moonX, moonY, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(230,205,160,0.8)';
  ctx.beginPath(); ctx.arc(moonX - 12, moonY - 8, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(moonX + 10, moonY + 12, 5, 0, Math.PI * 2); ctx.fill();

  // distant harbour hills + town lights, two parallax layers
  drawHills(ctx, skyOffset * 60, height * 0.47, '#241b4d', 46, 0);
  drawHills(ctx, skyOffset * 130, height * 0.52, '#1a1440', 34, 7);
  ctx.fillStyle = 'rgba(255,201,77,0.9)';
  for (let i = 0; i < 46; i++) {
    const lx = ((i * 61.7 - skyOffset * 130) % (width + 30) + width + 30) % (width + 30) - 15;
    const ly = height * 0.52 - 6 - ((i * 37) % 26);
    ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(time * 2 + i * 1.7));
    ctx.fillRect(lx, ly, 3, 3);
  }
  ctx.globalAlpha = 1;

  // sea band under the horizon
  const seaGrad = ctx.createLinearGradient(0, height * 0.5, 0, height);
  seaGrad.addColorStop(0, '#17557c');
  seaGrad.addColorStop(0.25, cup.sea);
  seaGrad.addColorStop(1, '#082a44');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, height * 0.5, width, height * 0.5);
  // moon glitter on the water
  ctx.fillStyle = 'rgba(255,233,184,0.35)';
  for (let i = 0; i < 26; i++) {
    const gy = height * 0.52 + i * i * 0.55;
    const gw = 14 + i * 4.5;
    const gx = moonX + Math.sin(time * 2.2 + i * 1.9) * (6 + i * 1.6);
    ctx.globalAlpha = Math.max(0, 0.5 - i * 0.017);
    ctx.fillRect(gx - gw / 2, gy, gw, 2.4);
  }
  ctx.globalAlpha = 1;
}

function drawHills(ctx, offset, baseY, color, amp, seed) {
  const { width } = VIEW;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY + amp);
  for (let x = 0; x <= width; x += 16) {
    const t = (x + offset) * 0.004;
    const y = baseY - Math.abs(Math.sin(t + seed)) * amp - Math.sin(t * 2.7 + seed) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, baseY + amp + 60);
  ctx.lineTo(0, baseY + amp + 60);
  ctx.closePath();
  ctx.fill();
}

function drawSegment(ctx, seg, width) {
  const p1 = seg.p1.screen;
  const p2 = seg.p2.screen;
  const band = Math.floor(seg.index / 3) % 2 === 0;
  const r1 = p1.w * 0.14;
  const r2 = p2.w * 0.14;

  // sand shoulders over the sea
  ctx.fillStyle = band ? PALETTE.sand : PALETTE.sandDark;
  ctx.fillRect(0, p2.y, width, p1.y - p2.y);

  // boardwalk planks
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
    band ? PALETTE.plankA : PALETTE.plankB);
  // plank seams
  if (p1.y - p2.y > 3) {
    ctx.strokeStyle = 'rgba(60,36,18,0.35)';
    ctx.lineWidth = Math.max(1, p1.w * 0.006);
    for (const t of [-0.66, -0.33, 0.33, 0.66]) {
      ctx.beginPath();
      ctx.moveTo(p1.x + p1.w * t, p1.y);
      ctx.lineTo(p2.x + p2.w * t, p2.y);
      ctx.stroke();
    }
  }
  // rumble edges
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y,
    band ? PALETTE.rumbleA : PALETTE.rumbleB);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y,
    band ? PALETTE.rumbleA : PALETTE.rumbleB);
  // centre lane dashes
  if (band) {
    const l1 = p1.w * 0.025;
    const l2 = p2.w * 0.025;
    polygon(ctx, p1.x - l1, p1.y, p1.x + l1, p1.y, p2.x + l2, p2.y, p2.x - l2, p2.y, PALETTE.lane);
  }
  // sandbar shortcut tint on the inside of the hairpin
  if (seg.shortcut) {
    const inside = seg.curve > 0 ? 1 : -1;
    const a1 = p1.x + inside * p1.w;
    const b1 = p1.x + inside * p1.w * 1.72;
    const a2 = p2.x + inside * p2.w;
    const b2 = p2.x + inside * p2.w * 1.72;
    polygon(ctx, a1, p1.y, b1, p1.y, b2, p2.y, a2, p2.y, 'rgba(255,222,150,0.85)');
  }
}

function drawFlat(ctx, seg, offset, draw) {
  const scale = seg.p1.screen.scale;
  const x = seg.p1.screen.x + scale * offset * ROAD_W * (VIEW.width / 2);
  const y = seg.p1.screen.y;
  draw(x, y, seg.p1.screen.w);
}

export function renderRace(ctx, race, view, particles, dt) {
  const { width, height } = VIEW;
  const track = race.track;
  const player = race.player;
  const time = race.time + view.clock;

  const baseSegment = segmentAt(track, view.cameraZ);
  const basePct = (view.cameraZ % SEG) / SEG;
  const playerSegment = segmentAt(track, player.z);
  const playerPct = (player.z % SEG) / SEG;
  const playerY = playerSegment.p1.world.y +
    (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPct;

  drawSky(ctx, race, view.skyOffset, time);

  let maxY = height;
  let x = 0;
  let dx = -(baseSegment.curve * basePct);

  const drawn = [];
  for (let n = 0; n < RACE.drawDistance; n++) {
    const seg = track.segments[(baseSegment.index + n) % track.count];
    seg.looped = seg.index < baseSegment.index;
    seg.fog = Math.pow(n / RACE.drawDistance, 2) * 0.82;
    seg.clip = maxY;

    const camZ = view.cameraZ - (seg.looped ? track.trackLength : 0);
    project(seg.p1, player.x * ROAD_W - x, playerY + RACE.cameraHeight, camZ, width, height);
    project(seg.p2, player.x * ROAD_W - x - dx, playerY + RACE.cameraHeight, camZ, width, height);

    x += dx;
    dx += seg.curve;

    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) {
      seg.hidden = true;
      continue;
    }
    seg.hidden = false;
    drawSegment(ctx, seg, width);
    drawn.push(seg);
    maxY = seg.p1.screen.y;
  }

  // Sprites, karts and hazards, far to near.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const scale = seg.p1.screen.scale;
    const clipH = seg.clip;

    const withClip = (fn) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, clipH);
      ctx.clip();
      fn();
      ctx.restore();
    };

    for (const sprite of seg.sprites) {
      const destW = Math.min(560, seg.p1.screen.w * 0.52 * (sprite.scale || 1));
      if (destW < 4) continue;
      const destX = seg.p1.screen.x + scale * sprite.offset * ROAD_W * (width / 2);
      withClip(() => {
        ctx.save();
        ctx.translate(destX, seg.p1.screen.y);
        SCENERY_DRAW[sprite.kind](ctx, destW, time, { ...sprite, phase: seg.index * 1.37 });
        ctx.restore();
      });
    }

    if (seg.gate) drawGate(ctx, seg, time);

    for (const pad of seg.pads) {
      drawFlat(ctx, seg, pad.offset, (px, py, s) => {
        const w = s * 0.2;
        if (w < 3) return;
        const pulse = 0.65 + 0.35 * Math.sin(time * 7);
        ctx.fillStyle = `rgba(46,196,182,${pulse})`;
        ctx.beginPath();
        ctx.moveTo(px - w, py);
        ctx.lineTo(px, py - w * 0.5);
        ctx.lineTo(px + w, py);
        ctx.lineTo(px + w * 0.55, py);
        ctx.lineTo(px, py - w * 0.24);
        ctx.lineTo(px - w * 0.55, py);
        ctx.closePath();
        ctx.fill();
      });
    }
    for (const slick of seg.slicks) {
      drawFlat(ctx, seg, slick.offset, (px, py, s) => {
        const w = s * 0.22;
        if (w < 3) return;
        ctx.fillStyle = 'rgba(16,19,31,0.88)';
        ctx.beginPath();
        ctx.ellipse(px, py, w, w * 0.26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(140,170,255,0.35)';
        ctx.beginPath();
        ctx.ellipse(px - w * 0.3, py - w * 0.06, w * 0.34, w * 0.08, -0.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    for (const bomb of seg.bombs) {
      drawFlat(ctx, seg, bomb.offset, (px, py, s) => {
        const w = s * 0.11;
        if (w < 3) return;
        ctx.save();
        ctx.translate(px, py);
        drawPaperLantern(ctx, 0, -w * 0.6, w, time, seg.index);
        ctx.fillStyle = Math.sin(time * 26) > 0 ? '#fff' : '#e8433f';
        ctx.beginPath(); ctx.arc(0, -w * 1.32, w * 0.16, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
    }
    for (const coin of seg.coins) {
      if (coin.taken) continue;
      drawFlat(ctx, seg, coin.offset, (px, py, s) => {
        const w = s * 0.095;
        if (w < 3) return;
        ctx.save();
        ctx.translate(px, py);
        drawCoin(ctx, w, time, seg.index * 0.8);
        ctx.restore();
      });
    }
    for (const crate of seg.crates) {
      if (crate.taken) continue;
      drawFlat(ctx, seg, crate.offset, (px, py, s) => {
        const w = s * 0.17;
        if (w < 4) return;
        ctx.save();
        ctx.translate(px, py);
        drawItemCrate(ctx, w, time, seg.index * 1.1 + crate.offset * 4);
        ctx.restore();
      });
    }

    // rival karts standing on this segment
    for (const kart of race.karts) {
      if (kart.isPlayer) continue;
      if (segmentAt(track, kart.z).index !== seg.index) continue;
      const kartScale = Math.min(360, seg.p1.screen.w * 0.37);
      if (kartScale < 5) continue;
      const destX = seg.p1.screen.x + scale * kart.x * ROAD_W * (width / 2);
      const pct = (kart.z % SEG) / SEG;
      const destY = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * pct;
      withClip(() => {
        ctx.save();
        ctx.translate(destX, destY);
        if (race.time < kart.spinUntil) ctx.rotate(Math.sin(race.time * 18 + kart.id) * 0.5);
        drawKart(ctx, kart.racer, kartScale, {
          steer: kart.steer,
          boosting: race.time < kart.boostUntil,
          shield: kart.shield,
          itemGlyph: kart.item ? ITEMS[kart.item].glyph : null,
          itemColor: kart.item ? ITEMS[kart.item].color : null,
          time,
          phase: kart.id * 2.1,
          bounce: Math.abs(Math.sin(time * 16 + kart.id * 3)) * kartScale * 0.012,
        });
        ctx.restore();
        drawNameTag(ctx, kart, destX, destY - kartScale * 1.02, kartScale);
      });
    }

    // rockets on this segment
    for (const rocket of race.rockets) {
      if (segmentAt(track, rocket.z).index !== seg.index) continue;
      const w = seg.p1.screen.w * 0.13;
      if (w < 3) continue;
      const destX = seg.p1.screen.x + scale * rocket.x * ROAD_W * (width / 2);
      ctx.save();
      ctx.translate(destX, seg.p1.screen.y - w * 0.8);
      drawRocket(ctx, w, time);
      ctx.restore();
    }

    if (seg.fog > 0.03) {
      ctx.fillStyle = `rgba(58,42,114,${seg.fog * 0.55})`;
      ctx.fillRect(0, seg.p2.screen.y, width, seg.p1.screen.y - seg.p2.screen.y);
    }
  }

  // The player's own kart, big in the frame.
  const speedPct = Math.abs(player.speed) / RACE.maxSpeed;
  const kartW = width * 0.235;
  const kartX = width / 2 + player.steer * width * 0.012;
  const kartY = height - 26 + Math.sin(time * 21) * speedPct * 2.4;
  ctx.save();
  ctx.translate(kartX, kartY);
  if (race.time < player.spinUntil) ctx.rotate(Math.sin(race.time * 16) * 0.55);
  drawKart(ctx, player.racer, kartW, {
    steer: player.steer,
    boosting: race.time < player.boostUntil,
    shield: player.shield,
    itemGlyph: null,
    time,
    phase: 0,
    bounce: Math.abs(Math.sin(time * 17)) * speedPct * 3,
  });
  ctx.restore();

  // drift sparks + boost streaks
  if (player.drifting && speedPct > 0.4) {
    const color = player.drift > 0.7 ? '#7fd8f7' : player.drift > 0.35 ? '#ffd23f' : '#ffffff';
    spawnParticles(particles, 'spark', kartX - kartW * 0.4, kartY - 8, 2, color);
    spawnParticles(particles, 'spark', kartX + kartW * 0.4, kartY - 8, 2, color);
  }
  if (race.time < player.boostUntil) {
    ctx.strokeStyle = 'rgba(255,240,200,0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + time * 3;
      const r1 = 300 + Math.random() * 160;
      const cx = width / 2 + Math.cos(ang) * r1 * 1.5;
      const cy = height / 2 + Math.sin(ang) * r1 * 0.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * 46, cy + Math.sin(ang) * 26);
      ctx.stroke();
    }
  }
  updateParticles(ctx, particles, dt);

  // vignette
  const vig = ctx.createRadialGradient(width / 2, height / 2, height * 0.42, width / 2, height / 2, height * 0.95);
  vig.addColorStop(0, 'rgba(8,8,28,0)');
  vig.addColorStop(1, 'rgba(8,8,28,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
}

function drawNameTag(ctx, kart, x, y, kartScale) {
  if (kartScale < 42 || kartScale > 300) return;
  ctx.font = `bold ${Math.min(21, Math.max(11, kartScale * 0.13))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  const label = `${kart.position}. ${kart.racer.name}`;
  const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = 'rgba(10,14,38,0.62)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - kartScale * 0.17, w, kartScale * 0.21, 8);
  ctx.fill();
  ctx.fillStyle = kart.racer.trim;
  ctx.fillRect(x - w / 2, y - kartScale * 0.17, 5, kartScale * 0.21);
  ctx.fillStyle = '#fff6e3';
  ctx.fillText(label, x + 3, y - kartScale * 0.015);
}

function drawRocket(ctx, w, time) {
  const grad = ctx.createLinearGradient(0, w * 0.9, 0, -w * 0.9);
  grad.addColorStop(0, 'rgba(255,150,60,0)');
  grad.addColorStop(1, 'rgba(255,200,90,0.9)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.22, w * 0.25);
  ctx.lineTo(w * 0.22, w * 0.25);
  ctx.lineTo(0, w * (1.1 + Math.random() * 0.5));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8433f';
  ctx.beginPath();
  ctx.ellipse(0, -w * 0.25, w * 0.3, w * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, w * 0.1); ctx.lineTo(-w * 0.62, w * 0.55); ctx.lineTo(-w * 0.12, w * 0.42);
  ctx.moveTo(w * 0.3, w * 0.1); ctx.lineTo(w * 0.62, w * 0.55); ctx.lineTo(w * 0.12, w * 0.42);
  ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.beginPath(); ctx.arc(0, -w * 0.45, w * 0.14, 0, Math.PI * 2); ctx.fill();
  void time;
}

function drawGate(ctx, seg, time) {
  const p = seg.p1.screen;
  const w = p.w;
  if (w < 30) return;
  const postH = w * 1.05;
  ctx.fillStyle = '#8c2f39';
  ctx.fillRect(p.x - w * 1.18, p.y - postH, w * 0.11, postH);
  ctx.fillRect(p.x + w * 1.07, p.y - postH, w * 0.11, postH);
  ctx.fillStyle = '#a83a44';
  ctx.fillRect(p.x - w * 1.3, p.y - postH - w * 0.14, w * 2.6, w * 0.15);
  ctx.fillRect(p.x - w * 1.22, p.y - postH * 0.82, w * 2.44, w * 0.09);
  // hanging lanterns + banner
  for (let i = 0; i < 7; i++) {
    const lx = p.x - w * 1.05 + (w * 2.1 * i) / 6;
    ctx.save();
    ctx.translate(lx, p.y - postH * 0.82 + w * 0.16);
    drawPaperLantern(ctx, 0, 0, w * 0.17, time, i * 1.3 + seg.index);
    ctx.restore();
  }
  if (w > 150) {
    ctx.fillStyle = '#fff6e3';
    ctx.font = `bold ${w * 0.11}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('LANTERN BAY GRAND PRIX', p.x, p.y - postH - w * 0.025);
  }
}

// Distance helper re-exported for HUD gap arrows.
export function kartGap(track, a, b) {
  return loopDelta(track, a.z, b.z);
}
export { wrapZ };
