/**
 * Source HTML loader: extract `<mbp:frameset>`, split entries on `<hr>`,
 * normalise self-closing filepos anchors, apply filters/limit, and parse each
 * entry into the gold `Entry` tree. Per-entry `ParseError`s are quarantined
 * with a typed reason code (never thrown away silently).
 */
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import type { Entry } from '../model/dictTypes.js';
import {
  ParseError,
  ReasonCode,
  type ParseWarning,
  type QuarantineRecord,
} from '../model/errors.js';
import { parseEntry } from '../parse/entry.js';
import { replaceImageKanji } from '../parse/imageKanji.js';
import { applyEntryRepairs } from '../parse/repairs.js';
import { isPjeAppendixStart } from '../parse/bounds.js';
import { elementsByTag } from '../parse/dom.js';

const FRAMESET_RE = /<mbp:frameset>([\s\S]*?)<\/mbp:frameset>/i;

/** Split a full frameset document or bare fragment into raw entry HTML chunks. */
export function splitSourceHtml(html: string): string[] {
  const match = FRAMESET_RE.exec(html);
  const payload = match?.[1] ?? html;
  const chunks = payload
    .split(/<hr\s*\/?>/i)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk !== '');
  if (chunks.length === 0) throw new Error('No dictionary entries found in source HTML');
  return chunks.map((entry) =>
    entry.replaceAll(/<a id="filepos\d+" \/>/g, (noMatch) => noMatch.replace(' />', '></a>')),
  );
}

function filterChunks(chunks: readonly string[], filters: readonly string[]): string[] {
  const filtered = chunks.filter((entry) =>
    filters.some((value) => new RegExp(`<idx:orth\\s+value=["']${value}["']`, 'i').test(entry)),
  );
  if (filtered.length === 0) throw new Error(`No entries found for filter: ${filters.join(', ')}`);
  return filtered;
}

function extractOrth(div: Element): string {
  const orthEl = elementsByTag(div, 'idx:orth')[0];
  if (orthEl === undefined) {
    throw new ParseError(ReasonCode.HEADING_UNEXPECTED, 'entry has no idx:orth');
  }
  const value = orthEl.getAttribute('value');
  if (value === null || value.trim() === '') {
    throw new ParseError(ReasonCode.HEADING_UNEXPECTED, 'idx:orth missing value');
  }
  return value;
}

function readOrthOrUnknown(div: Element): string {
  const orthEl = elementsByTag(div, 'idx:orth')[0];
  if (orthEl === undefined) return '<unknown>';
  const value = orthEl.getAttribute('value');
  return value === null || value === '' ? '<unknown>' : value;
}

function clipSnippet(html: string): string {
  return html.replace(/\s+/g, ' ').trim().slice(0, 240);
}

export type EntryOutcome =
  | { status: 'parsed'; orth: string; entries: Entry[]; warnings: ParseWarning[] }
  | { status: 'quarantined'; record: QuarantineRecord }
  | { status: 'appendix' };

/** Parse one raw entry HTML chunk in the given document. */
export function parseEntryHtml(html: string, document: Document): EntryOutcome {
  const div = document.createElement('div');
  div.innerHTML = html.trim();

  if (isPjeAppendixStart(div)) return { status: 'appendix' };

  try {
    const orth = extractOrth(div);
    replaceImageKanji(div);
    applyEntryRepairs(div);
    const result = parseEntry(div, orth);
    return { status: 'parsed', orth, entries: result.entries, warnings: result.warnings };
  } catch (error) {
    if (error instanceof ParseError) {
      return {
        status: 'quarantined',
        record: {
          code: error.code,
          orth: readOrthOrUnknown(div),
          message: error.message,
          snippet: clipSnippet(html),
        },
      };
    }
    throw error;
  }
}

export interface ParseSourceOptions {
  html: string;
  filters?: readonly string[] | null;
  limit?: number | null;
  /** Stop at the appendix boundary (default true). */
  stopAtAppendix?: boolean;
  onProgress?: (scanned: number, total: number) => void;
}

export interface ParseSourceSummary {
  entries: Entry[];
  warnings: { orth: string; code: ReasonCode; message: string }[];
  quarantine: QuarantineRecord[];
  appendixStopped: boolean;
  totalChunks: number;
  scanned: number;
}

export function parseSource(options: ParseSourceOptions): ParseSourceSummary {
  const allChunks = splitSourceHtml(options.html);
  const filtered =
    options.filters !== undefined && options.filters !== null
      ? filterChunks(allChunks, options.filters)
      : allChunks;
  const limited =
    options.limit !== undefined && options.limit !== null
      ? filtered.slice(0, options.limit)
      : filtered;

  const dom = new JSDOM();
  const document = dom.window.document;

  const summary: ParseSourceSummary = {
    entries: [],
    warnings: [],
    quarantine: [],
    appendixStopped: false,
    totalChunks: limited.length,
    scanned: 0,
  };

  for (const html of limited) {
    summary.scanned += 1;
    const outcome = parseEntryHtml(html, document);
    if (outcome.status === 'appendix') {
      summary.appendixStopped = true;
      summary.scanned -= 1;
      break;
    }
    if (outcome.status === 'quarantined') {
      summary.quarantine.push(outcome.record);
    } else {
      summary.entries.push(...outcome.entries);
      for (const warning of outcome.warnings) {
        summary.warnings.push({ orth: outcome.orth, ...warning });
      }
    }
    if (options.onProgress !== undefined && summary.scanned % 1000 === 0) {
      options.onProgress(summary.scanned, limited.length);
    }
  }

  return summary;
}

/** Parse one corpus fixture HTML snippet (full frameset or bare fragment). */
export function parseCorpusHtml(html: string): ParseSourceSummary {
  return parseSource({ html, filters: null, limit: null, stopAtAppendix: true });
}

export function readSourceHtml(inputPath: string): string {
  return fs.readFileSync(inputPath, 'utf8');
}
