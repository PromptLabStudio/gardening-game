// Mossbrook Garden — renderer: the beds are the hero, with the season's
// palette, a hand panel, seed and harvest inventory, the calendar strip,
// and the day log. Reads the world model; owns no rules.

import { GROWTH_STAGES, SELL_PRICES, SEED_COSTS } from './crops.js';
import { calendarSummary, SEASON_NAMES, SEASON_PALETTES } from './seasons.js';
import { BED_COLS, BED_ROWS, WILT_MOISTURE, currentSeason } from './world.js';
import { drawCrop, drawWateringCan, roundRect } from './draw.js';

const CANVAS_W = 1280;
const CANVAS_H = 800;
const FIELD_TOP = 150;
const FIELD_LEFT = 60;
const BED_W = 272;
const BED_H = 158;
const BED_GAP = 14;

/** Canvas pixel size the layout is drawn for. */
export { CANVAS_W, CANVAS_H };

/**
 * Bed hit boxes in canvas coordinates, row by row.
 */
export function bedRects() {
  const rects = [];
  for (let r = 0; r < BED_ROWS; r += 1) {
    for (let c = 0; c < BED_COLS; c += 1) {
      rects.push({
        x: FIELD_LEFT + c * (BED_W + BED_GAP),
        y: FIELD_TOP + r * (BED_H + BED_GAP),
        w: BED_W,
        h: BED_H,
      });
    }
  }
  return rects;
}

/** Buttons the HUD draws, with their hit boxes and keyboard shortcuts. */
export function uiButtons(world) {
  return [
    { id: 'end-day', label: 'End Day', key: 'E', x: CANVAS_W - 250, y: 22, w: 190, h: 46 },
    { id: 'sell', label: 'Sell Harvest', key: 'S', x: CANVAS_W - 470, y: 22, w: 190, h: 46 },
    { id: 'refill', label: 'Refill Can', key: 'R', x: CANVAS_W - 690, y: 22, w: 160, h: 46 },
    { id: 'tool-water', label: 'Water', key: 'W', x: 60, y: 22, w: 130, h: 46 },
    { id: 'tool-harvest', label: 'Harvest', key: 'H', x: 202, y: 22, w: 130, h: 46 },
  ];
}

/**
 * Draw everything: sky, beds, HUD panels, calendar, hand and inventory.
 */
export function render(ctx, world, hoverBed = -1) {
  const palette = SEASON_PALETTES[currentSeason(world)];
  drawSky(ctx, palette, world);
  drawBeds(ctx, world, palette, hoverBed);
  drawTopBar(ctx, world);
  drawCalendar(ctx, world);
  drawHand(ctx, world);
  drawInventory(ctx, world);
  drawLog(ctx, world);
}

function drawSky(ctx, palette, world) {
  ctx.fillStyle = palette.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = palette.grass;
  ctx.fillRect(0, FIELD_TOP - 40, CANVAS_W, CANVAS_H - FIELD_TOP + 40);
  // Title
  ctx.fillStyle = '#2c3a28';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Mossbrook Garden', 60, 44);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#435640';
  ctx.fillText(`${SEASON_NAMES[currentSeason(world)]} — Day ${world.day}`, 60, 68);
  if (world.weather === 'rain') {
    ctx.fillStyle = '#4a7ba6';
    ctx.font = '16px Georgia, serif';
    ctx.fillText('Rain is falling', 300, 68);
  }
}

function drawBeds(ctx, world, palette, hoverBed) {
  const rects = bedRects();
  for (let i = 0; i < rects.length; i += 1) {
    const bed = world.beds[i];
    const rect = rects[i];
    // Bed frame and soil
    ctx.fillStyle = i === hoverBed ? '#5d4326' : palette.soil;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fill();
    ctx.strokeStyle = i === hoverBed ? '#f4e6c2' : '#3e2f1e';
    ctx.lineWidth = i === hoverBed ? 3 : 2;
    ctx.stroke();

    // Moisture bar along the bed's top inside edge
    const mw = rect.w - 24;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    roundRect(ctx, rect.x + 12, rect.y + 10, mw, 8, 4);
    ctx.fill();
    const wet = bed.moisture / 100;
    ctx.fillStyle = bed.moisture < WILT_MOISTURE ? '#c96a4a' : '#5aa7d6';
    roundRect(ctx, rect.x + 12, rect.y + 10, Math.max(4, mw * wet), 8, 4);
    ctx.fill();

    // Crop
    if (bed.crop) {
      const cx = rect.x + rect.w / 2;
      const cy = rect.y + rect.h - 26;
      drawCrop(ctx, bed.crop, cx, cy, bed.stage, bed.ready);
      const label = bed.ready ? 'READY' : stageLabel(bed);
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = bed.ready ? '#ffe27a' : '#e8dcc0';
      ctx.fillText(label, cx, rect.y + rect.h - 6);
    } else {
      ctx.font = 'italic 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,240,0.45)';
      ctx.fillText('empty bed', rect.x + rect.w / 2, rect.y + rect.h / 2 + 4);
    }
    ctx.textAlign = 'left';
  }
}

function stageLabel(bed) {
  const total = GROWTH_STAGES[bed.crop];
  return `stage ${bed.stage}/${total}`;
}

