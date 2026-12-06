// The World in One Day — Saturday 5 December 2026
// make.fun news-image-20261205 entrypoint.
//
// The front page is rendered ahead of time from page.html and shipped
// in this repository as entry.png. At grade time this program copies
// that image to the output path, so every run yields identical bytes.
// Node standard library only; no network access.
//
// Output directory: $MAKEFUN_OUTPUT_DIR when set, else /output.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const shipped = join(here, 'entry.png');
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(outDir, 'entry.png');

// Bounty gate: a complete PNG, at most 1024x1024, at most 1 MiB.
const BYTE_CAP = 1048576;
const DIM_CAP = 1024;
const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function assertPng(buf: Buffer, label: string): void {
  if (buf.length > BYTE_CAP) {
    throw new Error(`${label}: ${buf.length} bytes is over the 1 MiB cap`);
  }
  for (let i = 0; i < SIGNATURE.length; i++) {
    if (buf[i] !== SIGNATURE[i]) {
      throw new Error(`${label}: bad PNG signature at byte ${i}`);
    }
  }
  // IHDR follows the signature: width at offset 16, height at 20 (BE).
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  if (w > DIM_CAP || h > DIM_CAP) {
    throw new Error(`${label}: ${w}x${h} exceeds ${DIM_CAP}x${DIM_CAP}`);
  }
}

if (!existsSync(shipped)) {
  throw new Error(`entry.png not found next to main.ts (looked at ${shipped})`);
}

const original = readFileSync(shipped);
assertPng(original, 'repository entry.png');

mkdirSync(outDir, { recursive: true });
copyFileSync(shipped, target);

const written = readFileSync(target);
assertPng(written, 'output entry.png');
if (!written.equals(original)) {
  throw new Error('output entry.png differs from the repository image');
}

console.log(`entry.png -> ${target} (${written.length} bytes)`);
