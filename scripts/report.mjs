#!/usr/bin/env node
/**
 * `report` — rank quarantine/warning buckets by count with 3 sample words each.
 * Output budget: ≤ 40 lines.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_LINES = 40;

function readBucket(file) {
  const lines = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
  const samples = [];
  for (const line of lines.slice(0, 200)) {
    try {
      const record = JSON.parse(line);
      const word = typeof record.orth === 'string' && record.orth !== '' ? record.orth : null;
      if (word !== null && !samples.includes(word)) samples.push(word);
      if (samples.length >= 3) break;
    } catch { /* ignore malformed line */ }
  }
  return { count: lines.length, samples };
}

function main() {
  const rows = [];
  for (const [kind, dir] of [['hard', 'out/quarantine'], ['soft', 'out/warnings']]) {
    const abs = path.join(repoRoot, dir);
    if (!fs.existsSync(abs)) continue;
    for (const name of fs.readdirSync(abs).filter((n) => n.endsWith('.jsonl')).sort()) {
      const code = name.slice(0, -'.jsonl'.length);
      const { count, samples } = readBucket(path.join(abs, name));
      rows.push({ kind, code, count, samples });
    }
  }
  rows.sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));
  const lines = rows.map((r) => `${r.kind}\t${r.code}\t${r.count}\t${r.samples.join(', ')}`);
  if (lines.length === 0) { console.log('report: no buckets (run npm run build:sample first)'); return; }
  const kept = lines.slice(0, MAX_LINES - 1);
  for (const line of kept) console.log(line);
  if (lines.length > kept.length) console.log(`… ${lines.length - kept.length} more`);
}

main();
