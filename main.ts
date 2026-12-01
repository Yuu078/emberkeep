// EMBERKEEP — the hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/: index.html and its ES
// modules, no build step, no network. This program copies game/ and
// screenshots/ into the output directory and writes dossier.json there
// with buildDossier from the vendored make.fun library, byte for byte the
// way the scorer will rebuild it.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   node serve.ts   (plays the game at http://localhost:8080)

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a local run refuses what the gate would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const shots = readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.'));
  console.log(`emberkeep: dossier.json written (${dossier.length} bytes), ${shots.length} screenshots handed in`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`emberkeep: buildDossier refused this entry: ${err.message}`);
    console.error(`emberkeep: game/ holds ${countTree(join(outDir, 'game'))} entries; fix the file it names and run again`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// A plain count of a directory tree, for the refusal message above.
function countTree(dir: string): number {
  let n = 0;
  for (const name of readdirSync(dir)) {
    n += 1;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) n += countTree(full);
  }
  return n;
}
