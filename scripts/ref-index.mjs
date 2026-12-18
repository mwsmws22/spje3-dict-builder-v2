#!/usr/bin/env node
/**
 * Build `.cache/ref-index.json` from the Jitendex Yomitan zip.
 * Index shape: spelling -> distinct `[{ reading, rules }]`.
 * No HTTP server involved (D-007).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Uint8ArrayReader, TextWriter, ZipReader } from '@zip.js/zip.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultZipPath = path.join(repoRoot, 'input/Jitendex/jitendex-yomitan-2025-07-05.zip');
const defaultOutPath = path.join(repoRoot, '.cache/ref-index.json');
const TERM_BANK_RE = /(?:^|\/)term_bank_\d+\.json$/;

export async function buildRefIndex(options = {}) {
  const zipPath = options.zipPath ?? defaultZipPath;
  const outPath = options.outPath ?? defaultOutPath;
  if (!fs.existsSync(zipPath)) {
    throw new Error(`Jitendex zip not found: ${zipPath} (run npm run fetch)`);
  }

  const bytes = new Uint8Array(await fs.promises.readFile(zipPath));
  const zipReader = new ZipReader(new Uint8ArrayReader(bytes), { useWebWorkers: false });
  /** @type {Map<string, Map<string, { reading: string, rules: string[] }>>} */
  const bySpelling = new Map();
  let rows = 0;
  let banks = 0;

  try {
    const entries = await zipReader.getEntries();
    const bankEntries = entries
      .filter((entry) => !entry.directory && TERM_BANK_RE.test(entry.filename))
      .sort((a, b) => a.filename.localeCompare(b.filename));
    if (bankEntries.length === 0) {
      throw new Error(`no term_bank_N.json entries found in ${zipPath}`);
    }

    for (const entry of bankEntries) {
      if (!('getData' in entry)) throw new Error(`zip entry has no data: ${entry.filename}`);
      const text = await entry.getData(new TextWriter());
      const bank = JSON.parse(text);
      if (!Array.isArray(bank)) throw new Error(`term bank is not an array: ${entry.filename}`);
      banks += 1;
      for (let i = 0; i < bank.length; i += 1) {
        const row = bank[i];
        if (
          !Array.isArray(row) ||
          typeof row[0] !== 'string' ||
          typeof row[1] !== 'string' ||
          typeof row[3] !== 'string'
        ) {
          throw new Error(`bad term row in ${entry.filename}[${i}]`);
        }
        const term = row[0];
        const reading = row[1];
        const rules = row[3].split(' ').filter(Boolean);
        const definitionTags = (typeof row[2] === 'string' ? row[2] : '').replace(/\s+/g, ' ');
        if (definitionTags.includes('obsolete reading')) continue;
        const key = `${reading}\u0000${rules.join(' ')}`;
        let variants = bySpelling.get(term);
        if (variants === undefined) {
          variants = new Map();
          bySpelling.set(term, variants);
        }
        if (!variants.has(key)) variants.set(key, { reading, rules });
        rows += 1;
      }
    }
  } finally {
    await zipReader.close();
  }

  const output = {};
  let entriesTotal = 0;
  for (const term of [...bySpelling.keys()].sort()) {
    const variants = bySpelling.get(term);
    if (variants === undefined) continue;
    const list = [...variants.values()].sort(
      (a, b) =>
        a.reading.localeCompare(b.reading) || a.rules.join(' ').localeCompare(b.rules.join(' ')),
    );
    output[term] = list;
    entriesTotal += list.length;
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const tmpPath = `${outPath}.part`;
  const json = `${JSON.stringify(output)}\n`;
  try {
    fs.writeFileSync(tmpPath, json);
    fs.renameSync(tmpPath, outPath);
  } catch (error) {
    fs.rmSync(tmpPath, { force: true });
    throw error;
  }

  return {
    spellings: bySpelling.size,
    entries: entriesTotal,
    rows,
    banks,
    bytes: Buffer.byteLength(json),
    outPath,
  };
}

async function main() {
  const stats = await buildRefIndex();
  const rel = path.relative(repoRoot, stats.outPath);
  console.log(
    `ref-index: ${stats.spellings} spellings / ${stats.entries} entries from ${stats.rows} rows (${stats.banks} term banks) -> ${rel} (${stats.bytes} bytes)`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
