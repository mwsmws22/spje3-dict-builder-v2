#!/usr/bin/env node
/**
 * `fetch` — verify the local input files exist and the Jitendex reference zip
 * matches input/SOURCES.json. SPJE3 HTML is copyrighted and never downloaded or
 * committed; copy it locally (see input/SOURCES.json).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcesPath = path.join(repoRoot, 'input/SOURCES.json');

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function main() {
  const sources = JSON.parse(fs.readFileSync(sourcesPath, 'utf8'));
  const missing = [];
  const bad = [];
  for (const [rel, info] of Object.entries(sources.inputs)) {
    const abs = path.join(repoRoot, rel);
    if (!fs.existsSync(abs)) {
      missing.push(rel);
      continue;
    }
    if (typeof info.sha256 === 'string' && info.sha256 !== 'PLACEHOLDER') {
      const actual = sha256(abs);
      if (actual !== info.sha256) bad.push(`${rel}: sha256 ${actual} != ${info.sha256}`);
    }
  }
  if (missing.length > 0) {
    console.error(`fetch: missing local inputs: ${missing.join(', ')}`);
    process.exitCode = 1;
  }
  for (const line of bad) console.error(`fetch: ${line}`);
  if (bad.length > 0) process.exitCode = 1;
  if (missing.length === 0 && bad.length === 0) {
    console.log(`fetch: ${Object.keys(sources.inputs).length} local inputs verified (never committed)`);
  }
}

main();
