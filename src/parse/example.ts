import { fail, ReasonCode } from '../model/errors.js';
import type { Example, Meaning, Sense, Text } from '../model/dictTypes.js';
import { first } from './util.js';

/**
 * Example line: has `｜` or starts with `•`.
 *
 * [CORPUS] 合いの子 : `• これは小説とエッセイの合いの子のような作品だ｜This work is…`
 * [CORPUS] 開院 : `<b>開院式</b>｜the opening ceremony of the Diet`
 * [CORPUS] 騒ぎ : `• …<b>どころの騒ぎではない</b>`
 */
export function isExample(definition: Text[]): boolean {
  if (definition.some((t) => t.text.includes('｜'))) return true;
  return first(definition, ReasonCode.EXAMPLE_UNEXPECTED).text.startsWith('•');
}

export function parseExample(definition: Text[], parent: Sense | Meaning): Example {
  const texts = stripLeadingBullet(definition);
  if (!texts.some((t) => t.text.includes('｜'))) {
    // Bullet, no pipe.
    // [CORPUS] 騒ぎ : `• …<b>どころの騒ぎではない</b>`
    return { parent, jp: buildJp(texts), en: [] };
  }
  const { before, after } = splitTextsAtPipe(texts);
  return {
    parent,
    jp: buildJp(before),
    en: trimTextRuns(after),
  };
}

/**
 * JP example runs. Without inline ruby we keep the v1 collapsed single Text;
 * with ruby we preserve the run list so `<ruby>` survives (D-014).
 */
function buildJp(texts: Text[]): Text[] {
  if (texts.some((t) => t.ruby !== undefined)) return trimTextRuns(texts);
  return [collapseJp(texts)];
}

/** Strip a leading example bullet (`•`) from the first text element. */
function stripLeadingBullet(texts: Text[]): Text[] {
  const start = first(texts, ReasonCode.EXAMPLE_UNEXPECTED);
  // No bullet
  // [CORPUS] 開院 : `<b>開院式</b>｜the opening ceremony of the Diet`
  if (!start.text.startsWith('•')) return texts;
  const stripped = start.text.slice('•'.length).trimStart();
  // Bullet is standalone Text that is empty after strip
  // [CORPUS] あうん : `• <b>あうんの呼吸</b>｜`
  if (stripped === '') return texts.slice(1);
  // Bullet with JP in the same Text
  // [CORPUS] 合いの子 : `• これは小説とエッセイの合いの子のような作品だ｜…`
  return [{ ...start, text: stripped }, ...texts.slice(1)];
}

/** Split styled runs on the first `｜`, keeping style/link on each side. */
function splitTextsAtPipe(texts: Text[]): { before: Text[]; after: Text[] } {
  const before: Text[] = [];
  for (let i = 0; i < texts.length; i += 1) {
    const run = texts[i];
    if (run === undefined) continue;
    const idx = run.text.indexOf('｜');
    if (idx === -1) {
      // JP run before the pipe.
      before.push(run);
      continue;
    }
    const left = run.text.slice(0, idx);
    const right = run.text.slice(idx + '｜'.length);
    if (left !== '') before.push({ ...run, text: left });
    const after: Text[] = [];
    if (right !== '') after.push({ ...run, text: right });
    after.push(...texts.slice(i + 1));
    return { before, after };
  }
  fail(ReasonCode.EXAMPLE_UNEXPECTED, 'Example has no ｜ separator');
}

function collapseJp(texts: Text[]): Text {
  if (texts.some((t) => t.ruby !== undefined)) {
    fail(ReasonCode.EXAMPLE_UNEXPECTED, 'Furigana in a collapsed JP run');
  }
  const text = texts.map((t) => t.text).join('').trim();
  const single = texts[0];
  if (single === undefined) return { text };
  if (texts.length === 1) return { ...single, text };
  const style = single.style;
  if (style !== undefined && texts.every((t) => t.style === style)) {
    // Adjacent same-style runs.
    // [CORPUS] 血 : `<b>血の出る［にじむ］</b><b>ような</b>`
    return { text, style };
  }
  // keep bold when non-bold runs are only ellipsis/punctuation
  // [CORPUS] 騒ぎ : `• …<b>どころの騒ぎではない</b>`
  const bold = texts.find((t) => t.style === 'bold');
  if (bold !== undefined && texts.every((t) => t.style === 'bold' || isDecorativeJpRun(t.text))) {
    return { text, style: 'bold' };
  }
  return { text };
}

/** Leading `…` / dots beside a bold 訳語 — not a second styled run. */
function isDecorativeJpRun(text: string): boolean {
  return /^[\s…․‥⋯.．]+$/.test(text);
}

function trimTextRuns(texts: Text[]): Text[] {
  const firstRun = texts[0];
  if (firstRun === undefined) return [];
  const runs = texts.map((t) => ({ ...t }));
  const head = runs[0];
  if (head === undefined) return [];
  head.text = head.text.trimStart();
  const last = runs[runs.length - 1];
  if (last !== undefined) last.text = last.text.trimEnd();
  return runs.filter((t) => t.text.length > 0);
}
