// Gobble or Gone — main.js
// Game entry: the loop, state machine (title / play / paused / caught /
// escaped), input, spawning, collisions, the HUD and the demo scenes the
// screenshots use (?shot=title|play|kitchen|caught|escaped).

import { drawWorld } from './world.js';
import {
  makeTurkey, updateTurkey, drawTurkey, turkeyJump, turkeySlide,
  turkeyHitbox, TURKEY_X, GROUND_Y,
} from './turkey.js';
import {
  makeFarmer, updateFarmer, drawFarmer, pushFarmerBack, farmerClosesIn, farmerX,
} from './farmer.js';
import {
  ZONES, zoneFor, ESCAPE_DISTANCE_M, makeHazard, nextSpawnKind, initKnife,
  hazardHitbox, boxesOverlap, drawHazard,
} from './hazards.js';
import { ensureAudio, sfx, toggleMute, isMuted } from './audio.js';
import { drawTitle, drawEnd, drawPaused } from './screens.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const W = 1280;
const H = 720;
const PX_PER_M = 40;               // world px per metre of distance
const BASE_SPEED = 380;            // px/s at the start
const MAX_SPEED = 580;

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');   // demo scene for screenshots, null in normal play

// ---------- state ----------
let state = 'title';               // title | play | paused | caught | escaped
let turkey = makeTurkey();
let farmer = makeFarmer();
let hazards = [];                  // active hazards & pickups (world coords)
let popups = [];                   // floating score texts {x,y,text,life,color}
let scroll = 0;                    // world x in px
let distanceM = 0;
let score = 0;
let lives = 3;
let speed = BASE_SPEED;
let speedBurst = 0;                // seconds of feather boost left
let slowTimer = 0;                 // seconds of mud slowdown left
let invuln = 0;                    // seconds of post-hit invulnerability
let nextSpawnAt = 900;             // world x of the next spawn
let time = 0;
let zoneIndex = 0;
let zoneBlend = 0;                 // 0..1 blend into the next zone's palette
let zoneBanner = 0;                // seconds the zone name stays on screen
let lastFrame = performance.now();
let best = 0;
let buttons = [];                  // clickable buttons of the current screen
let mouse = { x: -1, y: -1 };
let endStats = null;               // {score, distanceM, best} shown on end screens
let announced = '';

try { best = Number(localStorage.getItem('gobble-or-gone-best') || 0) || 0; } catch (e) { best = 0; }

function saveBest() {
  if (score > best) {
    best = score;
    try { localStorage.setItem('gobble-or-gone-best', String(best)); } catch (e) { /* private mode */ }
  }
}

function announce(text) {
  if (text !== announced) {
    announced = text;
    statusEl.textContent = text;
  }
}

// ---------- run setup ----------
function resetRun() {
  turkey = makeTurkey();
  farmer = makeFarmer();
  hazards = [];
  popups = [];
  scroll = 0;
  distanceM = 0;
  score = 0;
  lives = 3;
  speed = BASE_SPEED;
  speedBurst = 0;
  slowTimer = 0;
  invuln = 0;
  nextSpawnAt = 900;
  zoneIndex = 0;
  zoneBlend = 0;
  zoneBanner = 0;
  endStats = null;
}

function startRun() {
  ensureAudio();
  resetRun();
  state = 'play';
  sfx.gobble();
  announce('The run begins. Jump the hay bales, dodge the knives, outrun the farmer.');
}

function endRun(result) {
  saveBest();
  endStats = { score, distanceM, best };
  state = result;
  if (result === 'escaped') {
    sfx.escaped();
    announce(`Escaped! Pip reached the woods. Score ${score}.`);
  } else {
    sfx.caught();
    announce(`Caught by Farmer Jed at ${Math.floor(distanceM)} metres. Score ${score}.`);
  }
}

// ---------- spawning ----------
function difficulty() {
  return Math.min(1, distanceM / ESCAPE_DISTANCE_M);
}

function spawnAhead() {
  while (nextSpawnAt < scroll + W + 400) {
    const kind = nextSpawnKind(zoneIndex, difficulty(), Math.random);
    const h = makeHazard(kind, nextSpawnAt);
    if (kind === 'knife') initKnife(h, GROUND_Y);
    // Knives and ovens never share a spawn slot with a pickup right behind.
    hazards.push(h);
    const gapPx = 340 + Math.random() * 260 - difficulty() * 90;
    nextSpawnAt += Math.max(260, gapPx);
  }
}

