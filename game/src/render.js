// Mossbrook Garden — renderer: the beds are the hero, with the season's
// palette, a hand panel, seed and harvest inventory, the calendar strip,
// and the day log. Reads the world model; owns no rules.

import { GROWTH_STAGES, SELL_PRICES, SEED_COSTS } from './crops.js';
import { calendarSummary, SEASON_PALETTES } from './seasons.js';
import { BED_COLS, BED_ROWS, WILT_MOISTURE, currentSeason } from './world.js';
import { drawCrop, drawWateringCan, roundRect } from './draw.js';

const CANVAS_W = 1280;
const CANVAS_H = 800;
const FIELD_TOP = 150;
const FIELD_LEFT = 60;
const BED_W = 272;
// 150 tall: three rows end at 628, clear of the inventory panel top (630),
// so the bottom row's stage labels are never covered by the HUD.
const BED_H = 150;
const BED_GAP = 14;

const CALENDAR = { x: 860, y: 16, w: 380, h: 46 };
const LOG = { x: 390, y: CANVAS_H - 130, w: 180, h: 100 };
const INVENTORY = { x: CANVAS_W - 700, y: CANVAS_H - 170, w: 660, h: 140 };
const SEED_CROPS = ['radish', 'tomato', 'pumpkin', 'strawberry'];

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
    { id: 'tool-water', label: 'Water', key: 'W', x: 60, y: 70, w: 200, h: 46 },
    { id: 'tool-harvest', label: 'Harvest', key: 'H', x: 280, y: 70, w: 200, h: 46 },
    { id: 'refill', label: 'Refill Can', key: 'R', x: 500, y: 70, w: 220, h: 46 },
    { id: 'sell', label: 'Sell Harvest', key: 'S', x: 740, y: 70, w: 240, h: 46 },
    { id: 'end-day', label: 'End Day', key: 'E', x: 1000, y: 70, w: 240, h: 46 },
  ];
}

/**
 * Seed-packet columns in the inventory: the single source of truth shared by
 * the renderer and the input hitboxes (x, icon/count/price baselines, and the
 * clickable packet rect covering icon + count + price).
 */
export function seedColumns() {
  return SEED_CROPS.map((crop, i) => {
    const cx = INVENTORY.x + 120 + i * 148;
    return {
      crop,
      cx,
      iconY: INVENTORY.y + 46,
      countY: INVENTORY.y + 68,
      priceY: INVENTORY.y + 80,
      harvestIconY: INVENTORY.y + 126,
      harvestCountY: INVENTORY.y + 120,
      harvestPriceY: INVENTORY.y + 134,
      hit: { x: cx - 48, y: INVENTORY.y + 22, w: 96, h: 62 },
    };
  });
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
  // Row 1: title, then coins / water / rain, each placed 24px after the
  // measured end of the previous run so nothing can overlap.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#2c3a28';
  ctx.font = 'bold 30px Georgia, serif';
  const title = 'Mossbrook Garden';
  ctx.fillText(title, 60, 44);
  let x = 60 + ctx.measureText(title).width + 24;

  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#3c3524';
  const coins = `Coins: ${world.coins}`;
  ctx.fillText(coins, x, 40);
  x += ctx.measureText(coins).width + 24;

  const water = `Water: ${world.water}/${world.waterMax}`;
  ctx.fillText(water, x, 40);
  x += ctx.measureText(water).width + 24;

  if (world.weather === 'rain') {
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#4a7ba6';
    ctx.fillText('Rain is falling', x, 40);
  }

  // Row 2: the five action buttons in one row.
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
}

function drawCalendar(ctx, world) {
  const cal = calendarSummary(world);
  const { x, y, w, h } = CALENDAR;
  ctx.fillStyle = '#31402c';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#8aa27c';
  ctx.lineWidth = 2;
  ctx.stroke();
  // The seven day pips of the season, on the panel's top line
  for (let d = 0; d < 7; d += 1) {
    const px = x + 22 + d * 22;
    ctx.beginPath();
    ctx.arc(px, y + 13, 6, 0, Math.PI * 2);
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
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f0ead6';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`${cal.name} · day ${cal.day}/7 · ${cal.daysLeft} left`, x + 180, y + 30);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#cfe0bd';
  const fav = cal.favoured.length > 0 ? `bonus: ${cal.favoured.join(', ')}` : 'no bonus crops';
  // Keep the bonus line clear of the season summary that starts at x+180.
  ctx.fillText(fitText(ctx, fav, 158), x + 14, y + 40);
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
  const { x, y, w, h } = INVENTORY;
  ctx.fillStyle = '#f2ead2';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#5c503a';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#3c3524';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Seeds', x + 14, y + 22);
  ctx.fillText('Harvest', x + 14, y + 96);

  for (const col of seedColumns()) {
    const { crop, cx } = col;
    // Seed packet: icon, owned count, price.
    ctx.save();
    ctx.translate(cx, col.iconY);
    ctx.scale(1.4, 1.4);
    drawCrop(ctx, crop, 0, 0, 0, false);
    ctx.restore();
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = '#3c3524';
    ctx.textAlign = 'center';
    ctx.fillText(`×${world.seeds[crop] ?? 0}`, cx, col.countY);
    ctx.fillText(`seed ${SEED_COSTS[crop]}c`, cx, col.priceY);

    // Harvest row: smaller ripe icon beside its count and sell price, kept
    // clear of the seed price line above.
    ctx.save();
    ctx.translate(cx, col.harvestIconY);
    ctx.scale(0.8, 0.8);
    drawCrop(ctx, crop, 0, 0, GROWTH_STAGES[crop], true);
    ctx.restore();
    ctx.fillStyle = '#3c3524';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(`×${world.harvest[crop] ?? 0}`, cx + 30, col.harvestCountY);
    ctx.fillText(`${SELL_PRICES[crop]}c`, cx + 30, col.harvestPriceY);
  }
  ctx.textAlign = 'left';
}

function drawLog(ctx, world) {
  // Day log, a slim strip between the hand and the inventory: the two most
  // recent entries, each wrapped to at most two lines.
  const { x, y, w, h } = LOG;
  ctx.fillStyle = 'rgba(40,52,36,0.85)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = '#e8e2cc';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'left';
  const starts = [y + 20, y + 48];
  for (let i = 0; i < Math.min(2, world.log.length); i += 1) {
    const lines = wrapText(ctx, world.log[i], 160, 2);
    lines.forEach((line, n) => ctx.fillText(line, x + 10, starts[i] + n * 14));
  }
}

/** Truncate a string with an ellipsis until it fits maxW at the current font. */
function fitText(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxW) {
    out = out.slice(0, -1);
  }
  return `${out.trimEnd()}…`;
}

/**
 * Wrap text to at most maxLines lines of maxW; the last line is truncated
 * with an ellipsis so nothing spills past the panel.
 */
function wrapText(ctx, text, maxW, maxLines = Infinity) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = fitText(ctx, `${kept[maxLines - 1]} ${lines[maxLines]}`, maxW);
  return kept;
}
