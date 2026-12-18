import { fail, ReasonCode } from '../model/errors.js';
import type { Text } from '../model/dictTypes.js';
import { attrsOf, elementsOf, isFont, isTextNode, textOf } from './dom.js';
import { cbes, mbo } from './util.js';

const HAN_THEN_OPEN_PAREN = /(\p{Script=Han}+)\($/u;
const TRAILING_HAN = /(\p{Script=Han}+)$/u;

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

  let prev = out[out.length - 1];
  if (prev === undefined) fail(ReasonCode.RUBY_UNEXPECTED, 'Furigana span has no preceding text');

  // [CORPUS] あいまい : `<b>曖昧模糊</b>(<span><font size="-3">もこ</font></span>)`
  // When `(` is a separate text node after a styled run, merge the `(` back
  // into the preceding run so style/link survives on the ruby base.
  let splitParen = false;
  if (prev.text === '(' && out.length >= 2) {
    const before = out[out.length - 2];
    if (before !== undefined && TRAILING_HAN.test(before.text)) {
      out.pop();
      prev = before;
      splitParen = true;
    }
  }

  if (!splitParen && (prev.style !== undefined || prev.link !== undefined)) {
    fail(ReasonCode.RUBY_UNEXPECTED, `Furigana after styled run: ${prev.text}`);
  }
  const match = splitParen ? TRAILING_HAN.exec(prev.text) : HAN_THEN_OPEN_PAREN.exec(prev.text);
  if (match === null) {
    fail(ReasonCode.RUBY_UNEXPECTED, `Expected 漢字( before furigana, found: ${prev.text}`);
  }
  const base = match[1];
  if (base === undefined) fail(ReasonCode.RUBY_UNEXPECTED, `Missing kanji base in: ${prev.text}`);

  const style = prev.style;
  const link = prev.link;

  // Peel trailing 漢字(; leftover prefix stays on prev.
  // Empty leftover means the whole run was that 漢字( — drop the blank Text.
  // [CORPUS] 合方 : `〔謡曲の囃子方(<span><font size="-3">はやしかた</font></span>)`
  // [CORPUS] 騒ぎ : `〔喧騒(<span><font size="-3">けんそう</font></span>)`
  prev.text = prev.text.slice(0, -match[0].length);
  if (prev.text === '') out.pop();

  const rubyText: Text = { text: base, ruby: reading };
  if (style !== undefined) rubyText.style = style;
  if (link !== undefined) rubyText.link = link;
  out.push(rubyText);

  const next = nodes[i + 1];
  if (!isTextNode(next)) fail(ReasonCode.RUBY_UNEXPECTED, 'Furigana span missing closing )');
  const nextText = textOf(next, ReasonCode.RUBY_UNEXPECTED);
  if (!nextText.startsWith(')')) fail(ReasonCode.RUBY_UNEXPECTED, 'Furigana span missing closing )');
  const rest = nextText.slice(1);
  if (rest !== '') {
    // trim=false: preserve whitespace before a following inline tag.
    out.push({ text: cbes(rest, ReasonCode.RUBY_UNEXPECTED, false) });
  }
  return 1;
}
