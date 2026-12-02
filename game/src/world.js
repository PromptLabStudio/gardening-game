// Mossbrook Garden — the world model: beds, soil, crops, money, day and season.
// Pure state and rules, no rendering and no input; render.js and input.js read it.

import {
  DAYS_PER_SEASON,
  GROWTH_STAGES,
  SEASONAL_BONUS,
  SEASON_WEATHER,
  SEASONS,
  SELL_PRICES,
  SEED_COSTS,
} from './crops.js';
import { makeRng, rngPick } from './random.js';

/** Number of planting beds the garden holds. */
export const BED_ROWS = 3;
export const BED_COLS = 4;
export const BED_COUNT = BED_ROWS * BED_COLS;

/** Soil moisture: 0 is bone dry, 100 is soaked. Crops grow only above WILT_MOISTURE. */
export const WILT_MOISTURE = 15;
/** Moisture a watering can pour adds to one bed. */
export const WATER_AMOUNT = 45;

/**
 * Build a fresh garden state.
 * @param {number} seed seed for deterministic weather rolls
 */
export function createWorld(seed = 1) {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i += 1) {
    beds.push({ crop: null, stage: 0, watered: false, moisture: 55, ready: false });
  }
  return {
    rng: makeRng(seed),
    day: 1,
    seasonIndex: 0,
    coins: 30,
    water: 6,
    waterMax: 6,
    beds,
    seeds: { radish: 4, tomato: 2, pumpkin: 0, strawberry: 1 },
    harvest: { radish: 0, tomato: 0, pumpkin: 0, strawberry: 0 },
    tool: 'water', // 'water' | 'plant:<crop>' | 'harvest'
    log: ['A new season at Mossbrook. Time to plant.'],
    weather: rollWeather(0, makeRng(seed)),
    totalEarned: 0,
    daysPlayed: 0,
  };
}

/** The current season object. */
export function currentSeason(world) {
  return SEASONS[world.seasonIndex];
}

/** Day within the current season, 1..DAYS_PER_SEASON. */
export function dayOfSeason(world) {
  return ((world.day - 1) % DAYS_PER_SEASON) + 1;
}

/** A bonus paid when this crop is harvested in this season, 0 when none. */
export function seasonalBonusFor(crop, season) {
  return SEASONAL_BONUS[season][crop] ?? 0;
}

/** Market value of one harvested crop right now, bonus included. */
export function valueOf(crop, season) {
  return SELL_PRICES[crop] + seasonalBonusFor(crop, season);
}

function rollWeather(seasonIndex, rng) {
  const season = SEASONS[seasonIndex];
  const rain = SEASON_WEATHER[season];
  return rng() < rain.rainChance ? 'rain' : 'clear';
}

/**
 * Plant a seed of `crop` in bed `index`. Costs one seed. Returns true on success.
 */
export function plantSeed(world, index, crop) {
  const bed = world.beds[index];
  if (!bed || bed.crop || (world.seeds[crop] ?? 0) <= 0) return false;
  bed.crop = crop;
  bed.stage = 0;
  bed.ready = false;
  world.seeds[crop] -= 1;
  return true;
}

/**
 * Water a bed: spends one can of water and wets the soil.
 */
export function waterBed(world, index) {
  const bed = world.beds[index];
  if (!bed || world.water <= 0) return false;
  if (bed.moisture >= 100) return false;
  world.water -= 1;
  bed.moisture = Math.min(100, bed.moisture + WATER_AMOUNT);
  bed.watered = true;
  return true;
}

/** Whether a bed holds a crop ready to pull up. */
export function bedReady(bed) {
  return bed.crop !== null && bed.stage >= GROWTH_STAGES[bed.crop];
}

/**
 * Harvest a ripe bed: the crop moves to the harvest inventory.
 */
export function harvestBed(world, index) {
  const bed = world.beds[index];
  if (!bed || !bedReady(bed)) return false;
  world.harvest[bed.crop] += 1;
  bed.crop = null;
  bed.stage = 0;
  bed.ready = false;
  return true;
}

/**
 * Sell the whole harvest inventory at once; the season's bonus crops pay extra.
 */
export function sellHarvest(world) {
  const season = currentSeason(world);
  let earned = 0;
  for (const crop of Object.keys(world.harvest)) {
    const count = world.harvest[crop];
    if (count > 0) {
      earned += count * valueOf(crop, season);
      world.harvest[crop] = 0;
    }
  }
  world.coins += earned;
  world.totalEarned += earned;
  return earned;
}

/**
 * Refill the watering can at the well: 2 coins a can, when money allows.
 */
