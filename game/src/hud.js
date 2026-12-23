// HUD and screens: position, lap counter, item slot, minimap, leaderboard,
// title / cup select / pause / results panels.

import { VIEW, RACE, PALETTE, ITEMS, CUPS, CONTROLS, ordinal, formatTime } from './config.js';
import { standings, gapSeconds } from './state.js';
import { drawKart, drawPaperLantern } from './sprites.js';
import { RACERS } from './config.js';

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = PALETTE.hudInk;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = PALETTE.cream, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, race, minimap) {
  const { width, height } = VIEW;
  const player = race.player;

  // --- top-left: position + lap ---
  panel(ctx, 18, 16, 252, 118);
  text(ctx, ordinal(player.position), 36, 84, 62, PALETTE.gold);
  text(ctx, `/ ${race.karts.length}`, 150, 84, 30, 'rgba(255,246,227,0.75)');
  text(ctx, `LAP ${Math.min(player.lap, RACE.laps)}/${RACE.laps}`, 36, 118, 27);
  text(ctx, race.track.cup.name.toUpperCase(), 158, 118, 17, 'rgba(255,214,150,0.9)');

  // --- top-centre: race clock + best lap ---
  panel(ctx, width / 2 - 128, 16, 256, 66);
  text(ctx, formatTime(race.phase === 'countdown' ? 0 : race.time), width / 2, 52, 34, PALETTE.cream, 'center');
  text(ctx, player.bestLap ? `BEST ${formatTime(player.bestLap)}` : 'BEST --:--.---',
    width / 2, 74, 16, 'rgba(255,214,150,0.9)', 'center');

  // --- top-right: leaderboard ---
  const boardW = 268;
  panel(ctx, width - boardW - 18, 16, boardW, 40 + race.karts.length * 30);
  text(ctx, 'STANDINGS', width - boardW + 2, 44, 17, PALETTE.gold);
  standings(race).forEach((kart, i) => {
    const y = 74 + i * 30;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,201,77,0.22)';
      ctx.beginPath();
      ctx.roundRect(width - boardW - 10, y - 21, boardW - 16, 27, 8);
      ctx.fill();
    }
    ctx.fillStyle = kart.racer.body;
    ctx.beginPath();
    ctx.roundRect(width - boardW + 2, y - 18, 20, 20, 5);
    ctx.fill();
    text(ctx, `${i + 1}`, width - boardW + 30, y, 19, PALETTE.cream);
    text(ctx, kart.racer.name, width - boardW + 56, y, 17,
      kart.isPlayer ? PALETTE.gold : PALETTE.cream);
    const gap = kart.finished ? 'FIN' : i === 0 ? '—' : `+${gapSeconds(race, kart).toFixed(1)}`;
    text(ctx, gap, width - 34, y, 16, 'rgba(255,246,227,0.8)', 'right');
  });

  // --- bottom-left: minimap ---
  const mapSize = 196;
  const mapX = 18;
  const mapY = height - mapSize - 18;
  panel(ctx, mapX, mapY, mapSize, mapSize);
  drawMinimap(ctx, race, minimap, mapX + 14, mapY + 14, mapSize - 28, mapSize - 28);

  // --- bottom-right: item slot + speed + coins ---
  const slot = 118;
  const slotX = width - slot - 22;
  const slotY = height - slot - 96;
  panel(ctx, slotX, slotY, slot, slot, 20);
  if (player.item) {
    const item = ITEMS[player.item];
    const pulse = 1 + Math.sin(race.time * 6) * 0.05;
    ctx.save();
    ctx.translate(slotX + slot / 2, slotY + slot / 2 - 12);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff6e3';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff6e3';
    ctx.font = 'bold 38px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.glyph, 0, 14);
    ctx.restore();
    text(ctx, item.short, slotX + slot / 2, slotY + slot - 14, 19, PALETTE.gold, 'center');
    text(ctx, 'E', slotX + slot - 16, slotY + 24, 17, 'rgba(255,246,227,0.85)', 'center');
  } else {
    text(ctx, '?', slotX + slot / 2, slotY + slot / 2 + 16, 52, 'rgba(255,246,227,0.35)', 'center');
    text(ctx, 'NO ITEM', slotX + slot / 2, slotY + slot - 14, 16, 'rgba(255,246,227,0.55)', 'center');
  }
  if (player.shield) {
    text(ctx, '◎ SHIELD UP', slotX + slot / 2, slotY - 12, 18, '#7fd8f7', 'center');
  }

  const kmh = Math.round(Math.abs(player.speed) / RACE.maxSpeed * 168);
  panel(ctx, width - 252, height - 78, 234, 60);
  text(ctx, `★ ${player.coins}`, width - 234, height - 34, 24, PALETTE.gold);
  text(ctx, `${kmh}`, width - 96, height - 34, 40, PALETTE.cream, 'right');
  text(ctx, 'km/h', width - 88, height - 34, 18, 'rgba(255,214,150,0.9)');

  // --- drift charge bar above the player kart ---
  if (player.drifting || player.drift > 0) {
    const bw = 240;
    const bx = width / 2 - bw / 2;
    const by = height - 128;
    ctx.fillStyle = 'rgba(10,14,38,0.65)';
    ctx.beginPath(); ctx.roundRect(bx, by, bw, 16, 8); ctx.fill();
    const color = player.drift > 0.7 ? '#7fd8f7' : player.drift > 0.35 ? '#ffd23f' : '#f4ead8';
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(bx + 3, by + 3, (bw - 6) * player.drift, 10, 5); ctx.fill();
    text(ctx, 'DRIFT', width / 2, by - 8, 15, color, 'center');
  }

  // --- centre message ---
  if (race.message && race.time < race.message.until) {
    const remain = race.message.until - race.time;
    ctx.globalAlpha = Math.min(1, remain * 2.5);
    ctx.font = 'bold 37px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(10,14,38,0.85)';
    ctx.strokeText(race.message.text, width / 2, 168);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(race.message.text, width / 2, 168);
    ctx.globalAlpha = 1;
  }

  // --- countdown lights ---
  if (race.phase === 'countdown') {
    const lit = race.countdown > 2.6 ? 1 : race.countdown > 1.6 ? 2 : race.countdown > 0.6 ? 3 : 3;
    panel(ctx, width / 2 - 150, 196, 300, 96, 22);
    for (let i = 0; i < 3; i++) {
      const cx = width / 2 - 84 + i * 84;
      const on = i < lit;
      ctx.fillStyle = on ? '#e8433f' : 'rgba(255,246,227,0.18)';
      if (on) {
        const glow = ctx.createRadialGradient(cx, 244, 4, cx, 244, 52);
        glow.addColorStop(0, 'rgba(232,67,63,0.65)');
        glow.addColorStop(1, 'rgba(232,67,63,0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(cx, 244, 52, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff5a52';
      }
      ctx.beginPath(); ctx.arc(cx, 244, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,246,227,0.7)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    text(ctx, 'GET READY…', width / 2, 338, 30, PALETTE.cream, 'center');
  }
}

function drawMinimap(ctx, race, minimap, x, y, w, h) {
  const { pts, minX, maxX, minY, maxY } = minimap;
  const scaleX = w / (maxX - minX || 1);
  const scaleY = h / (maxY - minY || 1);
  const px = (p) => x + (p.x - minX) * scaleX;
  const py = (p) => y + (p.y - minY) * scaleY;

  ctx.strokeStyle = 'rgba(255,246,227,0.28)';
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(px(p), py(p)) : ctx.lineTo(px(p), py(p))));
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#e8c98f';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // start line tick
  ctx.fillStyle = '#fff6e3';
  ctx.fillRect(px(pts[0]) - 5, py(pts[0]) - 2, 10, 4);

  for (const kart of race.karts) {
    const idx = Math.floor(((kart.z / RACE.segmentLength) % pts.length + pts.length) % pts.length);
    const p = pts[idx];
    ctx.fillStyle = kart.racer.body;
    ctx.strokeStyle = kart.isPlayer ? '#fff6e3' : 'rgba(10,14,38,0.8)';
    ctx.lineWidth = kart.isPlayer ? 3 : 1.6;
    ctx.beginPath();
    ctx.arc(px(p), py(p), kart.isPlayer ? 7.5 : 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

export function drawTitle(ctx, view) {
  const { width, height } = VIEW;
  const t = view.clock;
  // dusk backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#141b4d');
  grad.addColorStop(0.55, '#3a2a72');
  grad.addColorStop(0.8, '#b84a6e');
  grad.addColorStop(1, '#0d3b5c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(255,246,227,0.85)';
  for (let i = 0; i < 110; i++) {
    ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.3 + i * 2.1));
    ctx.fillRect((i * 173.3) % width, (i * 97.7) % (height * 0.5), 2.2, 2.2);
  }
  ctx.globalAlpha = 1;
  // lantern strings
  for (let row = 0; row < 2; row++) {
    const y0 = 54 + row * 92;
    ctx.strokeStyle = 'rgba(20,16,40,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20, y0);
    ctx.quadraticCurveTo(width / 2, y0 + 120, width + 20, y0 - 10);
    ctx.stroke();
    for (let i = 0; i < 13; i++) {
      const u = i / 12;
      const lx = -20 + (width + 40) * u;
      const ly = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (y0 + 120) + u * u * (y0 - 10);
      ctx.save();
      ctx.translate(lx, ly + 30);
      drawPaperLantern(ctx, 0, 0, 34 - row * 6, t, i * 1.4 + row * 5);
      ctx.restore();
    }
  }
  // sea + boardwalk strip
  ctx.fillStyle = '#0d3b5c';
  ctx.fillRect(0, height * 0.78, width, height * 0.22);
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath();
  ctx.moveTo(width * 0.3, height);
  ctx.lineTo(width * 0.46, height * 0.78);
  ctx.lineTo(width * 0.54, height * 0.78);
  ctx.lineTo(width * 0.7, height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f4ead8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(width * 0.5, height);
  ctx.lineTo(width * 0.5, height * 0.78);
  ctx.setLineDash([26, 30]);
  ctx.stroke();
  ctx.setLineDash([]);

  // hero karts
  const hero = [RACERS[1], RACERS[0], RACERS[2]];
  hero.forEach((racer, i) => {
    ctx.save();
    ctx.translate(width / 2 + (i - 1) * 300, height * 0.97 - (i === 1 ? 6 : 26));
    drawKart(ctx, racer, i === 1 ? 330 : 250, { time: t, phase: i * 2.4, boosting: i === 1, steer: (i - 1) * 0.5 });
    ctx.restore();
  });

  text(ctx, 'LANTERN BAY', width / 2, 252, 104, PALETTE.cream, 'center');
  text(ctx, 'G R A N D   P R I X', width / 2, 316, 54, PALETTE.gold, 'center');
  text(ctx, '8 racers · 3 laps · fireworks, ink and one very sneaky sandbar',
    width / 2, 356, 24, 'rgba(255,246,227,0.92)', 'center', 'normal');

  // cup cards
  CUPS.forEach((cup, i) => {
    const cw = 430;
    const cx = width / 2 + (i === 0 ? -cw - 18 : 18);
    const cy = 392;
    const selected = view.cupIndex === i;
    panel(ctx, cx, cy, cw, 104, 18);
    if (selected) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(cx, cy, cw, 104, 18); ctx.stroke();
    }
    text(ctx, `${i + 1}. ${cup.name}`, cx + 24, cy + 42, 31, selected ? PALETTE.gold : PALETTE.cream);
    ctx.font = 'normal 18px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,246,227,0.85)';
    wrapText(ctx, cup.tagline, cx + 24, cy + 72, cw - 48, 22);
  });

  const blink = Math.sin(t * 4) > -0.25;
  if (blink) text(ctx, 'PRESS ENTER TO RACE', width / 2, 548, 34, PALETTE.cream, 'center');
  text(ctx, '← → choose cup · H how to play · M mute', width / 2, 584, 20,
    'rgba(255,246,227,0.8)', 'center', 'normal');
}

function wrapText(ctx, str, x, y, maxW, lineH) {
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
}

export function drawHelp(ctx) {
  const { width, height } = VIEW;
  ctx.fillStyle = 'rgba(8,10,32,0.78)';
  ctx.fillRect(0, 0, width, height);
  panel(ctx, width / 2 - 360, 92, 720, 536, 22);
  text(ctx, 'HOW TO PLAY', width / 2, 152, 42, PALETTE.gold, 'center');
  let y = 206;
  for (const [key, action] of CONTROLS) {
    text(ctx, key, width / 2 - 300, y, 23, PALETTE.cream);
    text(ctx, action, width / 2 - 40, y, 23, 'rgba(255,246,227,0.88)', 'left', 'normal');
    y += 40;
  }
  y += 8;
  const tips = [
    'Grab glowing ? crates — leaders get shields and ink,',
    'tail-enders get firework rockets. Coins charge a boost.',
    'Drift through the lighthouse hairpin, or cut across the',
    'pale sandbar inside it. Boost pads glow teal. First home wins!',
  ];
  for (const line of tips) {
    text(ctx, line, width / 2, y, 21, 'rgba(255,214,150,0.95)', 'center', 'normal');
    y += 30;
  }
  text(ctx, 'ENTER / ESC — back', width / 2, y + 18, 20, PALETTE.cream, 'center');
}

export function drawPause(ctx) {
  const { width, height } = VIEW;
  ctx.fillStyle = 'rgba(8,10,32,0.62)';
  ctx.fillRect(0, 0, width, height);
  panel(ctx, width / 2 - 220, height / 2 - 130, 440, 260, 22);
  text(ctx, 'PAUSED', width / 2, height / 2 - 52, 48, PALETTE.gold, 'center');
  text(ctx, 'P / ESC — resume', width / 2, height / 2 + 6, 24, PALETTE.cream, 'center', 'normal');
  text(ctx, 'R — restart race', width / 2, height / 2 + 46, 24, PALETTE.cream, 'center', 'normal');
  text(ctx, 'Q — back to title', width / 2, height / 2 + 86, 24, PALETTE.cream, 'center', 'normal');
}

export function drawResults(ctx, race, view) {
  const { width, height } = VIEW;
  ctx.fillStyle = 'rgba(8,10,32,0.55)';
  ctx.fillRect(0, 0, width, height);
  const board = standings(race);
  const playerPlace = board.findIndex((k) => k.isPlayer) + 1;

  panel(ctx, width / 2 - 380, 64, 760, 560, 24);
  text(ctx, playerPlace === 1 ? '🏮 CHAMPION OF THE BAY! 🏮' : `YOU FINISHED ${ordinal(playerPlace).toUpperCase()}`,
    width / 2, 132, 44, PALETTE.gold, 'center');
  text(ctx, `${race.track.cup.name} · ${RACE.laps} laps · best lap ${formatTime(race.player.bestLap)} · ★ ${race.player.coins} coins`,
    width / 2, 168, 21, 'rgba(255,246,227,0.9)', 'center', 'normal');

  board.forEach((kart, i) => {
    const y = 222 + i * 46;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,201,77,0.2)';
      ctx.beginPath(); ctx.roundRect(width / 2 - 348, y - 33, 696, 42, 10); ctx.fill();
    }
    text(ctx, ordinal(i + 1), width / 2 - 320, y, 28, i === 0 ? PALETTE.gold : PALETTE.cream);
    ctx.save();
    ctx.translate(width / 2 - 238, y + 4);
    drawKart(ctx, kart.racer, 58, { time: view.clock, phase: i });
    ctx.restore();
    text(ctx, kart.racer.name, width / 2 - 190, y, 26, kart.isPlayer ? PALETTE.gold : PALETTE.cream);
    const detail = kart.finished
      ? formatTime(kart.finishTime)
      : `+${gapSeconds(race, kart).toFixed(1)}s · lap ${Math.min(kart.lap, RACE.laps)}`;
    text(ctx, detail, width / 2 + 320, y, 23, 'rgba(255,246,227,0.85)', 'right', 'normal');
  });

  text(ctx, 'ENTER — race again      Q — title', width / 2, 600, 24, PALETTE.cream, 'center');
}
