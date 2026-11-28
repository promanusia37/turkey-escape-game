// Gobble or Gone — screens.js
// Title, caught, escaped and pause overlays. Each draw function returns the
// buttons it painted ({label, x, y, w, h}) so main.js can click them.

const W = 1280;
const H = 720;

function panel(ctx, x, y, w, h, fill, border) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function drawButton(ctx, x, y, w, h, label, sub, hover) {
  ctx.save();
  ctx.fillStyle = hover ? '#ff8c2e' : '#e8641c';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff8e6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(label, x + w / 2, y + h / 2 - (sub ? 10 : 0));
  if (sub) {
    ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255,248,230,0.9)';
    ctx.fillText(sub, x + w / 2, y + h / 2 + 20);
  }
  ctx.restore();
  return { label, x, y, w, h };
}

function centered(ctx, text, y, font, color) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, y);
}

function miniTurkey(ctx, x, y, s, time) {
  // A proud little Pip for the title screen, bobbing gently.
  const bob = Math.sin(time * 2.2) * 5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  const cols = ['#b4552d', '#d97b2f', '#8a5a2b', '#e8a13c', '#a34d24'];
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(-34, -58);
    ctx.rotate(-0.9 + i * 0.45);
    ctx.beginPath(); ctx.ellipse(0, -26, 13, 26, 0, 0, Math.PI * 2);
    ctx.fillStyle = cols[i]; ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath(); ctx.ellipse(0, -52, 42, 36, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a5692f';
  ctx.beginPath(); ctx.ellipse(10, -44, 30, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d3717';
  ctx.beginPath(); ctx.ellipse(-6, -52, 24, 14, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(26, -72); ctx.quadraticCurveTo(38, -92, 36, -104); ctx.stroke();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath(); ctx.ellipse(38, -108, 18, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d92b2b';
  ctx.beginPath(); ctx.ellipse(48, -96, 6, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2a541';
  ctx.beginPath(); ctx.moveTo(50, -112); ctx.lineTo(70, -105); ctx.lineTo(50, -100); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath(); ctx.ellipse(40, -112, 4, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8862a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, -16); ctx.lineTo(-8, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -16); ctx.lineTo(12, 6); ctx.stroke();
  ctx.restore();
}

export function drawTitle(ctx, best, time, hoverStart) {
  ctx.fillStyle = 'rgba(43,26,14,0.45)';
  ctx.fillRect(0, 0, W, H);
  miniTurkey(ctx, W / 2, 218, 1.5, time);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 5;
  centered(ctx, 'GOBBLE OR GONE', 330, 'bold 84px "Trebuchet MS", Verdana, sans-serif', '#fff3d6');
  ctx.restore();
  centered(ctx, 'A turkey\u2019s Thanksgiving escape', 388, 'italic 30px Georgia, serif', '#ffd98a');
  centered(ctx, 'Thanksgiving dinner is at 6. Pip the turkey has other plans.', 432,
    '20px "Trebuchet MS", Verdana, sans-serif', '#fff8e6');

  panel(ctx, W / 2 - 400, 462, 800, 118, 'rgba(43,26,14,0.72)', '#e8a13c');
  centered(ctx, 'SPACE / CLICK  —  jump          \u2193 / S  —  slide under knives', 492,
    'bold 21px "Trebuchet MS", Verdana, sans-serif', '#ffe9b8');
  centered(ctx, 'Outrun Farmer Jed  •  Jump hay bales, fences & ovens', 522,
    '18px "Trebuchet MS", Verdana, sans-serif', '#ffe9b8');
  centered(ctx, 'Dodge the carving knives  •  Grab corn to slow him down  •  Reach the woods, 1800 m away', 552,
    '18px "Trebuchet MS", Verdana, sans-serif', '#ffe9b8');

  const btn = drawButton(ctx, W / 2 - 150, 606, 300, 66, 'START THE RUN', 'or press SPACE', hoverStart);
  if (best > 0) {
    centered(ctx, `Best score: ${best.toLocaleString('en-US')}`, 692, '18px "Trebuchet MS", Verdana, sans-serif', '#ffd98a');
  }
  return [btn];
}

export function drawEnd(ctx, result, score, distanceM, best, time, hoverRestart) {
  // result: 'caught' | 'escaped'
  ctx.fillStyle = result === 'escaped' ? 'rgba(20,60,20,0.5)' : 'rgba(60,10,10,0.55)';
  ctx.fillRect(0, 0, W, H);

  if (result === 'escaped') {
    miniTurkey(ctx, W / 2, 210, 1.4, time);
    centered(ctx, '\u{1F389} PARDONED! \u{1F389}', 320, 'bold 76px "Trebuchet MS", Verdana, sans-serif', '#ffe9a8');
    centered(ctx, 'Pip made it to the woods. No turkey dinner tonight!', 380,
      '24px "Trebuchet MS", Verdana, sans-serif', '#fff8e6');
  } else {
    centered(ctx, 'CAUGHT!', 300, 'bold 92px "Trebuchet MS", Verdana, sans-serif', '#ffb3a0');
    centered(ctx, 'Farmer Jed got his turkey. Dinner is served\u2026 almost.', 372,
      '24px "Trebuchet MS", Verdana, sans-serif', '#fff8e6');
    centered(ctx, 'Tip: corn pushes the farmer back \u2014 grab every cob you see.', 404,
      '19px "Trebuchet MS", Verdana, sans-serif', '#ffd98a');
  }

  panel(ctx, W / 2 - 260, 440, 520, 128, 'rgba(43,26,14,0.78)', '#e8a13c');
  centered(ctx, `SCORE  ${score.toLocaleString('en-US')}`, 478,
    'bold 30px "Trebuchet MS", Verdana, sans-serif', '#fff3d6');
  centered(ctx, `Distance  ${Math.floor(distanceM)} m / 1800 m      Best  ${best.toLocaleString('en-US')}`, 516,
    '20px "Trebuchet MS", Verdana, sans-serif', '#ffe9b8');
  centered(ctx, result === 'escaped' ? 'You escaped Thanksgiving!' : 'The oven stays hot. Run again?', 548,
    '18px Georgia, serif', '#ffd98a');

  const btn = drawButton(ctx, W / 2 - 150, 596, 300, 66, 'RUN AGAIN', 'or press R', hoverRestart);
  return [btn];
}

export function drawPaused(ctx, hoverResume) {
  ctx.fillStyle = 'rgba(20,16,10,0.6)';
  ctx.fillRect(0, 0, W, H);
  centered(ctx, 'PAUSED', 300, 'bold 72px "Trebuchet MS", Verdana, sans-serif', '#fff3d6');
  centered(ctx, 'Pip is catching his breath behind the hay bale.', 360,
    '22px Georgia, serif', '#ffd98a');
  const btn = drawButton(ctx, W / 2 - 150, 420, 300, 66, 'RESUME', 'or press P', hoverResume);
  return [btn];
}
