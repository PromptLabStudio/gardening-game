// Mossbrook Garden — packaging entry point (Node 22, standard library only).
//
// The game is this directory's game/ folder: plain static files a desktop
// Chrome loads offline, no build step and no network. This program hands the
// entry in: it copies game/ and screenshots/ to the destination directory
// (MAKEFUN_OUTPUT_DIR locally, /output in the grader) and writes dossier.json
// there with the vendored make.fun library.
//
// Local dry run:   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Local play:      node serve.ts, then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Put game/ and screenshots/ where the scorer reads them.
mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's own caps, restated so a payload it would refuse fails here first.
// text_max_bytes trims the dossier text; the rest are hard refusals.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log(`main.ts: wrote game/, screenshots/ and dossier.json to ${outDir}`);
} catch (err) {
  console.error(`main.ts: could not write the dossier: ${err.message}`);
  process.exitCode = 1;
}
