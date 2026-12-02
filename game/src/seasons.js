// Mossbrook Garden — seasons and the calendar strip the HUD draws.
// A season's palette tints the whole garden; the calendar shows which crops
// each season favours, so the planting choice is a real one.

import { DAYS_PER_SEASON, SEASONAL_BONUS, SEASONS } from './crops.js';
import { currentSeason, dayOfSeason } from './world.js';

/** Sky and ground colours per season: the garden's own palette shifts with it. */
export const SEASON_PALETTES = {
  spring: { sky: '#bfe3f2', grass: '#8fce7a', soil: '#7a5a3c', accent: '#f7c8d8' },
  summer: { sky: '#a8dcf0', grass: '#7dbf63', soil: '#8a6543', accent: '#ffd97d' },
  autumn: { sky: '#d8c9a8', grass: '#c2a45c', soil: '#6f4f33', accent: '#e88c51' },
  winter: { sky: '#cfe0ea', grass: '#a9c4b6', soil: '#5d4a3a', accent: '#bfe0ea' },
};

/** Short display names for the calendar strip. */
export const SEASON_NAMES = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };

/** Small emoji-free pictographs for the calendar: drawn, not font glyphs. */
export const SEASON_GLYPHS = { spring: '❀', summer: '☀', autumn: '❂', winter: '❄' };

/** Crops favoured by each season, as calendar text. */
export function favouredCrops(season) {
  return Object.keys(SEASONAL_BONUS[season] ?? {});
}

/**
 * Calendar summary for the HUD: season name, day within it, days left and
 * the crops that pay a bonus this season.
 */
export function calendarSummary(world) {
  const season = currentSeason(world);
  const day = dayOfSeason(world);
  return {
    season,
    name: SEASON_NAMES[season],
    day,
    daysLeft: DAYS_PER_SEASON - day,
    favoured: favouredCrops(season),
  };
}
