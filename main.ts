// Gobble or Gone — main.ts (Node 22, standard library only)
// The entrypoint the grader runs. It hands the game in: it copies this
// repository's game/ and screenshots/ into the output directory and writes
// /output/dossier.json, the summary the judge reads, using the vendored
// make.fun library (vendor/makefun-game.ts, copied from the kit unchanged).
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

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

// The scorer's own caps (from the kit's reference/gate.json): only
// text_max_bytes shapes the dossier's bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more
// than 993 files in game/ or 48 MiB of game files in all, or a path under
// game/ over 1000 bytes).
const dossierPath = join(out, 'dossier.json');
writeFileSync(
  dossierPath,
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

// Sanity-check our own hand-in before the grader sees it: the dossier must
// parse, and it must name the game and every screenshot we shipped.
import { readFileSync, readdirSync } from 'node:fs';
const dossier = JSON.parse(readFileSync(dossierPath, 'utf8'));
const shippedShots = readdirSync(join(out, 'screenshots')).filter((f) => !f.startsWith('.'));
if (!dossier || typeof dossier !== 'object') throw new Error('dossier.json did not parse');
if (shippedShots.length < 3 || shippedShots.length > 4) {
  throw new Error(`expected 3-4 screenshots, found ${shippedShots.length}`);
}
for (const shot of shippedShots) {
  if (!JSON.stringify(dossier).includes(shot)) throw new Error(`dossier is missing screenshot ${shot}`);
}
console.log(`Gobble or Gone handed in: ${shippedShots.length} screenshots, dossier ${dossierPath}`);
