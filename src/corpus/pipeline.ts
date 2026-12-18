/**
 * Live-computation seam for active corpus fixtures.
 *
 * `computeLive(slug)` runs the real pipeline over `corpus/<slug>/input.html`
 * and produces the three artifacts a case asserts against:
 *   entries — gold Entry[] (parent-free JSON)
 *   rows    — Yomitan term-bank rows (TermInformation[])
 *   render  — Yomitan StructuredContentGenerator HTML for the entries
 */
import fs from 'node:fs';
import path from 'node:path';
import { paths } from '../config.js';
import type { Entry } from '../model/dictTypes.js';
import { ReasonCode } from '../model/errors.js';
import { serialiseEntryValue } from '../model/serialize.js';
import { entryToRow, validateEntry } from '../build/build.js';
import { loadRefIndex } from '../ref/jitendex.js';
import { entryToStructuredContent } from '../render/sc.js';
import { parseCorpusHtml } from '../source/load.js';
import type { TermInformation } from '@mwsmws22/yomitan-dict-common';
import { renderStructuredContent } from '../../scripts/snapshot.mjs';

export type LiveOutput = {
  entries: Entry[];
  rows: TermInformation[];
  render: string;
};

export type ComputeLiveResult =
  | { status: 'implemented'; output: LiveOutput }
  | { status: 'no-entry'; code: ReasonCode };

export function serialiseEntryJson(entries: readonly Entry[]): string {
  return `${JSON.stringify(serialiseEntryValue(entries), null, 2)}\n`;
}

export function serialiseRowsJson(rows: readonly TermInformation[]): string {
  return `${JSON.stringify(rows, null, 2)}\n`;
}

export function serialiseRenderText(html: string): string {
  return html.endsWith('\n') ? html : `${html}\n`;
}

export async function computeLive(slug: string): Promise<ComputeLiveResult> {
  const dir = path.join(paths.corpusDir, slug);
  const html = fs.readFileSync(path.join(dir, 'input.html'), 'utf8');
  const summary = parseCorpusHtml(html);
  if (summary.entries.length === 0) {
    const first = summary.quarantine[0];
    if (first !== undefined) return { status: 'no-entry', code: first.code };
    const warning = summary.warnings[0];
    if (warning !== undefined) return { status: 'no-entry', code: warning.code };
    if (summary.appendixStopped) return { status: 'no-entry', code: ReasonCode.APPENDIX_STOP };
    throw new Error(`computeLive: corpus/${slug} produced no entry and no reason code`);
  }

  const refIndex = loadRefIndex(paths.refIndex);
  const rows: TermInformation[] = [];
  for (const entry of summary.entries) {
    validateEntry(entry);
    rows.push(entryToRow(entry, refIndex).row);
  }

  const rendered: string[] = [];
  for (const entry of summary.entries) {
    rendered.push(await renderStructuredContent(entryToStructuredContent(entry)));
  }
  return {
    status: 'implemented',
    output: { entries: summary.entries, rows, render: rendered.join('\n') },
  };
}
