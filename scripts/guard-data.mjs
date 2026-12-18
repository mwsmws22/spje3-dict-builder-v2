#!/usr/bin/env node
/**
 * `guard:data` — dictionary data must NEVER be committed to git.
 * Fails if any git-tracked file lives under input/, out/, .cache/, or is a
 * zip/archive/html outside corpus fixtures, or is suspiciously large.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FORBIDDEN_PREFIXES = ['input/', 'out/', '.cache/', 'dist/'];
const ALLOWED_TRACKED = new Set(['input/SOURCES.json']);
const FORBIDDEN_EXT = /\.(zip|7z|rar|gz|tar|jsonl)$/i;
const MAX_TRACKED_BYTES = 2 * 1024 * 1024;

function main() {
  const result = spawnSync('git', ['ls-files'], { cwd: repoRoot, encoding: 'utf8' });
  if (result.status !== 0) {
    console.error('guard:data: git ls-files failed');
    process.exitCode = 1;
    return;
  }
  const errors = [];
  for (const file of result.stdout.split('\n').filter(Boolean)) {
    if (ALLOWED_TRACKED.has(file)) continue;
    if (FORBIDDEN_PREFIXES.some((prefix) => file.startsWith(prefix))) {
      errors.push(`tracked dictionary path: ${file}`);
      continue;
    }
    if (FORBIDDEN_EXT.test(file)) errors.push(`tracked archive/data file: ${file}`);
    const abs = path.join(repoRoot, file);
    if (fs.existsSync(abs) && fs.statSync(abs).size > MAX_TRACKED_BYTES) {
      errors.push(`tracked file over 2 MiB: ${file}`);
    }
  }
  for (const error of errors) console.error(`guard:data: ${error}`);
  if (errors.length > 0) process.exitCode = 1;
}

main();
