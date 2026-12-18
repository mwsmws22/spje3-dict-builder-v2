#!/usr/bin/env node
/**
 * `legacy:diff` — reference-only comparison of the fresh parser against the
 * copied v1 corpus (`corpus/legacy/<slug>/expected.entry.json`). The v1 goldens
 * are kept for later one-by-one human review, not as active assertions.
 * Output budget: ≤ 40 lines. Exit non-zero only with `--strict`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { normaliseJson } from '@mwsmws22/yomitan-dict-common';
import { parseCorpusHtml } from '../src/source/load.ts';
import { serialiseEntryJson } from '../src/corpus/pipeline.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const legacyDir = path.join(repoRoot, 'corpus/legacy');
const strict = process.argv.includes('--strict');

const slugs = fs
  .readdirSync(legacyDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const same = [];
const diffs = [];
const errors = [];

for (const slug of slugs) {
  const dir = path.join(legacyDir, slug);
  const expectedPath = path.join(dir, 'expected.entry.json');
  if (!fs.existsSync(expectedPath)) continue;
  try {
    const html = fs.readFileSync(path.join(dir, 'input.html'), 'utf8');
    const summary = parseCorpusHtml(html);
    if (summary.quarantine.length > 0) {
      errors.push(`${slug}: ${summary.quarantine[0].code}`);
      continue;
    }
    const live = JSON.parse(serialiseEntryJson(summary.entries));
    const expected = JSON.parse(fs.readFileSync(expectedPath, 'utf8'));
    if (isDeepStrictEqual(live, expected)) same.push(slug);
    else diffs.push(slug);
  } catch (error) {
    errors.push(`${slug}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

console.log(`legacy:diff: ${same.length} identical, ${diffs.length} differ, ${errors.length} error(s)`);
if (diffs.length > 0) console.log(`differ: ${diffs.join(', ')}`);
for (const error of errors.slice(0, 10)) console.log(`error: ${error}`);
if (strict && (diffs.length > 0 || errors.length > 0)) process.exitCode = 1;
