#!/usr/bin/env node
/**
 * `lint:leak` — scan the newest built zip term banks for markup/URL leaks
 * using the shared common leak linter.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lintZip } from '@mwsmws22/yomitan-dict-common';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// SPJE3 text legitimately contains IPA brackets (e.g. `[zíltʃ]]`), so the
// jawikt wikilink `]]` pattern is excluded; templates/markup/URLs/entities and
// LaTeX/template residue remain leaks.
const SPJE3_LEAK_PATTERNS = [
  { kind: 'template', re: /\{\{|\}\}/g },
  { kind: 'html-tag', re: /<\/?[A-Za-z][A-Za-z0-9]*(?:\s[^<>]*)?\/?>/g },
  { kind: 'entity', re: /&nbsp;|&amp;|&lt;|&gt;/gi },
  { kind: 'url', re: /https?:\/\//gi },
  { kind: 'category', re: /\bCategory:/gi },
  { kind: 'latex-command', re: /\\[A-Za-z]+/g },
];

function findLatestZip(distDir) {
  if (!fs.existsSync(distDir)) return null;
  const names = fs
    .readdirSync(distDir)
    .filter((name) => name.endsWith('.zip'))
    .sort();
  let best = null;
  let bestMtime = -Infinity;
  for (const name of names) {
    const full = path.join(distDir, name);
    const stat = fs.statSync(full);
    if (stat.mtimeMs > bestMtime) {
      bestMtime = stat.mtimeMs;
      best = full;
    }
  }
  return best;
}

async function main() {
  const args = process.argv.slice(2);
  let zipPath;
  if (args[0] === '--zip') {
    zipPath = args[1];
  } else {
    zipPath = findLatestZip(path.join(repoRoot, 'out/dist'));
  }
  if (!zipPath || !fs.existsSync(zipPath)) {
    console.error('lint:leak: no built zip found (run npm run build:sample first)');
    process.exitCode = 1;
    return;
  }
  const result = await lintZip(zipPath, {
    patterns: SPJE3_LEAK_PATTERNS,
    allowedHref: (href) => href.startsWith('?query='),
  });
  if (result.totalOccurrences > 0) {
    console.error(`lint:leak: ${result.totalOccurrences} leaks in ${result.rows} rows:`);
    for (const hit of result.hits.slice(0, 20)) {
      console.error(`  ${hit.term}\t${hit.kind}\t${JSON.stringify(hit.match)}\t${hit.context}`);
    }
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`lint:leak: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
