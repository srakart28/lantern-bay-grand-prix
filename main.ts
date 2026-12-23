// Lantern Bay Grand Prix — hand-in program for the make.fun kart racer bounty.
// Validates the game tree and screenshots, copies them to the output
// directory and writes the dossier the judge reads. Deterministic: two runs
// over the same repository write byte-identical output.

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const GAME_FILES = [
  'game/index.html',
  'game/src/config.js',
  'game/src/track.js',
  'game/src/state.js',
  'game/src/sprites.js',
  'game/src/render.js',
  'game/src/hud.js',
  'game/src/audio.js',
  'game/src/input.js',
  'game/src/shots.js',
  'game/src/main.js',
];
const SCREENSHOTS = [
  'screenshots/1-cover.jpg',
  'screenshots/2-grid.jpg',
  'screenshots/3-action.jpg',
  'screenshots/4-finish.jpg',
];

function fail(message: string): never {
  throw new Error(`lantern-bay hand-in: ${message}`);
}

function emptyOutputDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyInto(relPath: string): number {
  const from = join(repoRoot, relPath);
  if (!existsSync(from)) fail(`missing ${relPath}`);
  const to = join(outputDir, relPath);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
  return statSync(from).size;
}

function checkOffline(): void {
  // The game must play from its own files: no network references anywhere.
  for (const relPath of GAME_FILES) {
    const source = readFileSync(join(repoRoot, relPath), 'utf8');
    if (/https?:\/\//.test(source)) fail(`${relPath} references the network`);
    if (/\bfetch\s*\(|XMLHttpRequest|WebSocket/.test(source)) {
      fail(`${relPath} opens a network connection`);
    }
  }
  const index = readFileSync(join(repoRoot, 'game/index.html'), 'utf8');
  if (!index.includes('src/main.js')) fail('index.html does not load src/main.js');
  if (!index.includes('<canvas')) fail('index.html has no canvas');
}

function checkScreenshots(): void {
  for (const relPath of SCREENSHOTS) {
    const bytes = readFileSync(join(repoRoot, relPath));
    if (bytes.length > 256 * 1024) fail(`${relPath} is over 256 KiB`);
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
    if (!isJpeg) fail(`${relPath} is not a JPEG`);
  }
}

function checkShotsManifest(): void {
  const manifest = JSON.parse(readFileSync(join(repoRoot, 'shots.json'), 'utf8'));
  if (!Array.isArray(manifest) || manifest.length !== SCREENSHOTS.length) {
    fail('shots.json must list every screenshot');
  }
  manifest.forEach((shot: { name: string }, i: number) => {
    if (SCREENSHOTS[i] !== `screenshots/${shot.name}`) {
      fail(`shots.json entry ${i} does not match ${SCREENSHOTS[i]}`);
    }
  });
}

function main(): void {
  checkOffline();
  checkScreenshots();
  checkShotsManifest();
  emptyOutputDir(outputDir);

  let total = 0;
  for (const relPath of [...GAME_FILES, ...SCREENSHOTS]) {
    total += copyInto(relPath);
  }

  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);

  const manifest = {
    game: 'Lantern Bay Grand Prix',
    files: [...GAME_FILES, ...SCREENSHOTS].map((relPath) => ({
      path: relative(outputDir, join(outputDir, relPath)),
      bytes: statSync(join(outputDir, relPath)).size,
    })),
    dossierBytes: dossier.length,
    totalBytes: total,
  };
  console.log(JSON.stringify(manifest, null, 2));
}

main();
