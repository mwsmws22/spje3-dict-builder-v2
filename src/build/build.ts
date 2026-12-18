/**
 * Build pipeline: source HTML → Entry[] → term rows → Yomitan zip.
 *
 * The pipeline is the same path `src/corpus/pipeline.ts` uses per corpus case:
 * `parseSource` (quarantine per ParseError) → `entryToRow` (ref-index rules) →
 * `Dictionary` (vendored lib from @mwsmws22/yomitan-dict-common) export.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  Dictionary,
  TermEntry,
  type DictionaryIndexType,
  type StructuredContentNode,
  type TermInformation,
} from '@mwsmws22/yomitan-dict-common';
import { DEINFLECTION_OVERRIDES, DICTIONARY_TITLE, paths } from '../config.js';
import type { Entry } from '../model/dictTypes.js';
import { ReasonCode, type QuarantineRecord } from '../model/errors.js';
import { EntrySchema } from '../model/entry.zod.js';
import { serialiseEntryValue } from '../model/serialize.js';
import { deinflectRulesFor, loadRefIndex, type RefIndex } from '../ref/jitendex.js';
import { entryToStructuredContent } from '../render/sc.js';
import { parseSource, type ParseSourceSummary } from '../source/load.js';

export function buildDictionaryIndex(gitShortSha: string): DictionaryIndexType {
  return {
    title: DICTIONARY_TITLE,
    revision: `spje3-v2.${gitShortSha}`,
    sequenced: true,
    format: 3,
    author: 'mwsmws22',
    attribution:
      'Shogakukan Progressive Japanese-English Dictionary 3rd ed. (SPJE3) — personal dictionary build',
    url: 'https://github.com/mwsmws22/spje3-dict-builder-v2',
    description: 'プログレッシブ和英中辞典 第3版から構築した和英辞典（個人利用）',
    sourceLanguage: 'ja',
    targetLanguage: 'en',
  };
}

export function zipFileName(revision: string): `${string}.zip` {
  return `${revision}.zip`;
}

export function structuredContentDefinition(entry: Entry): StructuredContentNode {
  return entryToStructuredContent(entry);
}

export interface RowWarning {
  code: ReasonCode;
  message: string;
}

export interface RowBuildResult {
  row: TermInformation;
  warnings: RowWarning[];
}

/** One Entry → one Yomitan term row (+ ref-index warnings). */
export function entryToRow(
  entry: Entry,
  refIndex: RefIndex,
  overrides: ReadonlyMap<string, string> = DEINFLECTION_OVERRIDES,
): RowBuildResult {
  const rules = deinflectRulesFor(refIndex, entry.term, entry.reading, overrides);
  const termEntry = new TermEntry(entry.term).setReading(entry.reading);
  termEntry.setDeinflectors(rules.rules);
  termEntry.addDetailedDefinition({
    type: 'structured-content',
    content: structuredContentDefinition(entry),
  });
  return {
    row: termEntry.build(),
    warnings: rules.warnings.map((w) => ({ code: w.code, message: w.message })),
  };
}

/** Validate one Entry against the serialised gold Zod schema. */
export function validateEntry(entry: Entry): void {
  EntrySchema.parse(serialiseEntryValue(entry));
}

export interface BuildOptions {
  inputPath: string;
  outDir: string;
  distDir: string;
  stylesPath: string;
  gitShortSha: string;
  limit?: number;
  filters?: readonly string[] | null;
  refIndexPath?: string;
  logger?: (line: string) => void;
}

export interface BuildStats {
  revision: string;
  scanned: number;
  totalChunks: number;
  appendixStopped: boolean;
  entries: number;
  rows: number;
  quarantine: number;
  warnings: number;
  byCode: Record<string, number>;
}

function writeBucketFile(dir: string, code: string, records: readonly unknown[]): void {
  if (records.length === 0) return;
  fs.mkdirSync(dir, { recursive: true });
  const lines = records.map((record) => JSON.stringify(record));
  fs.writeFileSync(path.join(dir, `${code}.jsonl`), `${lines.join('\n')}\n`, 'utf8');
}

function groupByCode<T extends { code: string }>(items: readonly T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const list = map.get(item.code);
    if (list === undefined) map.set(item.code, [item]);
    else list.push(item);
  }
  return map;
}

export async function runBuild(options: BuildOptions): Promise<BuildStats> {
  const log = options.logger ?? (() => undefined);
  const html = fs.readFileSync(options.inputPath, 'utf8');

  const summary: ParseSourceSummary = parseSource({
    html,
    filters: options.filters ?? null,
    limit: options.limit ?? null,
    stopAtAppendix: true,
    onProgress: (scanned, total) => log(`parse: ${scanned}/${total}`),
  });
  log(
    `parsed: ${summary.entries.length} entries from ${summary.scanned}/${summary.totalChunks} chunks` +
      (summary.appendixStopped ? ' (stopped at appendix)' : ''),
  );

  const refIndex = loadRefIndex(options.refIndexPath ?? paths.refIndex);

  const index = buildDictionaryIndex(options.gitShortSha);
  const dict = new Dictionary({ fileName: zipFileName(index.revision) });

  const quarantine: QuarantineRecord[] = [...summary.quarantine];
  const warnings: { code: ReasonCode; orth: string; message: string }[] = summary.warnings.map(
    (w) => ({ code: w.code, orth: w.orth, message: w.message }),
  );

  let rows = 0;
  for (const entry of summary.entries) {
    validateEntry(entry);
    const built = entryToRow(entry, refIndex);
    await dict.addTerm(built.row);
    rows += 1;
    for (const warning of built.warnings) {
      warnings.push({ code: warning.code, orth: entry.term, message: warning.message });
    }
  }

  fs.mkdirSync(options.distDir, { recursive: true });
  await dict.addFile(options.stylesPath, 'styles.css');
  await dict.setIndex(index, options.distDir, 'index.json');
  await dict.export(options.distDir);
  const zipPath = path.join(options.distDir, zipFileName(index.revision));

  // --- quarantine / warnings / stats ----------------------------------------
  const quarantineDir = path.join(options.outDir, 'quarantine');
  const warningsDir = path.join(options.outDir, 'warnings');
  fs.rmSync(quarantineDir, { recursive: true, force: true });
  fs.rmSync(warningsDir, { recursive: true, force: true });
  for (const [code, records] of groupByCode(quarantine)) writeBucketFile(quarantineDir, code, records);
  for (const [code, records] of groupByCode(warnings)) writeBucketFile(warningsDir, code, records);

  const byCode: Record<string, number> = {};
  for (const record of quarantine) byCode[record.code] = (byCode[record.code] ?? 0) + 1;
  for (const warning of warnings) byCode[warning.code] = (byCode[warning.code] ?? 0) + 1;

  const stats: BuildStats = {
    revision: index.revision,
    scanned: summary.scanned,
    totalChunks: summary.totalChunks,
    appendixStopped: summary.appendixStopped,
    entries: summary.entries.length,
    rows,
    quarantine: quarantine.length,
    warnings: warnings.length,
    byCode,
  };
  fs.mkdirSync(options.outDir, { recursive: true });
  fs.writeFileSync(paths.statsPath, `${JSON.stringify(stats, null, 2)}\n`, 'utf8');

  log(`build: ${index.revision} -> ${zipPath}`);
  log(`entries: ${stats.entries}  rows: ${stats.rows}`);
  log(`quarantine: ${stats.quarantine} across ${groupByCode(quarantine).size} codes`);
  log(`warnings: ${stats.warnings} across ${groupByCode(warnings).size} codes`);
  return stats;
}