function drawTopBar(ctx, world) {
  const buttons = uiButtons(world);
  for (const btn of buttons) {
    ctx.fillStyle = '#f2ead2';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#5c503a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#3c3524';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${btn.label} (${btn.key})`, btn.x + btn.w / 2, btn.y + 29);
  }
  ctx.textAlign = 'left';
  // Coins and water, right of the title block.
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#3c3524';
  ctx.fillText(`Coins: ${world.coins}`, 300, 40);
  ctx.fillText(`Water: ${world.water}/${world.waterMax}`, 300, 66);
}

function drawCalendar(ctx, world) {
  const cal = calendarSummary(world);
  const x = 610;
  const y = 16;
  const w = 380;
  const h = 56;
  ctx.fillStyle = '#31402c';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#8aa27c';
  ctx.lineWidth = 2;
  ctx.stroke();
  // The seven day pips of the season
  for (let d = 0; d < 7; d += 1) {
    const px = x + 14 + d * 22;
    ctx.beginPath();
    ctx.arc(px + 8, y + 18, 7, 0, Math.PI * 2);
    if (d < cal.day - 1) {
      ctx.fillStyle = '#9db88a';
      ctx.fill();
    } else if (d === cal.day - 1) {
      ctx.fillStyle = '#ffd97d';
      ctx.fill();
    } else {
      ctx.strokeStyle = '#9db88a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#f0ead6';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`${cal.name} · day ${cal.day}/7 · ${cal.daysLeft} left`, x + 14, y + 44);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#cfe0bd';
  const fav = cal.favoured.length > 0 ? `bonus: ${cal.favoured.join(', ')}` : 'no bonus crops';
  ctx.fillText(fav, x + 150, y + 44);
}

function drawHand(ctx, world) {
  // Hand panel bottom-left: the held tool, drawn as the watering can or seeds.
  const x = 40;
  const y = CANVAS_H - 150;
  const w = 330;
  const h = 120;
  ctx.fillStyle = '#f2ead2';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#5c503a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3c3524';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('In hand', x + 14, y + 24);

  if (world.tool === 'water') {
    drawWateringCan(ctx, x + 60, y + 82, 1.6, 0, true);
    ctx.font = '14px Georgia, serif';
    ctx.fillText('Watering can', x + 120, y + 62);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = '#6a6046';
    ctx.fillText('click a bed to pour', x + 120, y + 84);
  } else if (world.tool.startsWith('plant:')) {
    const crop = world.tool.slice(6);
    ctx.save();
    ctx.translate(x + 60, y + 86);
    ctx.scale(2, 2);
    drawCrop(ctx, crop, 0, 0, 0, false);
    ctx.restore();
    ctx.font = '14px Georgia, serif';
    ctx.fillText(`${crop} seeds ×${world.seeds[crop]}`, x + 120, y + 62);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = '#6a6046';
    ctx.fillText('click an empty bed to sow', x + 120, y + 84);
  } else {
    ctx.font = '14px Georgia, serif';
    ctx.fillText('Harvest basket', x + 120, y + 62);
    ctx.font = '12px Georgia, serif';
    ctx.fillStyle = '#6a6046';
    ctx.fillText('click a READY crop to pull it', x + 120, y + 84);
    // a small basket
    ctx.strokeStyle = '#8a6a3c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + 60, y + 80, 22, 0, Math.PI);
    ctx.stroke();
  }
}

function drawInventory(ctx, world) {
  // Seed and harvest inventory, bottom-right.
  const x = CANVAS_W - 700;
  const y = CANVAS_H - 150;
  const w = 660;
  const h = 120;
  ctx.fillStyle = '#f2ead2';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#5c503a';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#3c3524';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('Seeds', x + 14, y + 24);
  ctx.fillText('Harvest', x + 14, y + 74);

  const crops = ['radish', 'tomato', 'pumpkin', 'strawberry'];
  crops.forEach((crop, i) => {
    const cx = x + 100 + i * 138;
    ctx.save();
    ctx.translate(cx, y + 44);
    ctx.scale(1.4, 1.4);
    drawCrop(ctx, crop, 0, 0, 0, false);
    ctx.restore();
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = '#3c3524';
    ctx.textAlign = 'center';
    ctx.fillText(`×${world.seeds[crop] ?? 0}`, cx, y + 66);
    ctx.fillText(`seed ${SEED_COSTS[crop]}c`, cx, y + 80);

    ctx.save();
    ctx.translate(cx, y + 96);
    ctx.scale(1.2, 1.2);
    drawCrop(ctx, crop, 0, 0, GROWTH_STAGES[crop], true);
    ctx.restore();
    ctx.fillStyle = '#3c3524';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(`×${world.harvest[crop] ?? 0}`, cx + 34, y + 100);
    ctx.fillText(`${SELL_PRICES[crop]}c`, cx + 34, y + 114);
  });
  ctx.textAlign = 'left';
}

function drawLog(ctx, world) {
  // Day log, a slim strip between the hand and the inventory.
  const x = 390;
  const y = CANVAS_H - 130;
  ctx.fillStyle = 'rgba(40,52,36,0.85)';
  roundRect(ctx, x, y, 180, 100, 10);
  ctx.fill();
  ctx.fillStyle = '#e8e2cc';
  ctx.font = '12px Georgia, serif';
  for (let i = 0; i < Math.min(5, world.log.length); i += 1) {
    wrapText(ctx, world.log[i], x + 10, y + 20 + i * 18, 160, 12);
  }
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}
