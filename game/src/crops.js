// Mossbrook Garden — crop catalogue and shared balance numbers.
// Every crop has its own rhythm: quick cheap radish, steady tomato, a long pumpkin
// investment, and a strawberry that pays a bonus when its season comes round.

/** Market price of one harvested crop, in coins. */
export const SELL_PRICES = {
  radish: 12,
  tomato: 26,
  pumpkin: 60,
  strawberry: 34,
};

/** Seed cost at the stand, in coins. */
export const SEED_COSTS = {
  radish: 3,
  tomato: 8,
  pumpkin: 22,
  strawberry: 14,
};

/** How many growing phases each crop passes from sprout to ripe. */
export const GROWTH_STAGES = {
  radish: 3,
  tomato: 4,
  pumpkin: 5,
  strawberry: 4,
};

/** Seasons the garden cycles through, in order. */
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

/** Days each season lasts. */
export const DAYS_PER_SEASON = 7;

/**
 * Crops that thrive in a season: planted or harvested there, they pay a
 * seasonal bonus on top of the market price when harvested.
 */
export const SEASONAL_BONUS = {
  spring: { strawberry: 14 },
  summer: { tomato: 12 },
  autumn: { pumpkin: 20 },
  winter: { radish: 6 },
};

/**
 * Rain chance and how fast soil dries per season: winter is kind,
 * summer drinks the beds dry.
 */
export const SEASON_WEATHER = {
  spring: { rainChance: 0.4, dryPerDay: 1.4 },
  summer: { rainChance: 0.2, dryPerDay: 2.2 },
  autumn: { rainChance: 0.45, dryPerDay: 1.2 },
  winter: { rainChance: 0.5, dryPerDay: 0.8 },
};
