#!/usr/bin/env node
/**
 * Ensure .cache/yomitan exists at the pinned commit (gitignored working tree).
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dest = path.join(repoRoot, '.cache/yomitan');
const remote = 'https://github.com/yomidevs/yomitan.git';
const pin = '649cfb0bdfe7b156447202b151f049784e8468dc';

if (!/^[0-9a-f]{40}$/i.test(pin)) {
  console.error(`Invalid Yomitan pin: ${pin}`);
  process.exit(1);
}

function git(args) {
  try {
    return execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch (error) {
    const stderr =
      error !== null && typeof error === 'object' && 'stderr' in error && typeof error.stderr === 'string'
        ? error.stderr.trim()
        : String(error);
    throw new Error(`git ${args.join(' ')} failed: ${stderr}`);
  }
}

function currentHead() {
  if (!fs.existsSync(path.join(dest, '.git'))) return null;
  return git(['-C', dest, 'rev-parse', 'HEAD']);
}

const hasRepo = fs.existsSync(path.join(dest, '.git'));
const hasExt = fs.existsSync(path.join(dest, 'ext'));

if (!hasRepo || !hasExt) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.existsSync(dest)) {
    fs.rmSync(dest, { recursive: true, force: true });
  }
  console.log(`Cloning Yomitan → ${dest}`);
  git(['clone', '--filter=blob:none', remote, dest]);
}

if (currentHead() !== pin) {
  console.log(`Checking out Yomitan ${pin.slice(0, 12)}`);
  try {
    git(['-C', dest, 'fetch', '--depth', '1', 'origin', pin]);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    git(['-C', dest, 'fetch', 'origin']);
  }
  git(['-C', dest, 'checkout', '--force', pin]);
}

const verified = currentHead();
if (verified !== pin) {
  console.error(`Yomitan HEAD ${verified} != pin ${pin}`);
  process.exit(1);
}

console.log(`Yomitan ready @ ${verified.slice(0, 12)}`);
