#!/usr/bin/env node
/**
 * `build` / `build:sample` — run the pipeline and write the dictionary zip.
 *
 *   npm run build                       # full PJE.html (stops at appendix)
 *   npm run build:sample -- --n 2000    # deterministic first-N chunk slice
 *   npm run build -- --filter あいのこ  # orth subset (repeatable)
 */
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { runBuild } from '../src/build/build.ts';
import { buildRefIndex } from './ref-index.mjs';
import { DEFAULT_SAMPLE_N, paths } from '../src/config.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const USAGE = [
  'usage: node scripts/build.mjs [--sample] [--n N] [--filter ORTH]... [--help]',
  '  --sample        deterministic slice build (default n = 2000)',
  '  --n N           slice size for --sample (positive integer)',
  '  --filter ORTH   only entries with idx:orth == ORTH (repeatable)',
  '  --help          show this help',
].join('\n');

function parseArgs(argv) {
  const args = { sample: false, n: DEFAULT_SAMPLE_N, filters: [], help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--sample') {
      args.sample = true;
    } else if (a === '--n') {
      const v = argv[i + 1];
      const n = Number(v);
      if (v === undefined || !Number.isInteger(n) || n < 1) throw new Error('--n needs a positive integer');
      args.n = n;
      args.sample = true;
      i += 1;
    } else if (a === '--filter') {
      const v = argv[i + 1];
      if (v === undefined || v === '') throw new Error('--filter needs a value');
      args.filters.push(v);
      i += 1;
    } else if (a === '--help' || a === '-h') {
      args.help = true;
    } else {
      throw new Error(`unknown argument: ${a}`);
    }
  }
  return args;
}

function gitShortSha() {
  const result = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' });
  if (result.status !== 0 || result.stdout.trim() === '') return 'nogit';
  return result.stdout.trim();
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(USAGE);
    return;
  }
  if (!fs.existsSync(paths.refIndex)) {
    await buildRefIndex();
  }
  await runBuild({
    inputPath: paths.inputHtml,
    outDir: paths.outDir,
    distDir: paths.distDir,
    stylesPath: path.join(repoRoot, 'src/render/styles.css'),
    gitShortSha: gitShortSha(),
    limit: args.sample ? args.n : undefined,
    filters: args.filters.length > 0 ? args.filters : null,
    logger: (line) => console.log(line),
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
