#!/usr/bin/env node
/**
 * `sample` — inspect one real SPJE3 entry's minimal raw HTML.
 *
 *   npm run sample -- --orth あいのこ
 *   npm run sample -- --code HEADING_UNEXPECTED --n 1
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputPath = path.join(repoRoot, 'input/PJE/PJE.html');

export const USAGE = [
  'usage: npm run sample -- --orth WORD [--n N] | --code CODE [--n N]',
  '  --orth WORD   print minimal raw entry HTML for idx:orth WORD',
  '  --code CODE   print sample quarantine snippets for a reason code',
  '  --n N         count (default 1)',
  '  --help        show this help',
].join('\n');

function parseArgs(argv) {
  const args = { orth: null, code: null, n: 1, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--orth') { args.orth = argv[i + 1] ?? null; i += 1; }
    else if (a === '--code') { args.code = argv[i + 1] ?? null; i += 1; }
    else if (a === '--n') { args.n = Number(argv[i + 1] ?? 1); i += 1; }
    else if (a === '--help' || a === '-h') args.help = true;
    else throw new Error(`unknown argument: ${a}`);
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { console.log(USAGE); return; }
  if (args.orth !== null) {
    const html = fs.readFileSync(inputPath, 'utf8');
    const escaped = args.orth.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`<idx:entry[^>]*>(?:(?!</idx:entry>)[\\s\\S])*?<idx:orth\\s+value=["']${escaped}["'][\\s\\S]*?</idx:entry>`, 'i');
    const match = re.exec(html);
    if (match === null) { console.error(`sample: no entry for orth ${args.orth}`); process.exitCode = 1; return; }
    const clipped = match[0].length > 4000 ? `${match[0].slice(0, 4000)}…` : match[0];
    console.log(clipped);
    return;
  }
  if (args.code !== null) {
    const file = path.join(repoRoot, 'out/quarantine', `${args.code}.jsonl`);
    if (!fs.existsSync(file)) { console.error(`sample: no quarantine bucket ${args.code}`); process.exitCode = 1; return; }
    const lines = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).slice(0, args.n);
    for (const line of lines) console.log(line);
    return;
  }
  console.error(USAGE);
  process.exitCode = 1;
}

main();
