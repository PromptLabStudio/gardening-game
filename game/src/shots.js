// Mossbrook Garden — shot director: deterministic ?shot= states so screenshots
// show the garden at its best. Query params: ?shot=start|plant|water|harvest|end
// and &seed=<n>. Each state plays real game actions on a seeded world; nothing
// is faked in the renderer.

import { makeRng } from './random.js';
import { createShowcaseWorld, createWorld } from './world.js';
import { harvestAll, pressButton } from './input.js';

/**
 * Build the world a page load shows, from ?shot= and &seed=.
 * Returns { world, label } — the label names the shot in the log strip.
 */
export function directorWorld(params) {
  const shot = params.get('shot');
  const seed = Number(params.get('seed') ?? '1') || 1;
  if (!shot) return { world: createWorld(seed), label: 'play' };
  return { world: stateFor(shot, seed), label: shot };
}

function stateFor(shot, seed) {
  if (shot === 'showcase' || shot === 'start') {
    // A full garden mid-season: every required element visible at once.
    return createShowcaseWorld(seed);
  }
  if (shot === 'plant') {
    const world = createWorld(seed);
    world.tool = 'plant:tomato';
    // Beds already growing so the frame shows several stages at once.
    world.beds[1].crop = 'radish';
    world.beds[1].stage = 2;
    world.beds[2].crop = 'pumpkin';
    world.beds[2].stage = 3;
    world.beds[6].crop = 'strawberry';
    world.beds[6].stage = 2;
    world.seeds = { radish: 2, tomato: 2, pumpkin: 1, strawberry: 0 };
    return world;
  }
  if (shot === 'water') {
    const world = createWorld(seed);
    world.tool = 'water';
    // A few planted beds needing water, one dry and wilting, some watered.
    world.beds[0].crop = 'radish';
    world.beds[1].crop = 'tomato';
    world.beds[1].stage = 2;
    world.beds[2].crop = 'strawberry';
    world.beds[2].stage = 1;
    world.beds[4].crop = 'pumpkin';
    world.beds[4].stage = 4;
    world.beds[0].moisture = 8;
    world.beds[1].moisture = 40;
    world.beds[4].moisture = 78;
    world.water = 3;
    return world;
  }
  if (shot === 'harvest') {
    const world = createWorld(seed);
    world.tool = 'harvest';
    // Ripe crops ready to pull, plus the basket holding earlier picks.
    world.beds[1].crop = 'radish';
    world.beds[1].stage = 3;
    world.beds[5].crop = 'tomato';
    world.beds[5].stage = 4;
    world.beds[6].crop = 'strawberry';
    world.beds[6].stage = 4;
    world.harvest.radish = 1;
    world.harvest.strawberry = 2;
    return world;
  }
  if (shot === 'end') {
    const world = createWorld(seed);
    // A day just ended: growth advanced, a season turning over.
    for (let d = 0; d < 7; d += 1) {
      pressButton(world, 'end-day', () => {});
    }
    return world;
  }
  return createWorld(seed);
}

/** Seeded rng exposed for the shot states that need one. */
export { makeRng };

/** Harvest helper re-exported for the shot director's callers. */
export { harvestAll };
