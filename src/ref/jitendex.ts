/**
 * In-process Jitendex reference lookup (no server, D-007).
 *
 * `.cache/ref-index.json` is built by `npm run ref:index` and maps a spelling
 * to distinct `{ reading, rules }` pairs. Used only for Yomitan deinflection
 * rules and a reading sanity check; never a content source.
 */
import fs from 'node:fs';
import { z } from 'zod';

export type JitendexRef = {
  reading: string;
  rules: string[];
};

const JitendexRefSchema = z
  .object({
    reading: z.string(),
    rules: z.array(z.string()),
  })
  .strict();

const RefIndexSchema = z.record(z.string(), z.array(JitendexRefSchema));

export type RefIndex = z.infer<typeof RefIndexSchema>;

let cachedIndex: RefIndex | undefined;
let cachedPath: string | undefined;

export function loadRefIndex(path: string): RefIndex {
  if (cachedIndex !== undefined && cachedPath === path) return cachedIndex;
  if (!fs.existsSync(path)) {
    throw new Error(`Jitendex ref-index missing at ${path}; run \`npm run ref:index\``);
  }
  const raw: unknown = JSON.parse(fs.readFileSync(path, 'utf8'));
  cachedIndex = RefIndexSchema.parse(raw);
  cachedPath = path;
  return cachedIndex;
}

/** Look up all Jitendex readings/rules recorded for a spelling. */
export function lookupRef(index: RefIndex, spelling: string): JitendexRef[] {
  const refs = index[spelling];
  return refs === undefined ? [] : refs;
}

export interface RulesResult {
  rules: string;
  warnings: { code: 'NO_REF_READING' | 'NO_REF_RULES' | 'MULTI_REF_RULES'; message: string }[];
}

export function deinflectRulesFor(
  index: RefIndex,
  term: string,
  reading: string,
  overrides: ReadonlyMap<string, string>,
): RulesResult {
  const override = overrides.get(term);
  if (override !== undefined) return { rules: override, warnings: [] };

  const refs = lookupRef(index, term);
  if (refs.length === 0) {
    return {
      rules: '',
      warnings: [{ code: 'NO_REF_READING', message: `No readings found for term: ${term}` }],
    };
  }

  const matching = refs.find((ref) => ref.reading === reading) ?? refs[0];
  if (matching === undefined) {
    return {
      rules: '',
      warnings: [{ code: 'NO_REF_READING', message: `No readings found for term: ${term}` }],
    };
  }

  const warnings: RulesResult['warnings'] = [];
  if (matching.reading !== reading) {
    warnings.push({
      code: 'NO_REF_READING',
      message: `No reference reading ${reading} for term: ${term} (ref has ${matching.reading})`,
    });
  }
  if (matching.rules.length === 0) {
    warnings.push({ code: 'NO_REF_RULES', message: `No reference rules for term: ${term} reading: ${reading}` });
    return { rules: '', warnings };
  }
  if (matching.rules.length > 1) {
    warnings.push({
      code: 'MULTI_REF_RULES',
      message: `Multiple reference rules for term: ${term} reading: ${reading}: ${matching.rules.join(' ')}`,
    });
  }
  const firstRule = matching.rules[0];
  return { rules: firstRule === undefined ? '' : firstRule, warnings };
}
