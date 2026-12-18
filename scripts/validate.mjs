#!/usr/bin/env node
/**
 * Validate a built dictionary zip with Yomitan's own dictionary-validate
 * (`testDictionaryFiles('ajv', [zipPath])`). Ensures .cache/yomitan exists first.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const yomitanDir = path.join(repoRoot, '.cache/yomitan');
const validateEntryPath = path.join(yomitanDir, 'dev/dictionary-validate.js');

function yomitanExists() {
  return fs.existsSync(validateEntryPath);
}

function ensureYomitan() {
  if (yomitanExists()) return;
  const ensureScript = path.join(repoRoot, 'scripts/ensure-yomitan.mjs');
  execFileSync(process.execPath, [ensureScript], { stdio: 'inherit' });
}

/**
 * Run Yomitan's dictionary-validate over one zip path.
 * @param {string} zipPath
 * @returns {Promise<void>}
 */
export async function validateZip(zipPath) {
  ensureYomitan();
  const abs = path.resolve(zipPath);
  const { testDictionaryFiles } = await import(pathToFileURL(validateEntryPath).href);
  await testDictionaryFiles('ajv', [abs]);
}

async function main() {
  const zipPath = process.argv[2];
  if (zipPath === undefined) {
    console.error('Usage: validate <dictionary.zip>');
    process.exitCode = 1;
    return;
  }
  await validateZip(zipPath);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
