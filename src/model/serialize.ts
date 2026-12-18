/**
 * Corpus/golden serialisation of the SPJE3 domain tree.
 *
 * `dictTypes.ts` keeps cyclic `parent` pointers in memory (the parser uses
 * them). JSON goldens and Yomitan output must omit `parent`; `serializeEntry`
 * is the single serialisation contract (Constitution Art. 2).
 */
import type { Entry } from './dictTypes.js';

export function serialiseEntryValue<T>(value: T): unknown {
  return JSON.parse(JSON.stringify(value, (key, v: unknown) => (key === 'parent' ? undefined : v)));
}

/** Canonical `expected.entry.json` text: array of entries, 2-space JSON + newline. */
export function serialiseEntries(entries: readonly Entry[]): string {
  return `${JSON.stringify(serialiseEntryValue(entries), null, 2)}\n`;
}

/** Canonical single-entry text. */
export function serialiseEntry(entry: Entry): string {
  return `${JSON.stringify(serialiseEntryValue(entry), null, 2)}\n`;
}
