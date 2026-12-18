#!/usr/bin/env node
/**
 * `coverage:strict` — every rule id in `src/model/rules.ts` must be cited by a
 * non-legacy corpus case's meta.json `covers`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RULES } from '../src/model/rules.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const corpusDir = path.join(repoRoot, 'corpus');

function listCases() {
  if (!fs.existsSync(corpusDir)) return [];
  return fs
    .readdirSync(corpusDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'legacy')
    .map((entry) => entry.name)
    .sort();
}

function readCovers(slug) {
  const metaPath = path.join(corpusDir, slug, 'meta.json');
  const raw = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`corpus/${slug}/meta.json must be an object`);
  }
  const covers = raw.covers;
  if (!Array.isArray(covers)) {
    throw new Error(`corpus/${slug}/meta.json "covers" must be an array`);
  }
  return covers;
}

function main() {
  const cases = listCases();
  if (cases.length === 0) return;
  const cited = new Set();
  for (const slug of cases) {
    for (const id of readCovers(slug)) cited.add(id);
  }
  const uncovered = Object.keys(RULES).filter((id) => !cited.has(id));
  if (uncovered.length > 0) {
    console.error(`uncovered rules: ${uncovered.join(', ')}`);
    process.exitCode = 1;
  }
}

main();
