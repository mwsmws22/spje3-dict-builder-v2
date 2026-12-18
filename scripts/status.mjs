#!/usr/bin/env node
/**
 * `status` — one-screen project status: budgets, top buckets, corpus pending.
 * Output budget: ≤ 40 lines.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBudgets } from '@mwsmws22/yomitan-dict-common';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function main() {
  const lines = [];
  const budget = checkBudgets(repoRoot, path.join(repoRoot, 'out'));
  lines.push(`budgets: ${budget.ok ? 'PASS' : 'FAIL'} (${budget.budgets} codes)`);
  for (const error of budget.errors.slice(0, 10)) lines.push(`  ! ${error}`);

  const statsPath = path.join(repoRoot, 'out/stats.json');
  if (fs.existsSync(statsPath)) {
    const stats = JSON.parse(fs.readFileSync(statsPath, 'utf8'));
    lines.push(
      `build: rev=${stats.revision ?? '?'} entries=${stats.entries ?? '?'} rows=${stats.rows ?? '?'} ` +
        `quarantine=${stats.quarantine ?? '?'} warnings=${stats.warnings ?? '?'}`,
    );
  } else {
    lines.push('build: none (run npm run build:sample)');
  }

  const corpusDir = path.join(repoRoot, 'corpus');
  let cases = 0;
  let pending = 0;
  if (fs.existsSync(corpusDir)) {
    for (const entry of fs.readdirSync(corpusDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === 'legacy') continue;
      cases += 1;
      if (!fs.existsSync(path.join(corpusDir, entry.name, 'expected.entry.json'))) pending += 1;
    }
  }
  lines.push(`corpus: ${cases} active case(s), ${pending} pending`);
  console.log(lines.join('\n'));
}

main();
