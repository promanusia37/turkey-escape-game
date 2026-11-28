// Gobble or Gone — world.js
// The scrolling Thanksgiving countryside: sky, sun, clouds, distant hills,
// barns and kitchen rooftops, fences and the ground Pip runs on. The palette
// shifts as Pip crosses from farmyard to barn to kitchen.

import { ZONES } from './hazards.js';

const W = 1280;
const H = 720;
const GROUND_Y = 612;

// Deterministic pseudo-random from an index (stable scenery, no Math.random
// in the draw path so screenshots are reproducible).
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const out = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${out[0]},${out[1]},${out[2]})`;
}

export function skyColors(zoneIndex, blend) {
  const a = ZONES[zoneIndex].sky;
  const b = ZONES[Math.min(zoneIndex + 1, ZONES.length - 1)].sky;
  return [lerpColor(a[0], b[0], blend), lerpColor(a[1], b[1], blend)];
}

function drawCloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 42 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 28 * s, y + 6 * s, 28 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 30 * s, y + 6 * s, 30 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTree(ctx, x, y, s, trunk, leaf) {
  ctx.fillStyle = trunk;
  ctx.fillRect(x - 5 * s, y - 46 * s, 10 * s, 46 * s);
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.ellipse(x, y - 62 * s, 26 * s, 30 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 18 * s, y - 44 * s, 16 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 18 * s, y - 44 * s, 16 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBarn(ctx, x, y, s) {
  ctx.fillStyle = '#a83226';
  ctx.fillRect(x - 60 * s, y - 110 * s, 120 * s, 110 * s);
  ctx.fillStyle = '#7e241b';
  ctx.beginPath();
  ctx.moveTo(x - 68 * s, y - 108 * s);
  ctx.lineTo(x, y - 158 * s);
  ctx.lineTo(x + 68 * s, y - 108 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x - 60 * s, y - 110 * s); ctx.lineTo(x + 60 * s, y - 110 * s);
  ctx.moveTo(x - 60 * s, y - 70 * s); ctx.lineTo(x + 60 * s, y - 70 * s);
  ctx.stroke();
  ctx.fillStyle = '#5d3717';
  ctx.fillRect(x - 20 * s, y - 62 * s, 40 * s, 62 * s);
  ctx.strokeStyle = '#e8d9a8';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(x - 20 * s, y - 62 * s); ctx.lineTo(x + 20 * s, y); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 20 * s, y - 62 * s); ctx.lineTo(x - 20 * s, y); ctx.stroke();
}

function drawHouse(ctx, x, y, s) {
  // Farmhouse with a smoking chimney: the kitchen is in there.
  ctx.fillStyle = '#e8d9a8';
  ctx.fillRect(x - 70 * s, y - 96 * s, 140 * s, 96 * s);
  ctx.fillStyle = '#8f3d2e';
  ctx.beginPath();
  ctx.moveTo(x - 80 * s, y - 94 * s);
  ctx.lineTo(x, y - 140 * s);
  ctx.lineTo(x + 80 * s, y - 94 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a83226';
  ctx.fillRect(x + 40 * s, y - 150 * s, 16 * s, 40 * s);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(x - 52 * s, y - 76 * s, 22 * s, 26 * s);
  ctx.fillRect(x + 30 * s, y - 76 * s, 22 * s, 26 * s);
  ctx.fillStyle = '#5d3717';
  ctx.fillRect(x - 14 * s, y - 62 * s, 28 * s, 62 * s);
}

// `scroll` is the world x in px; `zoneIndex`/`blend` drive the palette.
// `time` animates smoke and clouds.
export function drawWorld(ctx, scroll, zoneIndex, blend, time) {
  const [skyTop, skyBottom] = skyColors(zoneIndex, blend);
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(1, skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, GROUND_Y + 2);

  // Sun with a warm halo.
  const sunX = 1060 - (scroll * 0.02) % 1400;
  const sunY = 96;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 110);
  halo.addColorStop(0, 'rgba(255,236,170,0.95)');
  halo.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 110, sunY - 110, 220, 220);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(sunX, sunY, 42, 0, Math.PI * 2); ctx.fill();

  // Clouds drift slowly (parallax 0.15).
  for (let i = 0; i < 6; i++) {
    const cx = ((hash(i) * 1600 - scroll * 0.15 - time * 8) % 1600 + 1600) % 1600 - 160;
    const cy = 60 + hash(i + 20) * 150;
    drawCloud(ctx, cx, cy, 0.8 + hash(i + 40) * 0.7, 'rgba(255,250,235,0.85)');
  }

  // Distant hills (parallax 0.3).
  ctx.fillStyle = zoneIndex === 2 ? '#7e4a2e' : '#9c7a3f';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 40) {
    const wx = x + scroll * 0.3;
    const y = GROUND_Y - 46 - Math.sin(wx * 0.004) * 34 - Math.sin(wx * 0.011) * 14;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Mid-ground scenery (parallax 0.6): trees, barns, houses per zone.
  const spacing = 260;
  const start = Math.floor((scroll * 0.6) / spacing) - 1;
  for (let i = start; i < start + 8; i++) {
    const sx = i * spacing - scroll * 0.6;
    const r = hash(i);
    if (zoneIndex === 2) {
      if (r < 0.45) drawHouse(ctx, sx, GROUND_Y, 0.9 + r * 0.4);
      else drawTree(ctx, sx, GROUND_Y, 0.9, '#5d3a1a', '#c96a2e');
    } else if (zoneIndex === 1) {
      if (r < 0.4) drawBarn(ctx, sx, GROUND_Y, 0.9 + r * 0.3);
      else if (r < 0.75) drawTree(ctx, sx, GROUND_Y, 1.0, '#5d3a1a', '#b4552d');
      else drawTree(ctx, sx, GROUND_Y, 0.8, '#5d3a1a', '#d97b2f');
    } else {
      if (r < 0.55) drawTree(ctx, sx, GROUND_Y, 1.0 + r * 0.5, '#6e4520', r < 0.3 ? '#c96a2e' : '#a34d24');
      else if (r < 0.8) drawBarn(ctx, sx, GROUND_Y, 0.8);
      else drawTree(ctx, sx, GROUND_Y, 0.9, '#6e4520', '#d97b2f');
    }
  }

  // Chimney smoke puffs over the kitchen houses.
  if (zoneIndex === 2) {
    for (let i = 0; i < 4; i++) {
      const px = 300 + i * 320 - ((scroll * 0.6) % 320);
      const py = 430 - ((time * 22 + i * 40) % 130);
      const pr = 8 + ((time * 22 + i * 40) % 130) * 0.12;
      ctx.fillStyle = 'rgba(230,225,215,0.5)';
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Ground: dirt with a grass strip and scrolling tufts / stones.
  ctx.fillStyle = zoneIndex === 2 ? '#6e3b22' : '#8a5a2b';
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = zoneIndex === 2 ? '#8a4a2e' : '#a5692f';
  ctx.fillRect(0, GROUND_Y, W, 10);
  ctx.fillStyle = zoneIndex === 2 ? '#5d3a1a' : '#7fae4e';
  ctx.fillRect(0, GROUND_Y, W, 6);
  const gSpacing = 90;
  const gStart = Math.floor(scroll / gSpacing) - 1;
  for (let i = gStart; i < gStart + 17; i++) {
    const gx = i * gSpacing - scroll;
    const r = hash(i + 100);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, GROUND_Y + 26 + r * 60);
    ctx.lineTo(gx + 6, GROUND_Y + 14 + r * 60);
    ctx.moveTo(gx + 8, GROUND_Y + 26 + r * 60);
    ctx.lineTo(gx + 12, GROUND_Y + 16 + r * 60);
    ctx.stroke();
    if (r > 0.6) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(gx + 30, GROUND_Y + 60 + r * 30, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Speed lines when running fast.
  if (blend > 0.02) {
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const ly = 120 + hash(i + 7) * 420;
      const lx = ((hash(i + 50) * 1400 - scroll * 2.2) % 1500 + 1500) % 1500 - 120;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 70, ly); ctx.stroke();
    }
  }
}
