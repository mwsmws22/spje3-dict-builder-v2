import { ReasonCode } from '../model/errors.js';
import { elementsByTag, textOf } from './dom.js';

/**
 * Appendix entries (人名・地名 etc.) start at アーガイル — not implemented yet.
 * TODO: parse appendix entries (docs/future-todo).
 *
 * [CORPUS] アーガイル : `<h3>アーガイル</h3>`
 */
export function isPjeAppendixStart(entry: Element): boolean {
  const h3 = elementsByTag(entry, 'h3')[0];
  if (h3 === undefined) return false;
  return textOf(h3, ReasonCode.HEADING_UNEXPECTED) === 'アーガイル';
}
