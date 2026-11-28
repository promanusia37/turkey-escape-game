// Gobble or Gone — hazards.js
// Everything Pip must dodge or grab: hay bales, fences, mud puddles, ovens,
// falling carving knives, plus corn and golden feathers. Spawning follows the
// zone (farmyard -> barn -> kitchen) and the run's difficulty ramp.

export const ZONES = [
  { name: 'FARMYARD', from: 0,    to: 600,  sky: ['#f7c873', '#f2a65a'] },
  { name: 'THE BARN', from: 600,  to: 1200, sky: ['#e8915a', '#d96a3f'] },
  { name: 'THE KITCHEN', from: 1200, to: 1800, sky: ['#c96a4a', '#8f3d2e'] },
];
export const ESCAPE_DISTANCE_M = 1800;

export function zoneFor(distanceM) {
  for (const z of ZONES) if (distanceM < z.to) return z;
  return ZONES[ZONES.length - 1];
}

// kind: 'hay' | 'fence' | 'mud' | 'oven' | 'knife' | 'corn' | 'feather'
// x: world x in px. y is derived per kind at draw/collision time.
export function makeHazard(kind, x) {
  return { kind, x, passed: false, wobble: Math.random() * Math.PI * 2, vy: 0, y: null };
}

function pickWeighted(rng, entries) {
  let total = 0;
  for (const [, w] of entries) total += w;
  let r = rng() * total;
  for (const [kind, w] of entries) {
    r -= w;
    if (r <= 0) return kind;
  }
  return entries[entries.length - 1][0];
}

// Choose the next spawn for a zone index (0 farmyard, 1 barn, 2 kitchen)
// and a difficulty 0..1 that grows with distance.
export function nextSpawnKind(zoneIndex, difficulty, rng) {
  if (zoneIndex === 0) {
    return pickWeighted(rng, [['hay', 3], ['fence', 3], ['mud', 2], ['corn', 2.4], ['feather', 0.5]]);
  }
  if (zoneIndex === 1) {
    return pickWeighted(rng, [['hay', 2.5], ['fence', 2.5], ['mud', 2], ['corn', 2.2], ['feather', 0.6]]);
  }
  // Kitchen: ovens to jump, knives that drop from above, gravy spills.
  return pickWeighted(rng, [
    ['oven', 3], ['knife', 2.5 + difficulty * 1.5], ['mud', 1.5],
    ['fence', 1.5], ['corn', 2], ['feather', 0.6],
  ]);
}

// A falling knife starts above the screen and drops when Pip nears it.
export function initKnife(h, groundY) {
  h.y = -90;
  h.vy = 0;
  h.groundY = groundY;
}

