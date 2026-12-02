// Mossbrook Garden — watering-can and crop drawing helpers.
// Plants are drawn procedurally so every crop is recognisable at every stage:
// sprout, leafing, budding, and the ripe form that says "harvest me".

/**
 * Draw one crop in bed-local coordinates. (x, y) is the bed's soil centre;
 * `t` is the growth stage, 0-based; `s` is the ripe stage count.
 */
export function drawCrop(ctx, crop, x, y, t, ripe) {
  const p = t / 3; // 0..1 across typical stages, clamped inside
  if (crop === 'radish') drawRadish(ctx, x, y, t, ripe, p);
  else if (crop === 'tomato') drawTomato(ctx, x, y, t, ripe, p);
  else if (crop === 'pumpkin') drawPumpkin(ctx, x, y, t, ripe, p);
  else if (crop === 'strawberry') drawStrawberry(ctx, x, y, t, ripe, p);
}

function drawRadish(ctx, x, y, t, ripe, p) {
  // Bulb pushes up out of the soil as it grows; leaves fan wider.
  const bulb = Math.max(0, (t - 1)) * 3 + (ripe ? 4 : 0);
  const r = 4 + p * 5;
  ctx.fillStyle = ripe ? '#e05a7a' : '#c98aa0';
  ctx.beginPath();
  ctx.ellipse(x, y - 2 - bulb, r, r * 1.15, 0, 0, Math.PI * 2);
  ctx.fill();
  leafFan(ctx, x, y - 4 - bulb - r, 3 + Math.min(2, t), ripe ? '#2f8f4e' : '#5aa06a');
}

function drawTomato(ctx, x, y, t, ripe, p) {
  // Vine first, then leaves, then fruit clusters.
  ctx.strokeStyle = '#3f7d3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 10 - p * 22);
  ctx.stroke();
  if (t >= 1) leafFan(ctx, x, y - 12 - p * 18, 4, '#4f9d43');
  if (t >= 2) {
    const color = ripe ? '#e4452e' : '#e9a13b';
    ctx.fillStyle = color;
    const fruits = t >= 3 ? 3 : 2;
    for (let i = 0; i < fruits; i += 1) {
      const fx = x - 8 + i * 8;
      const fy = y - 18 - p * 14 - (i % 2) * 6;
      ctx.beginPath();
      ctx.arc(fx, fy, 4 + p * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPumpkin(ctx, x, y, t, ripe, p) {
  // First a curling vine, then leaves, then the swelling fruit on the ground.
  if (t <= 1) {
    ctx.strokeStyle = '#4a7d3f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.quadraticCurveTo(x, y - 8 - p * 8, x + 10, y);
    ctx.stroke();
    leafFan(ctx, x, y - 8 - p * 6, 2 + t, '#5c9448');
    return;
  }
  const size = 4 + (t - 1) * 3.2 + (ripe ? 2 : 0);
  ctx.fillStyle = ripe ? '#e07b28' : '#c8a04a';
  ctx.beginPath();
  ctx.ellipse(x, y - size * 0.7, size, size * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ripe ? '#a85a14' : '#9a7c34';
  ctx.lineWidth = 1.6;
  for (const dx of [-size * 0.45, 0, size * 0.45]) {
    ctx.beginPath();
    ctx.ellipse(x + dx, y - size * 0.7, size * 0.32, size * 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#4a7d3f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - size * 1.4);
  ctx.lineTo(x + 3, y - size * 1.4 - 6);
  ctx.stroke();
}

function drawStrawberry(ctx, x, y, t, ripe, p) {
  // Low leafy clump; white flowers then red berries hang beneath.
  ctx.fillStyle = '#3d8f4b';
  ctx.beginPath();
  ctx.ellipse(x, y - 3 - p * 4, 8 + p * 4, 5 + p * 2, 0, 0, Math.PI * 2);
  ctx.fill();
  if (t >= 1) {
    leafFan(ctx, x, y - 8 - p * 4, 3 + t, '#57ad5e');
  }
  if (t >= 2) {
    ctx.fillStyle = ripe ? '#e63946' : '#f3f0e6';
    const n = ripe ? 3 : 2;
    for (let i = 0; i < n; i += 1) {
      const bx = x - 7 + i * 7;
      const by = y - 1;
      ctx.beginPath();
      ctx.moveTo(bx, by - 4);
      ctx.quadraticCurveTo(bx + 4, by + 1, bx, by + 4);
      ctx.quadraticCurveTo(bx - 4, by + 1, bx, by - 4);
      ctx.fill();
    }
  }
}

/** A fan of simple leaves above a point. */
function leafFan(ctx, x, y, count, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const a = -Math.PI / 2 + (i - (count - 1) / 2) * 0.55;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, -5, 2.6, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Draw the watering can held beside the cursor / in the hand panel.
 * size ~ 1 fits the hand panel; tilt in radians.
 */
export function drawWateringCan(ctx, x, y, scale = 1, tilt = 0, pouring = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#4a6a78';
  ctx.fillStyle = '#7fa8b8';
  ctx.lineWidth = 2;
  // Body
  roundRect(ctx, -12, -14, 22, 18, 3);
  ctx.fill();
  ctx.stroke();
  // Spout
  ctx.beginPath();
  ctx.moveTo(10, -6);
  ctx.lineTo(22, -12);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#7fa8b8';
  ctx.stroke();
  // Handle
  ctx.beginPath();
  ctx.arc(-12, -10, 6, Math.PI * 0.6, Math.PI * 1.7);
  ctx.lineWidth = 3;
  ctx.stroke();
  if (pouring) {
    ctx.fillStyle = 'rgba(120, 180, 220, 0.8)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(24 + i * 4, -8 + i * 7, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Rounded rectangle path helper shared by the UI panels. */
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
