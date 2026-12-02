// Mossbrook Garden — page entry point: builds the world, wires input and
// sound, and runs the render loop. The ?shot= query param selects a
// deterministic state for screenshots; normal play starts unseeded-fresh.

import { attachInput } from './input.js';
import { render, CANVAS_H, CANVAS_W } from './render.js';
import { directorWorld } from './shots.js';
import { attachSound } from './sound.js';
import { currentSeason } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const { world } = directorWorld(params);
const sound = attachSound(world);

function onChange(kind, detail) {
  sound.play(kind);
  if (kind === 'water') say(`Watered bed ${detail + 1}. Soil is moist.`);
  else if (kind === 'plant') say(`Planted a seed in bed ${detail + 1}.`);
  else if (kind === 'harvest') say(`Harvested bed ${detail + 1}. It is in the basket.`);
  else if (kind === 'sell') say(`Sold the harvest for ${detail} coins.`);
  else if (kind === 'end-day') say(`Day ${detail} begins. Season: ${currentSeason(world)}.`);
  else if (kind === 'refill') say('Refilled the watering can.');
  else if (kind === 'pick-seed') say(`Holding ${detail} seeds. Click an empty bed.`);
  else if (kind === 'pick-tool') say(`Holding the ${detail === 'water' ? 'watering can' : 'harvest basket'}.`);
}

function say(text) {
  statusLine.textContent = text;
}

const inputState = attachInput(canvas, ctx, world, onChange);

let running = true;
function frame() {
  if (!running) return;
  render(ctx, world, inputState.hoverBed);
  requestAnimationFrame(frame);
}
frame();

// Pause the loop when the tab is hidden; the state itself is turn-based.
document.addEventListener('visibilitychange', () => {
  running = !document.hidden;
  if (running) requestAnimationFrame(frame);
});

export { CANVAS_W, CANVAS_H };
