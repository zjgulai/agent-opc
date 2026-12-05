#!/usr/bin/env node
// Assemble the GitHub Pages publish directory (.pages-dist/).
// Contract (INTEGRATION_PLAN.md §6.2):
//   atlas/public/** -> .pages-dist/**  (site root)
//   intelligence/Codex-Plugin-Intelligence-4184.html -> .pages-dist/intelligence/index.html
//   .pages-dist/intelligence/integrity.json <- SHA-256 manifest of every published file
// Any missing input exits non-zero; no partial site is emitted.

import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, openSync, readSync, rmSync, statSync, writeFileSync, readdirSync } from 'node:fs';
import { join, relative, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const atlasPublic = join(repoRoot, 'atlas', 'public');
const intelligenceDir = join(repoRoot, 'intelligence');
const intelligenceHtml = join(intelligenceDir, 'Codex-Plugin-Intelligence-4184.html');
const outDir = join(repoRoot, '.pages-dist');

for (const required of [atlasPublic, intelligenceHtml, join(intelligenceDir, 'PROVENANCE.md')]) {
  if (!existsSync(required)) {
    console.error(`missing required input: ${required}`);
    process.exit(1);
  }
}
if (!existsSync(join(atlasPublic, 'index.html'))) {
  console.error('atlas/public/index.html missing — site root would be empty');
  process.exit(1);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(join(outDir, 'intelligence'), { recursive: true });
cpSync(atlasPublic, outDir, { recursive: true });
cpSync(intelligenceHtml, join(outDir, 'intelligence', 'index.html'));

function sha256File(path) {
  const h = createHash('sha256');
  const fd = openSync(path, 'r');
  const buf = Buffer.alloc(1 << 20);
  let n;
  while ((n = readSync(fd, buf)) > 0) h.update(buf.subarray(0, n));
  return h.digest('hex');
}

const entries = [];
(function walk(dir) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else entries.push({
      path: relative(outDir, p).split(sep).join('/'),
      bytes: statSync(p).size,
      sha256: sha256File(p),
    });
  }
})(outDir);

const manifestPath = join(outDir, 'intelligence', 'integrity.json');
writeFileSync(manifestPath, JSON.stringify({
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  entries,
}, null, 2) + '\n');

const totalBytes = entries.reduce((sum, e) => sum + e.bytes, 0);
console.log(`assembled ${entries.length} files, ${totalBytes} bytes -> ${outDir}`);
for (const e of entries) console.log(`  ${e.sha256.slice(0, 16)}…  ${e.path}`);