// ---------- collisions & pickups ----------
function addPopup(x, y, text, color) {
  popups.push({ x, y, text, life: 1.1, color });
}

function hitObstacle(h) {
  lives -= 1;
  farmerClosesIn(farmer, 25);
  invuln = 1.3;
  sfx.hit();
  addPopup(TURKEY_X, turkey.y - 110, 'OUCH!', '#ff6b4a');
  if (lives <= 0 || farmer.gap <= 0) endRun('caught');
}

function collectPickup(h) {
  const sx = h.x - scroll;
  if (h.kind === 'corn') {
    score += 100;
    pushFarmerBack(farmer, 8);
    sfx.pickup();
    addPopup(sx, GROUND_Y - 130, '+100', '#ffd23f');
  } else if (h.kind === 'feather') {
    score += 250;
    pushFarmerBack(farmer, 15);
    speedBurst = 2.2;
    sfx.feather();
    addPopup(sx, GROUND_Y - 150, '+250  WINGS!', '#fff3d6');
  }
}

function updateHazards(dt) {
  const tb = turkeyHitbox(turkey);
  for (const h of hazards) {
    const sx = h.x - scroll; // screen x of this hazard
    // Falling knives drop once Pip gets close.
    if (h.kind === 'knife' && sx - TURKEY_X < 520 && sx > TURKEY_X - 40) {
      h.vy = Math.min(1500, (h.vy || 0) + 5200 * dt);
      h.y = (h.y ?? -90) + h.vy * dt;
      if (h.y > GROUND_Y - 92) h.y = GROUND_Y - 92;
    }
    if (h.passed) continue;
    // Passed Pip?
    if (sx + 60 < TURKEY_X - 40) {
      h.passed = true;
      if (h.kind === 'hay' || h.kind === 'fence' || h.kind === 'oven' || h.kind === 'knife') {
        // Near miss: cleared it with less than a body's width to spare.
        const hb = hazardHitbox({ ...h, x: sx }, GROUND_Y);
        const clearedBy = Math.abs(tb.y + tb.h - hb.y) < 46 || turkey.jumping;
        if (clearedBy && invuln <= 0) {
          score += 25;
          sfx.nearMiss();
          addPopup(TURKEY_X + 30, turkey.y - 120, 'CLOSE! +25', '#9be15d');
        }
      }
      continue;
    }
    const hb = hazardHitbox({ ...h, x: sx }, GROUND_Y);
    if (!boxesOverlap(tb, hb)) continue;
    if (h.kind === 'mud') {
      slowTimer = 0.5;
      continue;
    }
    if (h.kind === 'corn' || h.kind === 'feather') {
      collectPickup(h);
      h.passed = true;
      continue;
    }
    if (invuln > 0) continue;
    hitObstacle(h);
    h.passed = true;
    if (state !== 'play') return;
  }
  // Drop hazards far behind.
  hazards = hazards.filter((h) => h.x > scroll - 260);
}

// ---------- update ----------
function update(dt) {
  time += dt;
  if (state === 'play') {
    const target = BASE_SPEED + difficulty() * (MAX_SPEED - BASE_SPEED);
    speed += (target - speed) * Math.min(1, dt * 0.8);
    let v = speed;
    if (speedBurst > 0) { v *= 1.35; speedBurst -= dt; }
    if (slowTimer > 0) { v *= 0.55; slowTimer -= dt; }
    if (invuln > 0) invuln -= dt;

    scroll += v * dt;
    distanceM = scroll / PX_PER_M;
    score += v * dt * 0.25;

    // Zone changes: banner + sound + palette blend.
    const zi = ZONES.findIndex((z) => distanceM < z.to);
    const newZone = zi === -1 ? ZONES.length - 1 : zi;
    if (newZone !== zoneIndex) {
      zoneIndex = newZone;
      zoneBanner = 2.4;
      sfx.zoneChange();
      announce(`Now entering ${ZONES[zoneIndex].name}.`);
    }
    zoneBlend = Math.min(1, Math.max(0, (distanceM - (ZONES[zoneIndex].from + 120)) / 180));
    if (zoneBanner > 0) zoneBanner -= dt;

    const landed = updateTurkey(turkey, dt, v);
    if (landed === 'landed') sfx.land();
    const warn = updateFarmer(farmer, dt, v);
    if (warn === 'warn') {
      sfx.farmerClose();
      addPopup(farmerX(farmer) + 60, GROUND_Y - 170, 'HE\u2019S CLOSE!', '#ff6b4a');
    }

    spawnAhead();
    updateHazards(dt);
    if (state !== 'play') return;

    for (const p of popups) { p.y -= 42 * dt; p.life -= dt; }
    popups = popups.filter((p) => p.life > 0);

    if (distanceM >= ESCAPE_DISTANCE_M) endRun('escaped');
  } else if (state === 'title' || state === 'caught' || state === 'escaped' || state === 'paused') {
    // Gentle idle motion behind the overlays.
    if (state === 'title') scroll += 26 * dt;
    updateTurkey(turkey, dt, 0);
  }
}

