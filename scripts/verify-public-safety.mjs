#!/usr/bin/env node
// Publish gate (GOVERNANCE.md §2/§4): private content must never reach the repo.
// A: tracked paths vs hard-block patterns from the integration plan.
// B: intelligence/ accepts only its whitelisted published artifacts.
// C: credential scan is delegated to handbook/scripts/prepublish_scan.py —
//    that file stays the single source of truth for patterns, entropy
//    filtering, and block/warn severity. Missing scanner or missing python3
//    fails the gate (fail-closed). Any block exits 1.

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const blocks = [];
const warns = [];

let files;
try {
  files = execFileSync('git', ['ls-files', '-z'], { cwd: repoRoot, encoding: 'buffer' })
    .toString('utf8').split('\0').filter(Boolean);
} catch {
  console.error('git ls-files failed — run this gate inside the repository checkout');
  process.exit(1);
}

const BLOCK_PATTERNS = [
  ['原始语料目录', /(^|\/)(_raw|_archive|_template)(\/|$)/],
  ['凭据泄漏清单', /(^|\/)books\/凭据泄漏清单/],
  ['安全漏洞细节', /(^|\/)books\/实战演练-场景E/],
  ['protected runtime', /(^|\/)protected-runtime\.json$/],
  ['data-app 离线目录', /(^|\/)\.data-app-offline(\/|$)/],
  ['data-app 版本标记', /(^|\/)\.data-plugin-version$/],
  ['hosting 绑定配置', /(^|\/)\.openai(\/|$)/],
  ['benchmark 原始运行', /(^|\/)benchmarks\/\.runs(\/|$)/],
];

const INTELLIGENCE_WHITELIST = new Set([
  'intelligence/PROVENANCE.md',
  'intelligence/Codex-Plugin-Intelligence-4184.html',
]);

const KNOWN_TOP = new Set([
  'atlas', 'handbook', 'intelligence', 'research', 'docs', 'scripts', '.github',
  'README.md', 'AGENTS.md', 'GOVERNANCE.md', '.gitignore',
]);

for (const f of files) {
  for (const [name, rx] of BLOCK_PATTERNS) {
    if (rx.test(f)) blocks.push(`硬挡路径 [${name}]: ${f}`);
  }
  if (f.startsWith('intelligence/') && !INTELLIGENCE_WHITELIST.has(f)) {
    blocks.push(`intelligence 白名单外: ${f}`);
  }
  if (!KNOWN_TOP.has(f.split('/')[0])) {
    warns.push(`未知顶层条目: ${f}`);
  }
}

const scanner = join(repoRoot, 'handbook', 'scripts', 'prepublish_scan.py');
if (!existsSync(scanner)) {
  blocks.push('缺少 handbook/scripts/prepublish_scan.py，凭据扫描无法执行（fail-closed）');
} else {
  try {
    const out = execFileSync('python3', ['-I', scanner, repoRoot], { cwd: repoRoot, encoding: 'utf8' });
    for (const line of out.split('\n')) {
      if (line.includes('⚠️')) warns.push(`扫描警告 ${line.trim()}`);
    }
  } catch (e) {
    blocks.push('凭据扫描命中阻断项（prepublish_scan 退出非 0）');
    const text = e.stdout ? e.stdout.trim() : e.message;
    blocks.push(...text.split('\n').slice(0, 40).map(l => `  ${l}`));
  }
}

console.log(`verify-public-safety: ${files.length} tracked files`);
if (warns.length) {
  console.log(`警告 ${warns.length} 项：`);
  for (const w of [...new Set(warns)].slice(0, 20)) console.log(`  ⚠️  ${w}`);
}
if (blocks.length) {
  console.error(`阻断 ${blocks.length} 项：`);
  for (const b of blocks) console.error(`  🔴 ${b}`);
  console.error('结论：❌ 私密门未通过，禁止发布。');
  process.exit(1);
}
console.log('结论：✅ 私密门通过' + (warns.length ? '（警告需人工确认）' : ''));
