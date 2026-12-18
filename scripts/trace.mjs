#!/usr/bin/env node
/**
 * `trace:check` — mechanical Art. 12 traceability gate (ISS-019).
 *
 * Fails when:
 *   - a `fixed` issue / `done` feature lacks a non-empty `General rule` or
 *     `Regression` field, or `Regression` names no existing frozen corpus case
 *     (`corpus/<slug>/expected.entry.json`) and no existing test file + test
 *     name (`tests/<file>.test.ts` plus a quoted test title present in the file);
 *   - a cited corpus slug / test path / test title does not exist;
 *   - any `corpus/<slug>/meta.json` has empty or invalid `covers`, no ticket
 *     ref (`issues` / `features`), or references a missing ticket doc;
 *   - a ticket doc's `Status:` line disagrees with its `INDEX.md` row.
 *
 * The function is exported so `tests/trace.test.ts` can exercise each failure
 * mode on temp fixtures. Output budget: one PASS line or the first errors.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { RULES } from '../src/model/rules.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RULE_IDS = new Set(Object.keys(RULES));
const ISSUE_FILE_RE = /^ISS-\d{3}\.md$/;
const FEATURE_FILE_RE = /^FEAT-\d{3}[A-Z]?\.md$/;
const ISSUE_ID_RE = /^ISS-\d{3}$/;
const FEATURE_ID_RE = /^FEAT-\d{3}[A-Z]?$/;
const MAX_ERROR_LINES = 39;

function readText(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function listDocIds(dir, fileRe) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => fileRe.test(name))
    .map((name) => name.replace(/\.md$/, ''))
    .sort();
}

function parseIndex(indexPath, errors) {
  const statuses = new Map();
  if (!fs.existsSync(indexPath)) {
    errors.push(`missing index: ${path.relative(repoRoot, indexPath)}`);
    return statuses;
  }
  for (const line of readText(indexPath).split('\n')) {
    if (!line.startsWith('|')) continue;
    const cells = line.split('|').map((cell) => cell.trim());
    if (cells.length < 4) continue;
    const id = cells[1];
    if (!ISSUE_ID_RE.test(id) && !FEATURE_ID_RE.test(id)) continue;
    statuses.set(id, cells[3]);
  }
  return statuses;
}

function fieldBlock(text, label) {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => new RegExp(`^- ${label}\\b`).test(line));
  if (start === -1) return null;
  const out = [];
  for (let i = start; i < lines.length; i += 1) {
    if (i > start && /^- /.test(lines[i])) break;
    if (i > start && /^## /.test(lines[i])) break;
    out.push(lines[i]);
  }
  return out.join('\n');
}

function fieldContent(block, label) {
  const line = block.split('\n')[0];
  const match = new RegExp(`^- ${label}[^:]*:\\s*(.*)$`).exec(line);
  const rest = block.split('\n').slice(1).join('\n').trim();
  const first = match === null ? '' : match[1].trim();
  return `${first}\n${rest}`.trim();
}

function checkRegressionGuards(block, root, label, errors) {
  let validCases = 0;
  let validTests = 0;
  const caseRe = /corpus\/([A-Za-z0-9][A-Za-z0-9._-]*)/g;
  for (const match of block.matchAll(caseRe)) {
    const slug = match[1];
    const dir = path.join(root, 'corpus', slug);
    if (!fs.existsSync(dir)) {
      errors.push(`${label}: cited corpus case missing: corpus/${slug}`);
      continue;
    }
    if (!fs.existsSync(path.join(dir, 'expected.entry.json'))) {
      errors.push(`${label}: cited corpus case not frozen: corpus/${slug}`);
      continue;
    }
    validCases += 1;
  }

  const tokenRe = /(tests\/[A-Za-z0-9._/-]+\.test\.(?:ts|mjs))|"([^"]+)"/g;
  const testNames = new Map();
  let current = null;
  for (const match of block.matchAll(tokenRe)) {
    if (match[1] !== undefined) {
      current = match[1];
      if (!testNames.has(current)) testNames.set(current, []);
    } else if (match[2] !== undefined && current !== null) {
      testNames.get(current).push(match[2]);
    }
  }
  for (const [rel, names] of testNames) {
    const filePath = path.join(root, rel);
    if (!fs.existsSync(filePath)) {
      errors.push(`${label}: cited test file missing: ${rel}`);
      continue;
    }
    if (names.length === 0) {
      errors.push(`${label}: cited test file has no named test: ${rel}`);
      continue;
    }
    const content = readText(filePath);
    for (const name of names) {
      if (!content.includes(name)) {
        errors.push(`${label}: cited test name not found in ${rel}: "${name}"`);
      } else {
        validTests += 1;
      }
    }
  }
  if (validCases + validTests === 0) {
    errors.push(`${label}: Regression names no existing frozen case or named test`);
  }
  return { validCases, validTests };
}

function checkTickets(root, kind, dirName, indexName, fileRe, idRe, doneStatus, errors) {
  const dir = path.join(root, 'docs', dirName);
  const ids = listDocIds(dir, fileRe);
  const indexStatuses = parseIndex(path.join(dir, indexName), errors);
  const summary = { tickets: ids.length, done: 0, cases: 0, tests: 0 };
  for (const id of indexStatuses.keys()) {
    if (!ids.includes(id)) errors.push(`${id}: ${dirName}/${indexName} row has no ticket doc`);
  }
  for (const id of ids) {
    const filePath = path.join(dir, `${id}.md`);
    const text = readText(filePath);
    const statusMatch = /^- Status:\s*(\S+)/m.exec(text);
    if (statusMatch === null) {
      errors.push(`${id}: missing Status line`);
      continue;
    }
    const status = statusMatch[1];
    const indexStatus = indexStatuses.get(id);
    if (indexStatus === undefined) {
      errors.push(`${id}: missing row in docs/${dirName}/${indexName}`);
    } else if (indexStatus !== status) {
      errors.push(`${id}: Status line "${status}" disagrees with INDEX "${indexStatus}"`);
    }
    if (status !== doneStatus) continue;
    summary.done += 1;
    const generalBlock = fieldBlock(text, 'General rule');
    if (generalBlock === null || fieldContent(generalBlock, 'General rule') === '') {
      errors.push(`${id}: ${doneStatus} ticket lacks a non-empty General rule field`);
    }
    const regressionBlock = fieldBlock(text, 'Regression');
    if (regressionBlock === null || fieldContent(regressionBlock, 'Regression') === '') {
      errors.push(`${id}: ${doneStatus} ticket lacks a non-empty Regression field`);
      continue;
    }
    const guards = checkRegressionGuards(regressionBlock, root, id, errors);
    summary.cases += guards.validCases;
    summary.tests += guards.validTests;
  }
  return summary;
}

function checkCorpus(root, errors) {
  const corpusDir = path.join(root, 'corpus');
  const dirs = fs.existsSync(corpusDir)
    ? fs
        .readdirSync(corpusDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && entry.name !== 'legacy')
        .map((entry) => entry.name)
        .sort()
    : [];
  for (const slug of dirs) {
    const metaPath = path.join(corpusDir, slug, 'meta.json');
    if (!fs.existsSync(metaPath)) {
      errors.push(`corpus/${slug}: missing meta.json`);
      continue;
    }
    let meta;
    try {
      meta = JSON.parse(readText(metaPath));
    } catch (error) {
      errors.push(`corpus/${slug}: invalid meta.json (${error instanceof Error ? error.message : String(error)})`);
      continue;
    }
    if (meta === null || typeof meta !== 'object' || Array.isArray(meta)) {
      errors.push(`corpus/${slug}: meta.json must be an object`);
      continue;
    }
    const covers = meta.covers;
    if (!Array.isArray(covers) || covers.length === 0) {
      errors.push(`corpus/${slug}: meta.json covers must be a non-empty array`);
    } else {
      for (const id of covers) {
        if (typeof id !== 'string') {
          errors.push(`corpus/${slug}: covers must contain rule-id strings`);
        } else if (!RULE_IDS.has(id)) {
          errors.push(`corpus/${slug}: unknown cover rule id "${id}"`);
        }
      }
    }
    const issues = Array.isArray(meta.issues) ? meta.issues : [];
    const features = Array.isArray(meta.features) ? meta.features : [];
    if (meta.issues !== undefined && !Array.isArray(meta.issues)) {
      errors.push(`corpus/${slug}: meta.json issues must be an array`);
    }
    if (meta.features !== undefined && !Array.isArray(meta.features)) {
      errors.push(`corpus/${slug}: meta.json features must be an array`);
    }
    if (issues.length === 0 && features.length === 0) {
      errors.push(`corpus/${slug}: meta.json has no ticket ref (issues/features)`);
    }
    for (const id of issues) {
      if (typeof id !== 'string' || !ISSUE_ID_RE.test(id)) {
        errors.push(`corpus/${slug}: invalid issue ref ${JSON.stringify(id)}`);
      } else if (!fs.existsSync(path.join(root, 'docs', 'issues', `${id}.md`))) {
        errors.push(`corpus/${slug}: issue ref ${id} has no docs/issues/${id}.md`);
      }
    }
    for (const id of features) {
      if (typeof id !== 'string' || !FEATURE_ID_RE.test(id)) {
        errors.push(`corpus/${slug}: invalid feature ref ${JSON.stringify(id)}`);
      } else if (!fs.existsSync(path.join(root, 'docs', 'features', `${id}.md`))) {
        errors.push(`corpus/${slug}: feature ref ${id} has no docs/features/${id}.md`);
      }
    }
  }
  return dirs.length;
}

/** Run the full traceability check against `root` (defaults to this repo). */
export function checkTrace(root = repoRoot) {
  const errors = [];
  const issues = checkTickets(root, 'issue', 'issues', 'INDEX.md', ISSUE_FILE_RE, ISSUE_ID_RE, 'fixed', errors);
  const features = checkTickets(
    root,
    'feature',
    'features',
    'INDEX.md',
    FEATURE_FILE_RE,
    FEATURE_ID_RE,
    'done',
    errors,
  );
  const cases = checkCorpus(root, errors);
  return {
    ok: errors.length === 0,
    errors,
    summary: {
      issues: issues.tickets,
      fixed: issues.done,
      features: features.tickets,
      done: features.done,
      cases,
    },
  };
}

function main() {
  const result = checkTrace();
  if (result.ok) {
    console.log(
      `trace: PASS (${result.summary.issues} issues, ${result.summary.features} features, ${result.summary.cases} corpus cases)`,
    );
    return;
  }
  console.error(`trace: FAIL (${result.errors.length} error(s))`);
  for (const line of result.errors.slice(0, MAX_ERROR_LINES)) console.error(`  ${line}`);
  if (result.errors.length > MAX_ERROR_LINES) {
    console.error(`  … ${result.errors.length - MAX_ERROR_LINES} more`);
  }
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
