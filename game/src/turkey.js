// Gobble or Gone — turkey.js
// The player: a plucky turkey named Pip. Jump / slide physics and all of
// Pip's canvas art (body, fanning tail, wattle, running legs) live here.

export const TURKEY_X = 250;          // fixed screen x; the world scrolls past
export const GROUND_Y = 612;          // y of the ground line on the 1280x720 stage
export const GRAVITY = 2600;          // px / s^2
export const JUMP_VELOCITY = -980;    // px / s

export function makeTurkey() {
  return {
    y: GROUND_Y,          // y of the feet
    vy: 0,
    jumping: false,
    sliding: false,
    slideTimer: 0,
    runPhase: 0,          // leg-cycle phase, advances with speed
    squash: 0,            // landing squash timer
    blink: 0,             // eye-blink timer
  };
}

export function turkeyHitbox(t) {
  // Tighter than the art so near misses feel fair.
  if (t.sliding) return { x: TURKEY_X - 34, y: t.y - 34, w: 78, h: 34 };
  return { x: TURKEY_X - 26, y: t.y - 78, w: 62, h: 78 };
}

export function turkeyJump(t) {
  if (!t.jumping) {
    t.vy = JUMP_VELOCITY;
    t.jumping = true;
    t.sliding = false;
    return true;
  }
  return false;
}

export function turkeySlide(t) {
  if (t.jumping) return false;
  t.sliding = true;
  t.slideTimer = 0.55;
  return true;
}

export function updateTurkey(t, dt, speed) {
  t.runPhase += dt * (speed / 34);
  t.blink -= dt;
  if (t.blink < -3.4) t.blink = 0.14;
  if (t.squash > 0) t.squash -= dt;
  if (t.slideTimer > 0) {
    t.slideTimer -= dt;
    if (t.slideTimer <= 0) t.sliding = false;
  }
  if (t.jumping) {
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.vy = 0;
      t.jumping = false;
      t.squash = 0.14;
      return 'landed';
    }
  }
  return null;
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function feather(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, 11, len / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -len * 0.32, 4, len * 0.22, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fill();
  ctx.restore();
}

// Draw Pip at his fixed screen x. `hurt` flashes him white after a hit.
export function drawTurkey(ctx, t, hurt) {
  const squashK = t.squash > 0 ? 1 - t.squash * 1.6 : 1;
  const stretchK = t.jumping ? 1.08 : 1;
  const legSwing = Math.sin(t.runPhase) * (t.jumping ? 0.25 : 1);
  const slideK = t.sliding ? 0.55 : 1;

  ctx.save();
  ctx.translate(TURKEY_X, t.y);
  ctx.scale(1, squashK * stretchK * slideK + (1 - slideK) * 0.0 + (t.sliding ? 0 : 0));
  if (hurt) ctx.globalAlpha = 0.45 + 0.35 * Math.sin(performance.now() / 40);

  // Tail fan: five feathers behind the body.
  const tailColors = ['#b4552d', '#d97b2f', '#8a5a2b', '#e8a13c', '#a34d24'];
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.45;
    feather(ctx, -26, -46, a, 52, tailColors[i]);
  }

  // Legs: two orange sticks mid-stride (tucked when jumping, flat when sliding).
  ctx.strokeStyle = '#e8862a';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  if (t.jumping) {
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-14, 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -8); ctx.lineTo(16, 2); ctx.stroke();
  } else if (t.sliding) {
    ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-26, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(26, 0); ctx.stroke();
  } else {
    const a = legSwing * 14;
    const b = -legSwing * 14;
    ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(-6 + a, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -10); ctx.lineTo(8 + b, 0); ctx.stroke();
    // Feet.
    ctx.beginPath(); ctx.moveTo(-6 + a, 0); ctx.lineTo(-14 + a, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8 + b, 0); ctx.lineTo(16 + b, 0); ctx.stroke();
  }

  // Body: plump brown oval with a lighter belly.
  ellipse(ctx, 0, -44, 34, 30, '#7a4a21');
  ellipse(ctx, 8, -38, 24, 20, '#a5692f');
  // Wing.
  ctx.save();
  ctx.translate(-4, -44);
  ctx.rotate(t.jumping ? -0.7 : Math.sin(t.runPhase) * 0.25 - 0.15);
  ellipse(ctx, -6, 0, 20, 12, '#5d3717');
  ctx.restore();

  // Neck + head.
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(20, -62); ctx.quadraticCurveTo(30, -78, 28, -88); ctx.stroke();
  ellipse(ctx, 30, -92, 15, 14, '#8a5a2b');
  // Wattle (red, under the beak) and snood.
  ellipse(ctx, 38, -82, 5, 9, '#d92b2b');
  ctx.beginPath(); ctx.moveTo(30, -96); ctx.lineTo(38, -90); ctx.lineTo(30, -88); ctx.closePath();
  ctx.fillStyle = '#d92b2b'; ctx.fill();
  // Beak.
  ctx.beginPath(); ctx.moveTo(40, -96); ctx.lineTo(56, -90); ctx.lineTo(40, -86); ctx.closePath();
  ctx.fillStyle = '#f2a541'; ctx.fill();
  // Eye (blinks).
  if (t.blink > 0) {
    ctx.strokeStyle = '#222'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(28, -96); ctx.lineTo(36, -96); ctx.stroke();
  } else {
    ellipse(ctx, 32, -96, 3.4, 4, '#1c1c1c');
    ellipse(ctx, 33, -97.5, 1.2, 1.4, '#ffffff');
  }
  // Panic sweat drop when the farmer is close is drawn by main.js.

  ctx.restore();
}
