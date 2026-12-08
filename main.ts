// main.ts — Striker Bay Soccer entrypoint (Node 22, standard library only).
//
// It hands the game in: copies this repo's game/ and screenshots/ into the
// output directory and writes dossier.json with buildDossier from the kit's
// vendored library. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output, so a local check is:
//
//   MAKEFUN_OUTPUT_DIR=/tmp/bsg-run1 node main.ts
//
// The program is deterministic: the same repo always writes the same bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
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

writeFileSync(join(out, 'dossier.json'), buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
}));

if (!existsSync(join(out, 'dossier.json'))) {
  throw new Error('dossier.json was not written');
}

console.log(`Striker Bay Soccer: wrote ${out}/dossier.json`);
