// Canvas-drawn sprites: karts seen from behind, festival scenery, items.
// Every sprite is drawn around (0,0) = ground centre, sized by `w` pixels.

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawKart(ctx, racer, w, opts = {}) {
  const u = w / 100; // unit: kart is 100 units wide, ~78 tall
  const lean = (opts.steer || 0) * 0.06;
  const bounce = opts.bounce || 0;
  ctx.save();
  ctx.translate(0, bounce * u);
  ctx.rotate(lean);

  // shadow
  ctx.fillStyle = 'rgba(8,10,30,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * u, 52 * u, 9 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  // rear wheels (big) and front wheels peeking out
  const wheel = (x, y, ww, hh) => {
    ctx.fillStyle = '#191c2b';
    roundRect(ctx, x - ww / 2, y - hh, ww, hh, ww * 0.32);
    ctx.fill();
    ctx.fillStyle = '#3a3f5c';
    roundRect(ctx, x - ww * 0.28, y - hh * 0.82, ww * 0.56, hh * 0.64, ww * 0.2);
    ctx.fill();
    ctx.fillStyle = racer.trim;
    ctx.beginPath();
    ctx.arc(x, y - hh * 0.5, ww * 0.16, 0, Math.PI * 2);
    ctx.fill();
  };
  wheel(-40 * u, 0, 21 * u, 30 * u);
  wheel(40 * u, 0, 21 * u, 30 * u);
  wheel(-34 * u, -16 * u, 13 * u, 18 * u);
  wheel(34 * u, -16 * u, 13 * u, 18 * u);

  // boost flames
  if (opts.boosting) {
    const flicker = 0.8 + Math.random() * 0.5;
    for (const side of [-1, 1]) {
      const fx = side * 17 * u;
      const grad = ctx.createLinearGradient(fx, -8 * u, fx, 26 * u * flicker);
      grad.addColorStop(0, '#fff3b0');
      grad.addColorStop(0.4, '#ffb703');
      grad.addColorStop(1, 'rgba(232,67,63,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx - 6 * u, -9 * u);
      ctx.lineTo(fx + 6 * u, -9 * u);
      ctx.lineTo(fx, 26 * u * flicker);
      ctx.closePath();
      ctx.fill();
    }
  }

  // exhausts
  ctx.fillStyle = '#8d99ae';
  roundRect(ctx, -22 * u, -13 * u, 10 * u, 7 * u, 3 * u); ctx.fill();
  roundRect(ctx, 12 * u, -13 * u, 10 * u, 7 * u, 3 * u); ctx.fill();

  // body shell
  const bodyGrad = ctx.createLinearGradient(0, -46 * u, 0, -4 * u);
  bodyGrad.addColorStop(0, racer.body);
  bodyGrad.addColorStop(1, shade(racer.body, -38));
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-38 * u, -6 * u);
  ctx.quadraticCurveTo(-40 * u, -30 * u, -26 * u, -38 * u);
  ctx.lineTo(26 * u, -38 * u);
  ctx.quadraticCurveTo(40 * u, -30 * u, 38 * u, -6 * u);
  ctx.quadraticCurveTo(0, 2 * u, -38 * u, -6 * u);
  ctx.closePath();
  ctx.fill();
  // trim stripe + rear wing
  ctx.fillStyle = racer.trim;
  roundRect(ctx, -38 * u, -16 * u, 76 * u, 6 * u, 3 * u); ctx.fill();
  ctx.fillStyle = shade(racer.body, -24);
  roundRect(ctx, -30 * u, -52 * u, 6 * u, 16 * u, 2 * u); ctx.fill();
  roundRect(ctx, 24 * u, -52 * u, 6 * u, 16 * u, 2 * u); ctx.fill();
  ctx.fillStyle = racer.trim;
  roundRect(ctx, -42 * u, -58 * u, 84 * u, 9 * u, 4 * u); ctx.fill();
  ctx.fillStyle = 'rgba(20,16,40,0.85)';
  ctx.font = `bold ${7.5 * u}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(racer.driver.toUpperCase().slice(0, 10), 0, -51 * u);

  // seat + driver torso
  ctx.fillStyle = '#23263d';
  roundRect(ctx, -17 * u, -52 * u, 34 * u, 22 * u, 8 * u); ctx.fill();
  ctx.fillStyle = racer.scarf;
  roundRect(ctx, -13 * u, -56 * u, 26 * u, 20 * u, 9 * u); ctx.fill();
  // arms to the wheel
  ctx.strokeStyle = racer.scarf;
  ctx.lineWidth = 7 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12 * u, -48 * u); ctx.lineTo(-19 * u, -38 * u);
  ctx.moveTo(12 * u, -48 * u); ctx.lineTo(19 * u, -38 * u);
  ctx.stroke();
  // scarf tails streaming
  const wave = Math.sin((opts.time || 0) * 14 + (opts.phase || 0)) * 3 * u;
  ctx.strokeStyle = racer.trim;
  ctx.lineWidth = 5 * u;
  ctx.beginPath();
  ctx.moveTo(6 * u, -58 * u);
  ctx.quadraticCurveTo(16 * u, -54 * u + wave, 24 * u, -46 * u + wave * 1.6);
  ctx.stroke();

  // helmet
  const helmGrad = ctx.createRadialGradient(-5 * u, -72 * u, 3 * u, 0, -66 * u, 17 * u);
  helmGrad.addColorStop(0, '#ffffff');
  helmGrad.addColorStop(0.35, racer.helmet);
  helmGrad.addColorStop(1, shade(racer.helmet, -42));
  ctx.fillStyle = helmGrad;
  ctx.beginPath();
  ctx.arc(0, -66 * u, 15.5 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = racer.body;
  ctx.beginPath();
  ctx.arc(0, -66 * u, 15.5 * u, Math.PI * 1.15, Math.PI * 1.85);
  ctx.lineTo(0, -66 * u);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-6 * u, -74 * u, 4.5 * u, 2.6 * u, -0.6, 0, Math.PI * 2);
  ctx.fill();

  // held item bubble above the kart
  if (opts.itemGlyph) {
    ctx.fillStyle = 'rgba(255,246,227,0.92)';
    ctx.beginPath();
    ctx.arc(26 * u, -84 * u, 11 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = opts.itemColor || '#ffc94d';
    ctx.lineWidth = 2.4 * u;
    ctx.stroke();
    ctx.fillStyle = opts.itemColor || '#333';
    ctx.font = `bold ${13 * u}px system-ui, sans-serif`;
    ctx.fillText(opts.itemGlyph, 26 * u, -79.5 * u);
  }

  // bubble shield
  if (opts.shield) {
    const grad = ctx.createRadialGradient(-14 * u, -70 * u, 6 * u, 0, -38 * u, 58 * u);
    grad.addColorStop(0, 'rgba(190,240,255,0.10)');
    grad.addColorStop(0.8, 'rgba(127,216,247,0.16)');
    grad.addColorStop(1, 'rgba(127,216,247,0.55)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -38 * u, 57 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,245,255,0.8)';
    ctx.lineWidth = 2 * u;
    ctx.stroke();
  }
  ctx.restore();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp255((n >> 16) + amt);
  const g = clamp255(((n >> 8) & 0xff) + amt);
  const b = clamp255((n & 0xff) + amt);
  return `rgb(${r},${g},${b})`;
}
function clamp255(v) { return Math.max(0, Math.min(255, v)); }

export function drawLanternPole(ctx, w, time, phase) {
  const h = w * 2.6;
  ctx.fillStyle = '#3a2a1e';
  ctx.fillRect(-w * 0.035, -h, w * 0.07, h);
  ctx.fillRect(-w * 0.3, -h, w * 0.6, w * 0.06);
  for (const side of [-0.24, 0.24]) {
    drawPaperLantern(ctx, side * w, -h + w * 0.34, w * 0.3, time, phase + side * 9);
  }
}

export function drawPaperLantern(ctx, x, y, w, time, phase) {
  const sway = Math.sin(time * 1.7 + phase) * w * 0.05;
  const glow = ctx.createRadialGradient(x + sway, y, w * 0.1, x + sway, y, w * 1.5);
  glow.addColorStop(0, 'rgba(255,190,90,0.5)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x + sway, y, w * 1.5, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createLinearGradient(x, y - w * 0.55, x, y + w * 0.55);
  body.addColorStop(0, '#ffe3a3');
  body.addColorStop(0.5, '#ffb36b');
  body.addColorStop(1, '#e8734a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(x + sway, y, w * 0.5, w * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,70,30,0.55)';
  ctx.lineWidth = Math.max(1, w * 0.03);
  for (const t of [-0.32, 0, 0.32]) {
    ctx.beginPath();
    ctx.ellipse(x + sway, y, w * (0.5 - Math.abs(t) * 0.5), w * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
    void t;
  }
  ctx.fillStyle = '#7c3f21';
  ctx.fillRect(x + sway - w * 0.16, y - w * 0.66, w * 0.32, w * 0.12);
  ctx.fillRect(x + sway - w * 0.16, y + w * 0.54, w * 0.32, w * 0.12);
}

export function drawPalm(ctx, w, flip) {
  const h = w * 2.2;
  ctx.save();
  if (flip) ctx.scale(-1, 1);
  ctx.strokeStyle = '#5d4630';
  ctx.lineWidth = w * 0.09;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(w * 0.12, -h * 0.6, w * 0.34, -h);
  ctx.stroke();
  ctx.strokeStyle = '#2e7d5b';
  ctx.lineWidth = w * 0.07;
  for (let i = 0; i < 7; i++) {
    const ang = Math.PI * (0.08 + i * 0.15);
    const ex = w * 0.34 + Math.cos(ang) * w * 0.95;
    const ey = -h - Math.sin(ang) * w * 0.45 + w * 0.34;
    ctx.beginPath();
    ctx.moveTo(w * 0.34, -h);
    ctx.quadraticCurveTo(w * 0.34 + Math.cos(ang) * w * 0.55, -h - Math.sin(ang) * w * 0.5, ex, ey);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath(); ctx.arc(w * 0.3, -h + w * 0.06, w * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w * 0.42, -h + w * 0.1, w * 0.08, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawStall(ctx, w, time, phase) {
  const h = w * 1.15;
  ctx.fillStyle = '#6b4630';
  ctx.fillRect(-w * 0.5, -h * 0.62, w, h * 0.62);
  ctx.fillStyle = '#8a5a3b';
  ctx.fillRect(-w * 0.54, -h * 0.68, w * 1.08, h * 0.09);
  // striped awning
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#f4ead8' : '#d94f4f';
    const x = -w * 0.58 + (w * 1.16 * i) / 6;
    ctx.beginPath();
    ctx.moveTo(x, -h);
    ctx.lineTo(x + (w * 1.16) / 6, -h);
    ctx.lineTo(x + (w * 1.16) / 6 + w * 0.05, -h * 0.7);
    ctx.lineTo(x - w * 0.05, -h * 0.7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-w * 0.52, -h, w * 0.05, h * 0.4);
  ctx.fillRect(w * 0.47, -h, w * 0.05, h * 0.4);
  // goods + lanterns
  const goods = ['#ffd23f', '#e8433f', '#2ec4b6', '#f28c28', '#ff8fab'];
  goods.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(-w * 0.36 + i * w * 0.18, -h * 0.72, w * 0.07, 0, Math.PI * 2);
    ctx.fill();
  });
  drawPaperLantern(ctx, -w * 0.44, -h * 0.52, w * 0.17, time, phase);
  drawPaperLantern(ctx, w * 0.44, -h * 0.52, w * 0.17, time, phase + 2);
}

export function drawBoat(ctx, w, flip, time, phase) {
  ctx.save();
  if (flip) ctx.scale(-1, 1);
  const bob = Math.sin(time * 1.3 + phase) * w * 0.03;
  ctx.translate(0, bob);
  ctx.fillStyle = '#2743a6';
  ctx.beginPath();
  ctx.moveTo(-w * 0.62, -w * 0.34);
  ctx.lineTo(w * 0.62, -w * 0.34);
  ctx.lineTo(w * 0.42, 0);
  ctx.lineTo(-w * 0.42, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4ead8';
  ctx.fillRect(-w * 0.62, -w * 0.42, w * 1.24, w * 0.09);
  ctx.strokeStyle = '#5d4630';
  ctx.lineWidth = w * 0.045;
  ctx.beginPath(); ctx.moveTo(0, -w * 0.4); ctx.lineTo(0, -w * 1.55); ctx.stroke();
  ctx.fillStyle = '#fff6e3';
  ctx.beginPath();
  ctx.moveTo(w * 0.04, -w * 1.5);
  ctx.lineTo(w * 0.04, -w * 0.5);
  ctx.lineTo(w * 0.52, -w * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8433f';
  ctx.beginPath();
  ctx.moveTo(-w * 0.04, -w * 1.42);
  ctx.lineTo(-w * 0.04, -w * 0.55);
  ctx.lineTo(-w * 0.4, -w * 0.55);
  ctx.closePath();
  ctx.fill();
  drawPaperLantern(ctx, 0, -w * 1.62, w * 0.16, time, phase);
  ctx.restore();
}

export function drawRock(ctx, w) {
  ctx.fillStyle = '#4a4e69';
  ctx.beginPath();
  ctx.moveTo(-w * 0.55, 0);
  ctx.lineTo(-w * 0.3, -w * 0.55);
  ctx.lineTo(w * 0.05, -w * 0.8);
  ctx.lineTo(w * 0.45, -w * 0.4);
  ctx.lineTo(w * 0.58, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b7194';
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, -w * 0.55);
  ctx.lineTo(w * 0.05, -w * 0.8);
  ctx.lineTo(w * 0.2, -w * 0.3);
  ctx.lineTo(-w * 0.08, -w * 0.22);
  ctx.closePath();
  ctx.fill();
}

export function drawBarrel(ctx, w) {
  ctx.fillStyle = '#7c4f33';
  roundRect(ctx, -w * 0.3, -w * 0.78, w * 0.6, w * 0.78, w * 0.12);
  ctx.fill();
  ctx.fillStyle = '#3a3f5c';
  ctx.fillRect(-w * 0.31, -w * 0.66, w * 0.62, w * 0.08);
  ctx.fillRect(-w * 0.31, -w * 0.24, w * 0.62, w * 0.08);
  ctx.fillStyle = '#a47148';
  ctx.beginPath();
  ctx.ellipse(0, -w * 0.78, w * 0.3, w * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawLighthouse(ctx, w, time) {
  const h = w * 3.4;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#e8433f' : '#f4ead8';
    const y0 = -h + (h * i) / 5;
    const widen = 0.3 + (i / 5) * 0.16;
    ctx.beginPath();
    ctx.moveTo(-w * (widen - 0.03), y0);
    ctx.lineTo(w * (widen - 0.03), y0);
    ctx.lineTo(w * widen, y0 + h / 5);
    ctx.lineTo(-w * widen, y0 + h / 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#23263d';
  ctx.fillRect(-w * 0.34, -h - w * 0.34, w * 0.68, w * 0.34);
  const beam = 0.5 + 0.5 * Math.sin(time * 0.9);
  const grad = ctx.createRadialGradient(0, -h - w * 0.17, 2, 0, -h - w * 0.17, w * 1.6);
  grad.addColorStop(0, `rgba(255,240,180,${0.75 * beam + 0.2})`);
  grad.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -h - w * 0.17, w * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(0, -h - w * 0.17, w * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8433f';
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h - w * 0.34);
  ctx.lineTo(0, -h - w * 0.78);
  ctx.lineTo(w * 0.42, -h - w * 0.34);
  ctx.closePath();
  ctx.fill();
}

export function drawFerris(ctx, w, time) {
  const r = w * 1.5;
  const cy = -r - w * 0.4;
  ctx.strokeStyle = '#2b2f4a';
  ctx.lineWidth = w * 0.07;
  ctx.beginPath();
  ctx.moveTo(-w * 0.8, 0); ctx.lineTo(0, cy);
  ctx.moveTo(w * 0.8, 0); ctx.lineTo(0, cy);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,150,0.9)';
  ctx.lineWidth = w * 0.035;
  ctx.beginPath();
  ctx.arc(0, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  const cabins = ['#e8433f', '#ffd23f', '#2ec4b6', '#ff8fab', '#7fd8f7', '#f28c28'];
  for (let i = 0; i < 12; i++) {
    const ang = time * 0.12 + (i * Math.PI) / 6;
    const x = Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    ctx.strokeStyle = 'rgba(255,214,150,0.55)';
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = cabins[i % cabins.length];
    roundRect(ctx, x - w * 0.17, y - w * 0.05, w * 0.34, w * 0.3, w * 0.08);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.95)';
    ctx.fillRect(x - w * 0.11, y, w * 0.22, w * 0.12);
  }
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(0, cy, w * 0.14, 0, Math.PI * 2); ctx.fill();
}

export function drawItemCrate(ctx, w, time, phase) {
  const bob = Math.sin(time * 3 + phase) * w * 0.08;
  ctx.save();
  ctx.translate(0, -w * 0.75 + bob);
  const glow = ctx.createRadialGradient(0, 0, w * 0.1, 0, 0, w * 1.15);
  glow.addColorStop(0, 'rgba(127,216,247,0.55)');
  glow.addColorStop(1, 'rgba(127,216,247,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, w * 1.15, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(Math.sin(time * 2 + phase) * 0.12);
  const grad = ctx.createLinearGradient(-w / 2, -w / 2, w / 2, w / 2);
  grad.addColorStop(0, '#b8f1ff');
  grad.addColorStop(0.5, '#4fb8d9');
  grad.addColorStop(1, '#1d7fa8');
  ctx.fillStyle = grad;
  roundRect(ctx, -w / 2, -w / 2, w, w, w * 0.18);
  ctx.fill();
  ctx.strokeStyle = '#e8fbff';
  ctx.lineWidth = w * 0.06;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${w * 0.72}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('?', 0, w * 0.27);
  ctx.restore();
}

export function drawCoin(ctx, w, time, phase) {
  const spin = Math.abs(Math.cos(time * 4 + phase));
  ctx.save();
  ctx.translate(0, -w * 0.55);
  ctx.scale(0.25 + spin * 0.75, 1);
  const grad = ctx.createRadialGradient(-w * 0.15, -w * 0.15, 2, 0, 0, w * 0.5);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(0.6, '#ffc94d');
  grad.addColorStop(1, '#e08a1e');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, 0, w * 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b96a12';
  ctx.lineWidth = w * 0.07;
  ctx.stroke();
  ctx.fillStyle = '#b96a12';
  ctx.font = `bold ${w * 0.55}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('★', 0, w * 0.2);
  ctx.restore();
}

export const SCENERY_DRAW = {
  lanternPole: (ctx, w, t, s) => drawLanternPole(ctx, w, t, s.phase),
  palm: (ctx, w, t, s) => drawPalm(ctx, w, s.flip),
  stall: (ctx, w, t, s) => drawStall(ctx, w, t, s.phase),
  boat: (ctx, w, t, s) => drawBoat(ctx, w, s.flip, t, s.phase),
  rock: (ctx, w) => drawRock(ctx, w),
  barrel: (ctx, w) => drawBarrel(ctx, w),
  lighthouse: (ctx, w, t) => drawLighthouse(ctx, w, t),
  ferris: (ctx, w, t) => drawFerris(ctx, w, t),
};
