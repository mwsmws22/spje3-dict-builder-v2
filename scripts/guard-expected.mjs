#!/usr/bin/env node
/**
 * `guard:expected` — fail if any commit on the current branch (not reachable
 * from `main`) that is NOT titled `freeze(corpus): …` touches a corpus
 * fixture's expected goldens (files named `expected.*` under `corpus/…/`).
 * (Constitution Art. 8, PLAN §2).
 *
 * Makers never freeze: only the checker commits `freeze(corpus): <slugs>` and
 * that is the one commit allowed to rewrite expected goldens.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const EXPECTED_RE = /^corpus\/[^/]+\/expected\./;

function git(args) {
  return spawnSync('git', args, { cwd: repoRoot, encoding: 'utf8' });
}

function main() {
  const log = git(['log', '--format=%H%x09%s', 'main..HEAD']);
  if (log.status !== 0 || log.stdout.trim() === '') return;

  const offenders = [];
  for (const line of log.stdout.trim().split('\n')) {
    const tab = line.indexOf('\t');
    const hash = tab === -1 ? line : line.slice(0, tab);
    const subject = tab === -1 ? '' : line.slice(tab + 1);
    if (subject.startsWith('freeze(corpus):')) continue;

    const files = git(['diff-tree', '--no-commit-id', '--name-only', '-r', hash]);
    if (files.status !== 0) continue;
    for (const file of files.stdout.trim().split('\n')) {
      if (EXPECTED_RE.test(file.trim())) {
        offenders.push(`${hash.slice(0, 12)} (${subject || 'untitled'}): ${file.trim()}`);
      }
    }
  }

  if (offenders.length > 0) {
    console.error('guard:expected: non-freeze commit touched corpus expected goldens:');
    for (const offender of offenders) console.error(`  ${offender}`);
    process.exitCode = 1;
  }
}

main();