// ---------- HUD ----------
function drawHeart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-11, -4, -7, -13, 0, -6);
  ctx.bezierCurveTo(7, -13, 11, -4, 0, 6);
  ctx.closePath();
  ctx.fillStyle = filled ? '#e83232' : 'rgba(255,255,255,0.28)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawHUD() {
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(43,26,14,0.78)';
  ctx.beginPath(); ctx.roundRect(14, 12, 1252, 64, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(232,161,60,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('SCORE', 34, 30);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(Math.floor(score).toLocaleString('en-US'), 34, 56);

  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('DISTANCE', 268, 30);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${Math.floor(distanceM)} m / ${ESCAPE_DISTANCE_M} m`, 268, 56);

  // Progress bar to freedom.
  const barX = 560; const barW = 300;
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.roundRect(barX, 30, barW, 16, 8); ctx.fill();
  ctx.fillStyle = '#9be15d';
  ctx.beginPath(); ctx.roundRect(barX, 30, barW * Math.min(1, distanceM / ESCAPE_DISTANCE_M), 16, 8); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(ZONES[zoneIndex].name, barX, 62);

  // Lives.
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('LIVES', 900, 30);
  for (let i = 0; i < 3; i++) drawHeart(ctx, 928 + i * 30, 52, 1.5, i < lives);

  // Farmer gap meter.
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('FARMER', 1036, 30);
  const gapW = 150;
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.roundRect(1036, 42, gapW, 16, 8); ctx.fill();
  const gapFrac = farmer.gap / 100;
  ctx.fillStyle = gapFrac > 0.5 ? '#9be15d' : gapFrac > 0.25 ? '#ffb13d' : '#ff5a3c';
  ctx.beginPath(); ctx.roundRect(1036, 42, gapW * gapFrac, 16, 8); ctx.fill();
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(gapFrac > 0.5 ? 'far behind' : gapFrac > 0.25 ? 'gaining!' : 'ON YOUR TAIL!', 1036, 68);

  // Mute + pause hints, bottom-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,248,230,0.85)';
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(isMuted() ? 'M — sound off' : 'M — mute   •   P — pause', 1266, 700);

  // Zone banner.
  if (zoneBanner > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, zoneBanner);
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#fff3d6';
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 12;
    ctx.fillText(ZONES[zoneIndex].name, W / 2, 170);
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(zoneIndex === 0 ? 'The farmyard — mind the hay!' : zoneIndex === 1 ? 'Through the barn — faster now!' : 'The kitchen! Ovens hot, knives falling!', W / 2, 212);
    ctx.restore();
  }
  ctx.restore();
}

// ---------- render ----------
function render() {
  drawWorld(ctx, scroll, zoneIndex, zoneBlend, time);

  // Hazards & pickups behind the turkey are drawn in world order.
  const sorted = [...hazards].sort((a, b) => a.x - b.x);
  for (const h of sorted) {
    const sx = h.x - scroll;
    if (sx < -120 || sx > W + 120) continue;
    drawHazard(ctx, { ...h, x: sx }, GROUND_Y, time);
  }

  drawFarmer(ctx, farmer);
  drawTurkey(ctx, turkey, invuln > 0 && state === 'play');

  // Panic sweat drop when the farmer is right behind Pip.
  if (state === 'play' && farmer.gap <= 25) {
    const sx = TURKEY_X + 52;
    const sy = turkey.y - 118 + Math.sin(time * 8) * 3;
    ctx.fillStyle = '#7ec8ff';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 6, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Popups.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  for (const p of popups) {
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();

  if (state === 'play' || state === 'paused') drawHUD();

  if (state === 'title') {
    buttons = drawTitle(ctx, best, time, hovering(buttons, 'START THE RUN'));
  } else if (state === 'caught' || state === 'escaped') {
    const s = endStats || { score, distanceM, best };
    buttons = drawEnd(ctx, state, Math.floor(s.score), s.distanceM, s.best, time, hovering(buttons, 'RUN AGAIN'));
  } else if (state === 'paused') {
    buttons = drawPaused(ctx, hovering(buttons, 'RESUME'));
  } else {
    buttons = [];
  }
}

function hovering(btns, label) {
  const b = btns.find((x) => x.label === label);
  return !!b && mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
}

function pointInButton(b) {
  return mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
}

// ---------- input ----------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (W / r.width),
    y: (e.clientY - r.top) * (H / r.height),
  };
}

function pressJump() {
  if (state === 'play') {
    ensureAudio();
    if (turkeyJump(turkey)) sfx.jump();
  } else if (state === 'title') {
    startRun();
  }
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const code = e.code;
  if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
    e.preventDefault();
    if (state === 'paused') { state = 'play'; sfx.click(); return; }
    pressJump();
  } else if (code === 'ArrowDown' || code === 'KeyS') {
    e.preventDefault();
    if (state === 'play' && turkeySlide(turkey)) sfx.slide();
  } else if (code === 'KeyR') {
    if (state === 'caught' || state === 'escaped') startRun();
  } else if (code === 'KeyP' || code === 'Escape') {
    if (state === 'play') { state = 'paused'; announce('Paused.'); }
    else if (state === 'paused') { state = 'play'; sfx.click(); }
  } else if (code === 'KeyM') {
    toggleMute();
  } else if (code === 'Enter') {
    if (state === 'title' || state === 'caught' || state === 'escaped') startRun();
  }
});

canvas.addEventListener('pointermove', (e) => { mouse = canvasPos(e); });
canvas.addEventListener('pointerdown', (e) => {
  mouse = canvasPos(e);
  ensureAudio();
  for (const b of buttons) {
    if (pointInButton(b)) {
      sfx.click();
      if (b.label === 'START THE RUN' || b.label === 'RUN AGAIN') startRun();
      else if (b.label === 'RESUME') state = 'play';
      return;
    }
  }
  pressJump();
});

// ---------- demo scenes for screenshots ----------
function setupDemo() {
  if (!SHOT) return;
  if (SHOT === 'title') {
    state = 'title';
    scroll = 120;
    return;
  }
  if (SHOT === 'play' || SHOT === 'kitchen') {
    resetRun();
    state = 'play';
    if (SHOT === 'play') {
      distanceM = 320;
      scroll = distanceM * PX_PER_M;
      score = 2450;
      farmer.gap = 55;
      hazards = [
        makeHazard('hay', scroll + 560),
        makeHazard('corn', scroll + 760),
        makeHazard('fence', scroll + 980),
        makeHazard('mud', scroll + 1180),
      ];
    } else {
      distanceM = 1350;
      scroll = distanceM * PX_PER_M;
      zoneIndex = 2;
      zoneBlend = 0.7;
      score = 12480;
      lives = 2;
      farmer.gap = 38;
      const oven = makeHazard('oven', scroll + 700);
      const knife = makeHazard('knife', scroll + 900);
      initKnife(knife, GROUND_Y);
      knife.y = 180;
      knife.vy = 600;
      const corn = makeHazard('corn', scroll + 1120);
      hazards = [oven, knife, corn];
      zoneBanner = 0;
    }
    nextSpawnAt = scroll + W + 400;
    // Freeze the demo: hold the frame still for the screenshot.
    return;
  }
  if (SHOT === 'caught' || SHOT === 'escaped') {
    resetRun();
    score = SHOT === 'caught' ? 8930 : 18420;
    distanceM = SHOT === 'caught' ? 742 : 1800;
    scroll = distanceM * PX_PER_M;
    lives = SHOT === 'caught' ? 0 : 2;
    farmer.gap = SHOT === 'caught' ? 0 : 72;
    saveBest();
    endStats = { score, distanceM, best: Math.max(best, score) };
    state = SHOT;
  }
}

// Demo scenes do not advance (the screenshot wants one still frame), except
// the title screen's gentle idle drift.
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (SHOT) {
    time += dt;
    if (state === 'title') scroll += 26 * dt;
    render();
  } else {
    update(dt);
    render();
  }
  requestAnimationFrame(frame);
}

setupDemo();
requestAnimationFrame(frame);
