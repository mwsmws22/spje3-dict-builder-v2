#!/usr/bin/env node
/**
 * `corpus:*` harness — add / diff / freeze active corpus fixtures.
 *
 *   npm run corpus:add -- <slug> --orth W --covers R-… (--issue ISS-NNN | --feature FEAT-NNN)…
 *   npm run corpus:add -- <slug> --from-legacy OLD --covers R-… (--issue …|--feature …)…
 *   npm run corpus:diff [-- <slug>…]
 *   npm run corpus:freeze -- <slug>…
 *
 * `add` writes `corpus/<slug>/input.html` + `meta.json` and never writes
 * `expected.*`. `diff` runs live output (needs `.cache/ref-index.json`).
 * `freeze` writes live over expected (checker-only; guard:expected enforces the
 * `freeze(corpus):` commit title).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normaliseJson, normaliseRender, unifiedDiff } from '@mwsmws22/yomitan-dict-common';
import { RULES } from '../src/model/rules.ts';
import { ReasonCode } from '../src/model/errors.ts';
import {
  computeLive,
  serialiseEntryJson,
  serialiseRenderText,
  serialiseRowsJson,
} from '../src/corpus/pipeline.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const corpusDir = path.join(repoRoot, 'corpus');
const legacyDir = path.join(corpusDir, 'legacy');
const inputPath = path.join(repoRoot, 'input/PJE/PJE.html');
const SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const RULE_IDS = new Set(Object.keys(RULES));
const REASON_CODES = new Set(Object.values(ReasonCode));
const TICKET_IDS = { issues: /^ISS-\d{3}$/, features: /^FEAT-\d{3}$/ };

export const USAGE = [
  'usage:',
  '  npm run corpus:add -- <slug> --orth W --covers R-…[,R-…] (--issue ISS-NNN | --feature FEAT-NNN)…',
  '  npm run corpus:add -- <slug> --from-legacy OLD --covers R-…[,R-…] (--issue … | --feature …)…',
  '  npm run corpus:diff [-- <slug>…]',
  '  npm run corpus:freeze -- <slug>…',
].join('\n');

function assertSlug(slug) {
  if (typeof slug !== 'string' || !SLUG_RE.test(slug)) {
    throw new Error(`invalid slug: ${JSON.stringify(slug)}`);
  }
}

function caseDir(slug) {
  return path.join(corpusDir, slug);
}

function listCaseSlugs() {
  if (!fs.existsSync(corpusDir)) return [];
  return fs
    .readdirSync(corpusDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'legacy')
    .map((entry) => entry.name)
    .sort();
}

function parseAddArgs(argv) {
  const args = { slug: null, orth: null, fromLegacy: null, headingContains: null, covers: [], issues: [], features: [], expectsNoEntry: null, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--orth') { args.orth = argv[i + 1] ?? null; i += 1; }
    else if (a === '--from-legacy') { args.fromLegacy = argv[i + 1] ?? null; i += 1; }
    else if (a === '--heading-contains') { args.headingContains = argv[i + 1] ?? null; i += 1; }
    else if (a === '--covers') { args.covers = (argv[i + 1] ?? '').split(',').filter(Boolean); i += 1; }
    else if (a === '--issue') { args.issues.push(argv[i + 1] ?? ''); i += 1; }
    else if (a === '--feature') { args.features.push(argv[i + 1] ?? ''); i += 1; }
    else if (a === '--expects-no-entry') { args.expectsNoEntry = argv[i + 1] ?? null; i += 1; }
    else if (args.slug === null) args.slug = a;
    else throw new Error(`unknown argument: ${a}`);
  }
  return args;
}

function extractEntryByOrth(orth, headingContains) {
  const html = fs.readFileSync(inputPath, 'utf8');
  const re = /<idx:entry\b[\s\S]*?<\/idx:entry>/gi;
  for (const match of html.matchAll(re)) {
    const chunk = match[0];
    const orthHit = chunk.includes(`value="${orth}"`) || chunk.includes(`value='${orth}'`);
    if (!orthHit) continue;
    if (headingContains !== null && !chunk.includes(headingContains)) continue;
    return chunk;
  }
  throw new Error(`no entry with idx:orth ${orth} in ${inputPath}`);
}

function wrapEntryHtml(entryHtml) {
  return `<!--suppress ALL -->
<html>
<head>
<meta http-equiv="content-type" content="text/html; charset=utf-8" />
</head>
<body>
<mbp:frameset>
${entryHtml}
</mbp:frameset>
</body>
</html>
`;
}

function addCase(argv) {
  const args = parseAddArgs(argv);
  if (args.help) { console.log(USAGE); return; }
  assertSlug(args.slug);
  if (args.covers.length === 0) throw new Error('--covers is required');
  for (const id of args.covers) if (!RULE_IDS.has(id)) throw new Error(`unknown rule id: ${id}`);
  if (args.issues.length === 0 && args.features.length === 0) {
    throw new Error('at least one --issue or --feature is required (Constitution Art. 12)');
  }
  for (const id of args.issues) if (!TICKET_IDS.issues.test(id)) throw new Error(`bad issue id: ${id}`);
  for (const id of args.features) if (!TICKET_IDS.features.test(id)) throw new Error(`bad feature id: ${id}`);
  if (args.expectsNoEntry !== null && !REASON_CODES.has(args.expectsNoEntry)) {
    throw new Error(`unknown reason code: ${args.expectsNoEntry}`);
  }

  let html;
  let orth = args.orth;
  if (args.fromLegacy !== null) {
    const legacyMeta = path.join(legacyDir, args.fromLegacy, 'meta.json');
    const legacyInput = path.join(legacyDir, args.fromLegacy, 'input.html');
    if (!fs.existsSync(legacyInput)) throw new Error(`no legacy case ${args.fromLegacy}`);
    html = fs.readFileSync(legacyInput, 'utf8');
    if (orth === null && fs.existsSync(legacyMeta)) {
      const meta = JSON.parse(fs.readFileSync(legacyMeta, 'utf8'));
      orth = typeof meta.orth === 'string' ? meta.orth : null;
    }
  } else {
    if (orth === null) throw new Error('--orth or --from-legacy is required');
    html = wrapEntryHtml(extractEntryByOrth(orth, args.headingContains));
  }
  if (orth === null) throw new Error('could not determine orth');

  const dir = caseDir(args.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'input.html'), html, 'utf8');
  const meta = {
    orth,
    covers: args.covers,
    issues: args.issues,
    features: args.features,
    ...(args.expectsNoEntry === null ? {} : { expectsNoEntry: args.expectsNoEntry }),
  };
  fs.writeFileSync(path.join(dir, 'meta.json'), `${JSON.stringify(meta, null, 2)}\n`, 'utf8');
  console.log(`corpus:add ${args.slug}: input.html + meta.json (no expecteds written)`);
}

function readExpectedNoEntry(slug) {
  const metaPath = path.join(caseDir(slug), 'meta.json');
  if (!fs.existsSync(metaPath)) return null;
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const value = meta.expectsNoEntry;
  if (value === undefined) return null;
  if (typeof value !== 'string' || !REASON_CODES.has(value)) {
    throw new Error(`corpus/${slug}/meta.json expectsNoEntry must be a ReasonCode`);
  }
  return value;
}

function expectedText(live, slug) {
  const expectedNoEntry = readExpectedNoEntry(slug);
  if (live.status === 'no-entry') {
    return {
      noEntry: live.code,
      artifacts: { 'expected.entry.json': `${JSON.stringify({ noEntry: live.code }, null, 2)}\n` },
    };
  }
  if (expectedNoEntry !== null) {
    throw new Error(`corpus/${slug}: meta expectsNoEntry=${expectedNoEntry} but parse produced entries`);
  }
  const { output } = live;
  return {
    noEntry: null,
    artifacts: {
      'expected.entry.json': serialiseEntryJson(output.entries),
      'expected.rows.json': serialiseRowsJson(output.rows),
      'expected.render.html': serialiseRenderText(output.render),
    },
  };
}

async function diffCase(slug) {
  const dir = caseDir(slug);
  if (!fs.existsSync(dir)) throw new Error(`no corpus case ${slug}`);
  const live = await computeLive(slug);
  const { artifacts } = expectedText(live, slug);
  const parts = [];
  let failed = false;
  let pending = false;
  for (const [file, liveText] of Object.entries(artifacts)) {
    const expectedPath = path.join(dir, file);
    if (!fs.existsSync(expectedPath)) { pending = true; parts.push(`${file.split('.')[1]}:pending`); continue; }
    const expected = fs.readFileSync(expectedPath, 'utf8');
    const normLive = file.endsWith('.html') ? normaliseRender(liveText) : normaliseJson(liveText);
    const normExpected = file.endsWith('.html') ? normaliseRender(expected) : normaliseJson(expected);
    if (normLive === normExpected) { parts.push(`${file.split('.')[1]}:ok`); continue; }
    failed = true;
    const diff = unifiedDiff(slug, normExpected, normLive);
    parts.push(`${file.split('.')[1]}:DIFF`);
    const diffLines = diff.diff.split('\n').slice(0, 12);
    for (const line of diffLines) console.log(`    ${line}`);
  }
  // stale expected files not produced by live
  for (const file of ['expected.rows.json', 'expected.render.html']) {
    if (!(file in artifacts) && fs.existsSync(path.join(dir, file))) {
      failed = true;
      parts.push(`${file.split('.')[1]}:stale`);
    }
  }
  return { slug, failed, pending, line: `${slug}: ${parts.join(' ')}` };
}

async function diffCases(argv) {
  if (argv.includes('--help')) { console.log(USAGE); return; }
  const slugs = argv.filter((a) => !a.startsWith('--'));
  const targets = slugs.length > 0 ? slugs : listCaseSlugs();
  if (targets.length === 0) { console.log('corpus:diff: no active cases'); return; }
  let failed = false;
  let pending = 0;
  for (const slug of targets) {
    const result = await diffCase(slug);
    console.log(result.line);
    if (result.failed) failed = true;
    if (result.pending) pending += 1;
  }
  console.log(`corpus:diff: ${targets.length} case(s), ${pending} pending, ${failed ? 'FAIL' : 'PASS'}`);
  if (failed) process.exitCode = 1;
}

async function freezeCases(argv) {
  const slugs = argv.filter((a) => a !== '--help');
  if (slugs.length === 0) { console.error(USAGE); process.exitCode = 1; return; }
  for (const slug of slugs) {
    assertSlug(slug);
    const dir = caseDir(slug);
    if (!fs.existsSync(dir)) throw new Error(`no corpus case ${slug}`);
    const live = await computeLive(slug);
    const { artifacts } = expectedText(live, slug);
    for (const [file, text] of Object.entries(artifacts)) {
      fs.writeFileSync(path.join(dir, file), text, 'utf8');
    }
    for (const file of ['expected.rows.json', 'expected.render.html']) {
      if (!(file in artifacts)) fs.rmSync(path.join(dir, file), { force: true });
    }
    console.log(`corpus:freeze ${slug}: ${Object.keys(artifacts).join(', ')}`);
  }
}

const [command, ...rest] = process.argv.slice(2);
if (command === 'add') addCase(rest);
else if (command === 'diff') await diffCases(rest);
else if (command === 'freeze') await freezeCases(rest);
else { console.log(USAGE); process.exitCode = 1; }
