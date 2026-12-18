/**
 * Strict value helpers ported from spje3's util.ts with reason codes.
 * Each helper throws `ParseError(code, …)` instead of a bare Error.
 */
import { fail, type ReasonCode } from '../model/errors.js';

export function cbn<T>(obj: T | null | undefined, code: ReasonCode, message = 'Object cannot be null'): T {
  if (obj === null || obj === undefined) fail(code, message);
  return obj;
}

/**
 * Non-empty string helper. With `trim = true` (default) leading/trailing
 * whitespace is an error (the source is expected already compact); with
 * `trim = false` the original string is kept but must still be non-blank.
 */
export function cbes(str: string | null | undefined, code: ReasonCode, trim = true): string {
  const raw = cbn(str, code, 'String cannot be null');
  const trimmed = raw.trim();
  if (trimmed === '') fail(code, 'String cannot be empty');
  if (trim && trimmed !== raw) fail(code, 'String had unexpected surrounding whitespace');
  return trim ? trimmed : raw;
}

export function tss(str: string | null | undefined, code: ReasonCode): string {
  const out = cbn(str, code, 'String cannot be null').trimStart();
  if (out === '') fail(code, 'String cannot be empty');
  return out;
}

export function tes(str: string | null | undefined, code: ReasonCode): string {
  const out = cbn(str, code, 'String cannot be null').trimEnd();
  if (out === '') fail(code, 'String cannot be empty');
  return out;
}

/** Filter nullish/blank strings, trim them, and check allowed lengths. */
export function mustStringList(
  arr: readonly (string | null | undefined)[],
  code: ReasonCode,
  lens?: number | readonly number[],
): string[] {
  if (arr.length === 0) fail(code, 'List cannot be empty');
  const valid = arr
    .filter((x): x is string => x !== null && x !== undefined && x.trim() !== '')
    .map((x) => x.trim());
  const allowed = lens === undefined ? null : Array.isArray(lens) ? lens : [lens as number];
  if (valid.length === 0 && !allowed?.includes(0)) fail(code, 'List has no valid items');
  if (allowed !== null && !allowed.includes(valid.length)) {
    fail(code, `List length ${valid.length} not in [${allowed.join(', ')}]`);
  }
  return valid;
}

/** Filter nullish objects and check allowed lengths (typed equivalent of cbel). */
export function mustItemList<T>(
  arr: readonly (T | null | undefined)[],
  code: ReasonCode,
  lens?: number | readonly number[],
): T[] {
  if (arr.length === 0) fail(code, 'List cannot be empty');
  const valid = arr.filter((x): x is T => x !== null && x !== undefined);
  const allowed = lens === undefined ? null : Array.isArray(lens) ? lens : [lens as number];
  if (valid.length === 0 && !allowed?.includes(0)) fail(code, 'List has no valid items');
  if (allowed !== null && !allowed.includes(valid.length)) {
    fail(code, `List length ${valid.length} not in [${allowed.join(', ')}]`);
  }
  return valid;
}

export function mbo<T>(list: readonly T[], code: ReasonCode): T {
  const valid = mustItemList(list, code, 1);
  const first = valid[0];
  if (first === undefined) fail(code, 'List cannot be empty');
  return first;
}

export function first<T>(list: readonly T[], code: ReasonCode): T {
  const valid = mustItemList(list, code);
  const firstItem = valid[0];
  if (firstItem === undefined) fail(code, 'List cannot be empty');
  return firstItem;
}
