#!/usr/bin/env node
/**
 * `verify` — one PASS/FAIL table across all gates:
 * typecheck, lint, test, build, lint:css, lint:leak, validate, budget:check,
 * coverage:strict, trace:check.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkBudgets,
  formatDuration,
  formatTable,
  firstLine,
  runNpm,
  runProcess,
  shorten,
  VERIFY_MAX_LINES,
} from '@mwsmws22/yomitan-dict-common';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SAMPLE_N = 2000;
const DETAIL_MAX_CHARS = 90;

const USAGE = [
  'usage: node scripts/verify.mjs [--sample] [--n N] [--budget] [--help]',
  '  --sample   run build:sample instead of the full build',
  '  --n N      sample slice size (implies --sample; default 2000)',
  '  --budget   only run budget:check',
  '  --help     show this help',
].join('\n');

function parseArgs(argv) {
  const args = { sample: false, n: DEFAULT_SAMPLE_N, nGiven: false, budgetOnly: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--sample') args.sample = true;
    else if (arg === '--n') {
      const n = Number(argv[i + 1]);
      if (!Number.isInteger(n) || n < 1) throw new Error('--n needs a positive integer');
      args.sample = true;
      args.n = n;
      args.nGiven = true;
      i += 1;
    } else if (arg === '--budget') args.budgetOnly = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
    else throw new Error(`unknown argument: ${arg}`);
  }
  return args;
}

function findLatestZip(distDir) {
  if (!fs.existsSync(distDir)) return null;
  const names = fs.readdirSync(distDir).filter((n) => n.endsWith('.zip')).sort();
  let best = null;
  let bestMtime = -Infinity;
  for (const name of names) {
    const full = path.join(distDir, name);
    const mtime = fs.statSync(full).mtimeMs;
    if (mtime > bestMtime) {
      bestMtime = mtime;
      best = full;
    }
  }
  return best;
}

function outputDetail(result, fallback) {
  if (result.ok) return fallback;
  if (result.error !== undefined) return shorten(String(result.error), DETAIL_MAX_CHARS);
  const line = shorten(result.output, DETAIL_MAX_CHARS);
  return line === '' ? 'failed' : line;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { console.log(USAGE); return; }
  const outDir = path.join(repoRoot, 'out');
  if (args.budgetOnly) {
    const budget = checkBudgets(repoRoot, outDir);
    if (budget.ok) console.log(`budget:check: PASS (${budget.budgets} budget(s))`);
    else {
      console.error('budget:check: FAIL');
      for (const error of budget.errors) console.error(`  ${error}`);
      process.exitCode = 1;
    }
    return;
  }

  const rows = [];
  const record = (gate, result, detail) => {
    rows.push({
      gate,
      status: result.ok ? 'PASS' : 'FAIL',
      time: formatDuration(result.elapsedMs),
      detail: result.ok ? detail : outputDetail(result, 'failed'),
    });
    return result.ok;
  };

  for (const gate of ['typecheck', 'lint', 'test']) {
    record(gate, runNpm(repoRoot, gate), 'ok');
  }

  const buildResult = args.sample
    ? runNpm(repoRoot, 'build:sample', args.nGiven ? ['--n', String(args.n)] : [])
    : runNpm(repoRoot, 'build');
  const buildOk = record('build', buildResult, args.sample ? `sample n=${args.n}` : 'full build');

  record('lint:css', runNpm(repoRoot, 'lint:css'), 'ok');

  if (!buildOk) {
    rows.push({ gate: 'lint:leak', status: 'FAIL', time: '0.0s', detail: 'build failed — no fresh zip' });
  } else {
    const result = runNpm(repoRoot, 'lint:leak');
    const summary = result.ok ? firstLine(result.output) : '';
    record('lint:leak', result, summary === '' ? 'ok' : summary);
  }

  const zipPath = findLatestZip(path.join(outDir, 'dist'));
  if (!buildOk || zipPath === null) {
    rows.push({
      gate: 'validate',
      status: 'FAIL',
      time: '0.0s',
      detail: buildOk ? 'no built zip in out/dist' : 'build failed — no fresh zip',
    });
  } else {
    const result = runProcess(process.execPath, [path.join(repoRoot, 'scripts/validate.mjs'), zipPath], repoRoot);
    record('validate', result, 'No issues detected');
  }

  {
    const started = process.hrtime.bigint();
    const budget = checkBudgets(repoRoot, outDir);
    const elapsedMs = Number(process.hrtime.bigint() - started) / 1e6;
    rows.push({
      gate: 'budget:check',
      status: budget.ok ? 'PASS' : 'FAIL',
      time: formatDuration(elapsedMs),
      detail: budget.ok ? `${budget.budgets} budget(s)` : shorten(budget.errors.join('; '), DETAIL_MAX_CHARS),
    });
  }

  record('coverage:strict', runNpm(repoRoot, 'coverage:strict'), 'ok');
  record('trace:check', runNpm(repoRoot, 'trace:check'), 'ok');

  let lines = [...formatTable(rows), `verify: ${rows.every((row) => row.status === 'PASS') ? 'PASS' : 'FAIL'}`];
  if (lines.length > VERIFY_MAX_LINES) {
    lines = lines.slice(0, VERIFY_MAX_LINES - 1);
    lines.push(`… ${lines.length + 1} more`);
  }
  for (const line of lines) console.log(line);
  if (rows.some((row) => row.status !== 'PASS')) process.exitCode = 1;
}

main();
