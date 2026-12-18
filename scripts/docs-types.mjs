#!/usr/bin/env node
/**
 * `docs:types` — regenerate `docs/TYPES.md` from `src/model/rules.ts`.
 * Output budget: 1 line.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RULES } from '../src/model/rules.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(repoRoot, 'docs/TYPES.md');

const ids = Object.keys(RULES);
const rows = ids.map((id) => `| ${id} | ${RULES[id]} |`).join('\n');

const content = [
  '# TYPES.md — generated rule table',
  '',
  'Do not edit by hand. Regenerate with `npm run docs:types`.',
  '',
  '| rule id | description |',
  '| --- | --- |',
  rows,
  '',
].join('\n');

fs.writeFileSync(outPath, content);
console.log(`wrote docs/TYPES.md (${ids.length} rules)`);
