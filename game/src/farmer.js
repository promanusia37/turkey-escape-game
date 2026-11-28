// Gobble or Gone — farmer.js
// Farmer Jed, the chaser. He runs behind Pip and closes in whenever Pip
// stumbles; corn and feathers push him back. Gap 100 = far behind,
// gap 0 = caught. His art (straw hat, overalls, beard) is drawn here.

export const FARMER_CATCH_GAP = 0;
export const FARMER_START_GAP = 100;

export function makeFarmer() {
  return {
    gap: FARMER_START_GAP,   // 0..100, distance behind Pip in "gap points"
    runPhase: 0,
    warned: false,           // already sounded the close warning this dip
  };
}

// screen x of the farmer from his gap: gap 100 -> off-screen left, 0 -> on Pip.
export function farmerX(f) {
  return 250 - 60 - (f.gap / 100) * 260;
}

export function pushFarmerBack(f, points) {
  f.gap = Math.min(100, f.gap + points);
  if (f.gap > 30) f.warned = false;
}

export function farmerClosesIn(f, points) {
  f.gap = Math.max(0, f.gap - points);
}

// Returns 'warn' once when the farmer gets dangerously close.
export function updateFarmer(f, dt, speed) {
  f.runPhase += dt * (speed / 30);
  if (f.gap <= 30 && !f.warned) {
    f.warned = true;
    return 'warn';
  }
  return null;
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawFarmer(ctx, f) {
  const x = farmerX(f);
  if (x < -160) return; // still off-screen, far behind
  const y = 612; // GROUND_Y
  const swing = Math.sin(f.runPhase);
  const lean = 0.12; // leaning forward, always chasing

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);

  // Legs: blue overalls, pumping.
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -52); ctx.lineTo(-6 + swing * 16, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -52); ctx.lineTo(8 - swing * 16, 0); ctx.stroke();

  // Body: red plaid shirt under blue overalls.
  ctx.fillStyle = '#b83232';
  ctx.fillRect(-22, -104, 44, 56);
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(-22, -104, 44, 20);           // overall bib
  ctx.fillRect(-22, -84, 8, 36);             // straps
  ctx.fillRect(14, -84, 8, 36);
  // Shirt checks.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-22, -70); ctx.lineTo(22, -70); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -104); ctx.lineTo(0, -48); ctx.stroke();

  // Arms: one pumping, one reaching forward with a pitchfork.
  ctx.strokeStyle = '#e8b48a';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-20, -96); ctx.lineTo(-34, -70 + swing * 8); ctx.stroke();
  // Pitchfork arm + fork.
  ctx.beginPath(); ctx.moveTo(18, -96); ctx.lineTo(40, -84); ctx.stroke();
  ctx.strokeStyle = '#8a6b3f';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(38, -86); ctx.lineTo(66, -128); ctx.stroke();
  ctx.strokeStyle = '#c9c9c9';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(66 + i * 6, -128); ctx.lineTo(72 + i * 7, -146); ctx.stroke();
  }

  // Head: beard, nose, angry eyes.
  ellipse(ctx, 0, -120, 16, 15, '#e8b48a');
  // Beard.
  ctx.beginPath();
  ctx.ellipse(2, -110, 13, 11, 0, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.fillStyle = '#e8e0d0';
  ctx.fill();
  // Eyes + brows.
  ellipse(ctx, -6, -126, 2.6, 3, '#1c1c1c');
  ellipse(ctx, 7, -126, 2.6, 3, '#1c1c1c');
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-10, -132); ctx.lineTo(-2, -129); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(3, -129); ctx.lineTo(11, -132); ctx.stroke();
  // Nose.
  ellipse(ctx, 1, -118, 3.5, 3, '#d99a6c');

  // Straw hat.
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(0, -132, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -138, 17, 10, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#a34d24';
  ctx.fillRect(-17, -138, 34, 5);

  ctx.restore();
}
