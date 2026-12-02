// Mossbrook Garden — input: mouse clicks and keyboard shortcuts drive the tools.
// Keys: W water can, H harvest basket, 1-4 pick seed packets, E end day,
// S sell, R refill. Clicking a bed applies the held tool; clicking a seed
// packet in the inventory picks it up.

import { GROWTH_STAGES } from './crops.js';
import { bedRects, seedColumns, uiButtons } from './render.js';
import {
  bedReady,
  buySeed,
  endDay,
  harvestBed,
  plantSeed,
  refillCan,
  sellHarvest,
  waterBed,
} from './world.js';

/** Crops bound to the 1-4 keys. */
export const SEED_KEYS = ['radish', 'tomato', 'pumpkin', 'strawberry'];

/**
 * Wire input to the world. Returns the input state (hover bed) the renderer uses.
 */
export function attachInput(canvas, ctx, world, onChange) {
  const state = { hoverBed: -1 };

  function bedAt(px, py) {
    const rects = bedRects();
    for (let i = 0; i < rects.length; i += 1) {
      const r = rects[i];
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return i;
    }
    return -1;
  }

  function applyTool(index) {
    const bed = world.beds[index];
    if (!bed) return;
    if (world.tool === 'water') {
      if (waterBed(world, index)) onChange('water', index);
    } else if (world.tool === 'harvest') {
      if (harvestBed(world, index)) onChange('harvest', index);
    } else if (world.tool.startsWith('plant:')) {
      const crop = world.tool.slice(6);
      if (plantSeed(world, index, crop)) {
        world.tool = 'water';
        onChange('plant', index);
      }
    }
  }

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    state.hoverBed = bedAt(e.clientX - rect.left, e.clientY - rect.top);
    canvas.style.cursor = state.hoverBed >= 0 ? 'pointer' : 'default';
    onChange('hover', state.hoverBed);
  });

  canvas.addEventListener('mouseleave', () => {
    state.hoverBed = -1;
    onChange('hover', -1);
  });

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // HUD buttons first
    for (const btn of uiButtons(world)) {
      if (px >= btn.x && px < btn.x + btn.w && py >= btn.y && py < btn.y + btn.h) {
        pressButton(world, btn.id, onChange);
        return;
      }
    }

    // Seed packets in the inventory strip: pick up that seed tool
    const inv = inventoryHitboxes();
    for (const hit of inv) {
      if (px >= hit.x && px < hit.x + hit.w && py >= hit.y && py < hit.y + hit.h) {
        world.tool = `plant:${hit.crop}`;
        onChange('pick-seed', hit.crop);
        return;
      }
    }

    const index = bedAt(px, py);
    if (index >= 0) applyTool(index);
  });

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'w') {
      world.tool = 'water';
      onChange('pick-tool', 'water');
    } else if (key === 'h') {
      world.tool = 'harvest';
      onChange('pick-tool', 'harvest');
    } else if (key >= '1' && key <= '4') {
      const crop = SEED_KEYS[Number(key) - 1];
      world.tool = `plant:${crop}`;
      onChange('pick-seed', crop);
    } else if (key === 'e') {
      pressButton(world, 'end-day', onChange);
    } else if (key === 's') {
      pressButton(world, 'sell', onChange);
    } else if (key === 'r') {
      pressButton(world, 'refill', onChange);
    }
  });

  return state;
}

/**
 * Hitboxes of the seed packets shown in the inventory strip (for click-to-pick).
 * Derived from the renderer's own column layout so draw and click cannot drift.
 */
export function inventoryHitboxes() {
  return seedColumns().map(({ crop, hit }) => ({ crop, ...hit }));
}

/** Run a HUD button action by id. */
export function pressButton(world, id, onChange) {
  if (id === 'end-day') {
    endDayAction(world, onChange);
  } else if (id === 'sell') {
    const earned = sellHarvest(world);
    onChange(earned > 0 ? 'sell' : 'sell-empty', earned);
  } else if (id === 'refill') {
    if (refillCan(world)) onChange('refill', world.water);
  } else if (id === 'water' || id === 'tool-water') {
    world.tool = 'water';
    onChange('pick-tool', 'water');
  } else if (id === 'harvest' || id === 'tool-harvest') {
    world.tool = 'harvest';
    onChange('pick-tool', 'harvest');
  }
}

function endDayAction(world, onChange) {
  endDay(world);
  onChange('end-day', world.day);
}

/** True when a bed shows a ripe crop (used by the shot director and tests). */
export function anyRipeBed(world) {
  return world.beds.some((bed) => bed.crop && bed.stage >= GROWTH_STAGES[bed.crop]);
}

/** Convenience used by the shot director: harvest every ripe bed. */
export function harvestAll(world, onChange = () => {}) {
  let n = 0;
  world.beds.forEach((bed, i) => {
    if (bedReady(bed) && harvestBed(world, i)) n += 1;
  });
  if (n > 0) onChange('harvest', n);
  return n;
}
