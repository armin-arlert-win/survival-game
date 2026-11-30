// main.ts — ASHEN TIDE entry point (Node 22, standard library only).
//
// Copies game/ and screenshots/ into the output directory and writes
// /output/dossier.json from the vendored make.fun dossier builder. The
// output is deterministic: two runs over the same tree write byte-identical
// files, which the bounty scorer requires.

import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? 'out';
const out = outDir.startsWith('/') ? outDir : join(root, outDir);

mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) rmSync(join(out, entry), { recursive: true, force: true });

cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`ASHEN TIDE: wrote ${out} (dossier ${dossier.length} bytes)`);
