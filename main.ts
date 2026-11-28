// Gobble Run — handover program for the make.fun turkey escape game bounty.
// The game itself is the static game/ folder (no build step, no network): a canvas
// endless-runner where a turkey flees Farmer Gruff across 1,200 metres of farmyard
// and kitchen yard to the Wild Woods. This program copies game/ and screenshots/
// into the output directory and writes dossier.json with the vendored make.fun
// library, exactly as the competition's gate expects. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps are the gate's own: at most 4 screenshots of 256 KiB, at most 993 entries
// and 48 MiB under game/, paths at most 1,000 bytes, dossier text capped at 160 KiB.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

// Report what was handed in, so a local run shows the entry's shape at a glance.
function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}
const gameFiles = countFiles(join(out, 'game'));
const shots = existsSync(join(out, 'screenshots')) ? readdirSync(join(out, 'screenshots')) : [];
const dossierBytes = statSync(join(out, 'dossier.json')).size;
console.log(`handed in: ${out}/dossier.json (${dossierBytes} bytes), ${gameFiles} game files, ${shots.length} screenshots`);
