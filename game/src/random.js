// Deterministic small PRNG (mulberry32) so seeded screenshot states and
// weather rolls replay exactly the same every run.

/**
 * Build a seeded random function: returns floats in [0, 1) from an integer seed.
 */
export function makeRng(seed) {
  let state = seed >>> 0;
  return function rng() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [0, max) from a seeded rng. */
export function rngInt(rng, max) {
  return Math.floor(rng() * max);
}

/** Pick one element of an array with a seeded rng. */
export function rngPick(rng, items) {
  return items[rngInt(rng, items.length)];
}
