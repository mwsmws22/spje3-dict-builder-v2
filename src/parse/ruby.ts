import { fail, ReasonCode } from '../model/errors.js';
import type { Text } from '../model/dictTypes.js';
import { attrsOf, elementsOf, isFont, isTextNode, textOf } from './dom.js';
import { cbes, mbo } from './util.js';

const HAN_THEN_OPEN_PAREN = /(\p{Script=Han}+)\($/u;

/**
 * `KANJI(<span><font size="-3">READING</font></span>)` → `{ text, ruby }`.
 * Returns extra childNodes to skip (the closing `)`).
 */
export function parseRuby(span: Element, out: Text[], nodes: ChildNode[], i: number): number {
  const font = mbo(elementsOf(span.children), ReasonCode.RUBY_UNEXPECTED);
  if (!isFont(font)) fail(ReasonCode.RUBY_UNEXPECTED, `Span child has unknown tag: ${font.tagName}`);
  const attrs = mbo(attrsOf(font), ReasonCode.RUBY_UNEXPECTED);

  // [CORPUS] 合方 : `囃子方(<span><font size="-3">はやしかた</font></span>)`
  if (attrs.key !== 'size' || attrs.value !== '-3') {
    fail(ReasonCode.RUBY_UNEXPECTED, `Invalid font attr: ${attrs.key}=${attrs.value}`);
  }
  const reading = cbes(textOf(font, ReasonCode.RUBY_UNEXPECTED), ReasonCode.RUBY_UNEXPECTED);

  const prev = out[out.length - 1];
  if (prev === undefined) fail(ReasonCode.RUBY_UNEXPECTED, 'Furigana span has no preceding text');
  if (prev.style !== undefined || prev.link !== undefined) {
    fail(ReasonCode.RUBY_UNEXPECTED, `Furigana after styled run: ${prev.text}`);
  }
  const match = HAN_THEN_OPEN_PAREN.exec(prev.text);
  if (match === null) {
    fail(ReasonCode.RUBY_UNEXPECTED, `Expected 漢字( before furigana, found: ${prev.text}`);
  }
  const base = match[1];
  if (base === undefined) fail(ReasonCode.RUBY_UNEXPECTED, `Missing kanji base in: ${prev.text}`);

  // Peel trailing 漢字(; leftover prefix stays on prev.
  // Empty leftover means the whole run was that 漢字( — drop the blank Text.
  // [CORPUS] 合方 : `〔謡曲の囃子方(<span><font size="-3">はやしかた</font></span>)`
  // [CORPUS] 騒ぎ : `〔喧騒(<span><font size="-3">けんそう</font></span>)`
  prev.text = prev.text.slice(0, -match[0].length);
  if (prev.text === '') out.pop();

  out.push({ text: base, ruby: reading });

  const next = nodes[i + 1];
  if (!isTextNode(next)) fail(ReasonCode.RUBY_UNEXPECTED, 'Furigana span missing closing )');
  const nextText = textOf(next, ReasonCode.RUBY_UNEXPECTED);
  if (!nextText.startsWith(')')) fail(ReasonCode.RUBY_UNEXPECTED, 'Furigana span missing closing )');
  const rest = nextText.slice(1);
  if (rest !== '') out.push({ text: cbes(rest, ReasonCode.RUBY_UNEXPECTED) });
  return 1;
}