export function refillCan(world) {
  if (world.coins < 2 || world.water >= world.waterMax) return false;
  world.coins -= 2;
  world.water = world.waterMax;
  return true;
}

/**
 * Buy one seed packet at the stand, straight into the seed inventory.
 */
export function buySeed(world, crop) {
  const cost = SEED_COSTS[crop];
  if (world.coins < cost) return false;
  world.coins -= cost;
  world.seeds[crop] = (world.seeds[crop] ?? 0) + 1;
  return true;
}

/**
 * End the day: crops in moist soil grow a stage, dry soil wilts, the well
 * refills for the morning, rain may soak every bed overnight, and after
 * DAYS_PER_SEASON days the season turns.
 */
export function endDay(world) {
  const season = currentSeason(world);
  const weather = SEASON_WEATHER[season];
  for (const bed of world.beds) {
    if (bed.crop === null) {
      bed.moisture = Math.max(0, bed.moisture - weather.dryPerDay);
      continue;
    }
    if (bed.moisture >= WILT_MOISTURE) {
      if (bed.stage < GROWTH_STAGES[bed.crop]) bed.stage += 1;
      if (bed.stage >= GROWTH_STAGES[bed.crop]) bed.ready = true;
    } else {
      // Parched soil: a growing crop loses a stage of progress, never below sprout.
      if (bed.stage > 1) bed.stage -= 1;
      bed.ready = false;
    }
    bed.moisture = Math.max(0, bed.moisture - weather.dryPerDay);
    if (world.weather === 'rain') bed.moisture = Math.min(100, bed.moisture + 25);
  }

  world.day += 1;
  world.daysPlayed += 1;
  world.water = world.waterMax;
  world.seasonIndex = Math.floor((world.day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  world.rng = makeRng(world.day * 7919 + world.seasonIndex);
  world.weather = rollWeather(world.seasonIndex, world.rng);
  if (world.weather === 'rain') {
    for (const bed of world.beds) bed.moisture = Math.min(100, bed.moisture + 25);
  }

  const newSeason = currentSeason(world);
  if (newSeason !== season) {
    world.log.unshift(`${season} ends. ${cap(newSeason)} begins — new crops are in favour.`);
  } else {
    world.log.unshift(rngPick(world.rng, [
      `Day ${world.day - 1} on the books. The beds settle for the night.`,
      'A quiet night in the garden.',
      'Dew gathers on the leaves before dawn.',
    ]));
  }
  if (world.log.length > 6) world.log.length = 6;
}

function cap(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/**
 * Lay out a full demo state for ?shot= screenshots: a garden mid-season with
 * beds at several growth stages, ripe crops, a stocked inventory and a full can.
 */
export function createShowcaseWorld(seed = 1) {
  const world = createWorld(seed);
  world.coins = 64;
  world.water = 4;
  // Bed order matches render order, row by row.
  const layout = [
    { crop: 'pumpkin', stage: 1, moisture: 62 },
    { crop: 'radish', stage: 3, moisture: 30 },
    { crop: 'tomato', stage: 3, moisture: 71 },
    { crop: 'strawberry', stage: 2, moisture: 44 },
    { crop: 'radish', stage: 0, moisture: 80 },
    { crop: 'tomato', stage: 2, moisture: 38 },
    { crop: 'pumpkin', stage: 5, moisture: 66 },
    { crop: 'strawberry', stage: 4, moisture: 55 },
    { crop: null, crop0: null, stage: 0, moisture: 50 },
    { crop: 'tomato', stage: 4, moisture: 74 },
    { crop: 'radish', stage: 2, moisture: 20 },
    { crop: 'strawberry', stage: 1, moisture: 58 },
  ];
  for (let i = 0; i < BED_COUNT; i += 1) {
    const want = layout[i];
    const bed = world.beds[i];
    bed.moisture = want.moisture;
    if (want.crop) {
      bed.crop = want.crop;
      bed.stage = want.stage;
      bed.ready = bed.stage >= GROWTH_STAGES[want.crop];
    }
  }
  world.seeds = { radish: 3, tomato: 2, pumpkin: 1, strawberry: 2 };
  world.harvest = { radish: 2, tomato: 1, pumpkin: 0, strawberry: 3 };
  world.tool = 'water';
  world.day = 9;
  world.seasonIndex = 1; // summer
  world.weather = 'clear';
  world.totalEarned = 118;
  world.log = [
    'Summer sun dries the beds fast — water well.',
    'Two ripe tomatoes wait on the vine.',
    'Rain is coming later in the week, the almanac says.',
  ];
  return world;
}
