import type { Entry } from '../model/dictTypes.js';
import type { ParseWarning } from '../model/errors.js';
import { parseHeading } from './heading.js';
import { parseContent } from './content.js';

export interface EntryParseResult {
  entries: Entry[];
  warnings: ParseWarning[];
}

/**
 * Parse one `<idx:entry>` element into zero or more Entries.
 * Multi-`・` headings share their parsed contents; コラム entries return [].
 */
export function parseEntry(entry: Element, orth: string): EntryParseResult {
  const heading = parseHeading(entry, orth);
  if (heading.headings.length === 0) {
    return { entries: [], warnings: heading.warnings };
  }
  const contents = parseContent(entry);
  return {
    entries: heading.headings.map((h) => ({ term: h.term, reading: h.reading, contents })),
    warnings: heading.warnings,
  };
}