export function hazardHitbox(h, groundY) {
  switch (h.kind) {
    case 'hay':    return { x: h.x - 34, y: groundY - 62, w: 68, h: 62 };
    case 'fence':  return { x: h.x - 30, y: groundY - 58, w: 60, h: 58 };
    case 'mud':    return { x: h.x - 46, y: groundY - 12, w: 92, h: 12 };
    case 'oven':   return { x: h.x - 44, y: groundY - 96, w: 88, h: 96 };
    case 'knife':  return { x: h.x - 10, y: (h.y ?? -90) - 10, w: 20, h: 92 };
    case 'corn':   return { x: h.x - 20, y: groundY - 96, w: 40, h: 44 };
    case 'feather':return { x: h.x - 18, y: groundY - 116, w: 36, h: 40 };
    default:       return { x: h.x, y: groundY, w: 10, h: 10 };
  }
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawHazard(ctx, h, groundY, time) {
  const wob = Math.sin(time * 3 + h.wobble);
  switch (h.kind) {
    case 'hay': {
      ctx.save();
      ctx.translate(h.x, groundY);
      ctx.fillStyle = '#d9a441';
      ctx.beginPath(); ctx.ellipse(0, -30, 36, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a87c22';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.ellipse(0, -30, 30 - Math.abs(i) * 4, 24 - Math.abs(i) * 3, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#c98f2e';
      ctx.beginPath(); ctx.ellipse(0, -30, 12, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      break;
    }
    case 'fence': {
      ctx.save();
      ctx.translate(h.x, groundY);
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(-34, -56, 68, 8);
      ctx.fillRect(-34, -34, 68, 8);
      ctx.fillStyle = '#6e4520';
      ctx.fillRect(-30, -62, 8, 62);
      ctx.fillRect(22, -62, 8, 62);
      ctx.fillStyle = '#a5692f';
      ctx.beginPath(); ctx.moveTo(-30, -62); ctx.lineTo(-26, -70); ctx.lineTo(-22, -62); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(22, -62); ctx.lineTo(26, -70); ctx.lineTo(30, -62); ctx.closePath(); ctx.fill();
      ctx.restore();
      break;
    }
    case 'mud': {
      ctx.save();
      ctx.translate(h.x, groundY);
      ellipse(ctx, 0, -5, 50, 10, '#5d3a1a');
      ellipse(ctx, -18, -6, 18, 5, '#6e4520');
      ellipse(ctx, 16, -4, 14, 4, '#4a2d12');
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.ellipse(-8, -8, 12, 2.5, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      break;
    }
    case 'oven': {
      ctx.save();
      ctx.translate(h.x, groundY);
      // Body with a glowing door and heat shimmer.
      ctx.fillStyle = '#3d3d46';
      ctx.fillRect(-46, -98, 92, 98);
      ctx.fillStyle = '#565660';
      ctx.fillRect(-46, -98, 92, 12);
      const glow = 0.55 + 0.35 * Math.sin(time * 6 + h.wobble);
      ctx.fillStyle = `rgba(255,${Math.floor(120 + 60 * glow)},30,${0.85})`;
      ctx.fillRect(-32, -78, 64, 52);
      ctx.strokeStyle = '#1c1c22';
      ctx.lineWidth = 4;
      ctx.strokeRect(-32, -78, 64, 52);
      // Flames licking out of the door.
      ctx.fillStyle = '#ffcf3f';
      for (let i = 0; i < 3; i++) {
        const fx = -20 + i * 20;
        const fh = 14 + 8 * Math.sin(time * 9 + i * 2 + h.wobble);
        ctx.beginPath();
        ctx.moveTo(fx - 7, -26);
        ctx.quadraticCurveTo(fx, -26 - fh, fx + 7, -26);
        ctx.closePath(); ctx.fill();
      }
      // Danger sign.
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.moveTo(0, -94); ctx.lineTo(12, -74); ctx.lineTo(-12, -74); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3d3d46';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -77);
      // Knobs.
      ctx.fillStyle = '#c9c9c9';
      ellipse(ctx, -28, -92, 5, 5, '#c9c9c9');
      ellipse(ctx, 28, -92, 5, 5, '#c9c9c9');
      ctx.restore();
      break;
    }
    case 'knife': {
      const y = h.y ?? -90;
      ctx.save();
      ctx.translate(h.x, y);
      ctx.rotate(0.12 * wob);
      // Blade.
      ctx.fillStyle = '#dfe3e8';
      ctx.beginPath();
      ctx.moveTo(-8, -46); ctx.lineTo(8, -46); ctx.lineTo(4, 22); ctx.quadraticCurveTo(0, 34, -8, 22);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#9aa0a8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(0, 18); ctx.stroke();
      // Handle.
      ctx.fillStyle = '#5d3717';
      ctx.fillRect(-7, -62, 14, 18);
      ctx.fillStyle = '#c9c9c9';
      ctx.fillRect(-8, -46, 16, 3);
      ctx.restore();
      break;
    }
    case 'corn': {
      const bob = Math.sin(time * 4 + h.wobble) * 4;
      ctx.save();
      ctx.translate(h.x, groundY - 78 + bob);
      ctx.rotate(wob * 0.1);
      // Husk leaves.
      ctx.fillStyle = '#4e9b3a';
      ctx.beginPath(); ctx.moveTo(-14, 18); ctx.quadraticCurveTo(-26, 0, -12, -14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(14, 18); ctx.quadraticCurveTo(26, 0, 12, -14); ctx.closePath(); ctx.fill();
      // Cob.
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.ellipse(0, 0, 13, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(-8, i * 9); ctx.lineTo(8, i * 9); ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'feather': {
      const bob = Math.sin(time * 5 + h.wobble) * 5;
      ctx.save();
      ctx.translate(h.x, groundY - 100 + bob);
      ctx.rotate(wob * 0.15);
      const glow = 0.5 + 0.4 * Math.sin(time * 6);
      ctx.shadowColor = '#ffd23f';
      ctx.shadowBlur = 18 * glow;
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.ellipse(0, 0, 10, 20, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(4, -18); ctx.stroke();
      ctx.restore();
      break;
    }
    default:
      break;
  }
}
