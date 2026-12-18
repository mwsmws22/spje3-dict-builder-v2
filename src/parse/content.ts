import {
  isSection,
  type Example,
  type Index,
  type Meaning,
  type Numeral,
  type Section,
  type Sense,
  type Term,
  type Text,
} from '../model/dictTypes.js';
import { fail, ReasonCode } from '../model/errors.js';
import {
  childElementsOf,
  childNodesOf,
  elementsOf,
  isAnchor,
  isBlockquote,
  isBold,
  isElementNode,
  isItalic,
  isSpan,
  isTextNode,
  textOf,
} from './dom.js';
import { parseAnchor } from './anchor.js';
import { parseRuby } from './ruby.js';
import { isExample, parseExample } from './example.js';
import { cbes, first, mbo, mustItemList, tss } from './util.js';

type BlockContainer = Sense | Meaning;

function isSenseNode(node: BlockContainer): node is Sense {
  return 'numeral' in node;
}

function toNumeral(text: string): Numeral | null {
  if (text === 'I') return 'I';
  if (text === 'II') return 'II';
  return null;
}

const INDEX_BY_TEXT: Readonly<Record<string, Index>> = {
  '1': 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
};

function toIndex(text: string): Index | null {
  const index = INDEX_BY_TEXT[text];
  return index === undefined ? null : index;
}

/**
 * Parse the top-level blockquote tree of one SPJE3 entry into `Section[]`.
 * Strict: unexpected tags, shapes, or missing content fail through a
 * `ParseError` reason code so the entry is quarantined, never silently dropped.
 */
export function parseContent(entry: Element): Section[] {
  const bqs = elementsOf(entry.getElementsByTagName('blockquote'));
  const topBqs = bqs.filter((bq) => bq.parentElement?.tagName !== 'BLOCKQUOTE');
  if (topBqs.length === 0) fail(ReasonCode.NO_CONTENT, 'entry has no top-level blockquote');

  const root: Section[] = [];
  for (const bq of topBqs) {
    const definition = extractText(bq);
    const node = buildSectionNode(definition, null);
    root.push(node);
    attachChildren(bq, node, root);
  }
  return root;
}

/**
 * Attach direct child blockquotes of `bq` to `node`. Children are either
 * Examples (allowed under both Sense and Meaning) or nested Sense/Meaning
 * sections. A nested section under a Meaning cannot be represented by the gold
 * `Meaning.contents: (Term | Example)[]`, so it is promoted to the entry's
 * top-level `Section[]` (preserving all information instead of dropping it).
 */
function attachChildren(bq: Element, node: BlockContainer, root: Section[]): void {
  for (const child of childElementsOf(bq)) {
    if (!isBlockquote(child)) continue;
    const definition = extractText(child);

    if (isExample(definition)) {
      const example = parseExample(definition, node);
      pushExample(node, example);
      continue;
    }

    const childNode = buildSectionNode(definition, node);
    if (isSenseNode(node)) {
      if (isSenseNode(childNode)) {
        // Nested numeral under a Sense: collapse to a Meaning (gold Meaning
        // has no numeral) while preserving its nested examples.
        const converted = senseToMeaning(childNode, node);
        node.contents.push(converted);
        attachChildren(child, converted, root);
      } else {
        node.contents.push(childNode);
        attachChildren(child, childNode, root);
      }
    } else {
      // Meaning cannot hold another Meaning/Sense; promote to top level.
      root.push(childNode);
      attachChildren(child, childNode, root);
    }
  }
}

function pushExample(node: BlockContainer, example: Example): void {
  if (isSenseNode(node)) node.contents.push(example);
  else node.contents.push(example);
}

/** Collect Term/Example leaves out of nested sections (for Sense → Meaning). */
function flattenLeaves(contents: readonly (Term | Example | Meaning | Sense)[]): (Term | Example)[] {
  const out: (Term | Example)[] = [];
  for (const child of contents) {
    if ('jp' in child) {
      out.push(child);
      continue;
    }
    out.push(...flattenLeaves(child.contents));
  }
  return out;
}

function senseToMeaning(sense: Sense, parent: Sense): Meaning {
  const contents = flattenLeaves(sense.contents);
  const meaning: Meaning =
    sense.definition !== undefined
      ? { definition: sense.definition, contents, parent }
      : { contents, parent };
  return meaning;
}

function makeMeaning(
  definition: Text[] | undefined,
  index: Index | undefined,
  parent: BlockContainer | null,
): Meaning {
  const meaning: Meaning =
    definition !== undefined
      ? index !== undefined
        ? { definition, index, contents: [] }
        : { definition, contents: [] }
      : index !== undefined
        ? { index, contents: [] }
        : { contents: [] };
  if (parent !== null && isSenseNode(parent)) meaning.parent = parent;
  return meaning;
}

function trimDefinitionStart(node: Sense | Meaning): void {
  if (node.definition === undefined) return;
  const firstText = node.definition[0];
  if (firstText === undefined) return;
  firstText.text = tss(firstText.text, ReasonCode.CONTENT_UNEXPECTED);
}

function buildSectionNode(definition: Text[], parent: BlockContainer | null): Sense | Meaning {
  if (isSection(definition)) {
    const prefix = first(definition, ReasonCode.CONTENT_UNEXPECTED).text;
    const rest = definition.slice(1);

    const numeral = toNumeral(prefix);
    if (numeral !== null) {
      // Empty def (children carry gloss).
      // [CORPUS] 合いの子 : `<b>I</b>`
      // Gloss on the numeral line.
      // [CORPUS] 合いの子 : `<b>II</b> 〔どっちともつかないもの〕a cross`
      const sense: Sense =
        rest.length > 0
          ? { definition: [mbo(rest, ReasonCode.CONTENT_UNEXPECTED)], numeral, contents: [] }
          : { numeral, contents: [] };
      trimDefinitionStart(sense);
      return sense;
    }

    const index = toIndex(prefix);
    if (index !== null) {
      // cbel: definition after 1–5 can be several Text runs (italics, links).
      // [CORPUS] 相伴う : `<b>1</b> 〔連れ立つ〕go with ((<i>a person</i>))…⇒<a>ともなう(伴う)</a>`
      const meaning = makeMeaning(
        mustItemList(rest, ReasonCode.CONTENT_UNEXPECTED),
        index,
        parent,
      );
      trimDefinitionStart(meaning);
      return meaning;
    }
    fail(ReasonCode.CONTENT_UNEXPECTED, `Bold section prefix is not I/II or 1–5: ${prefix}`);
  }

  // Unnumbered top-level / nested plain section.
  // [CORPUS] あざとい : `〔やり方があくどい〕unscrupulous`
  const meaning = makeMeaning(definition, undefined, parent);
  return meaning;
}

/**
 * Extract text runs with style/link/ruby information from a blockquote,
 * excluding nested blockquotes (processed by `attachChildren`).
 */
function extractText(element: Element): Text[] {
  const out: Text[] = [];
  const nodes = childNodesOf(element);
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    if (node === undefined) continue;
    if (isTextNode(node)) {
      // trim=false: keep spaces next to inline tags.
      // [CORPUS] 足跡 : `There were large <i>footprints</i> on the path.`
      out.push({ text: cbes(textOf(node, ReasonCode.CONTENT_UNEXPECTED), ReasonCode.CONTENT_UNEXPECTED, false) });
      continue;
    }

    if (isElementNode(node) && !isBlockquote(node)) {
      if (isAnchor(node)) {
        i += parseAnchor(node, out, nodes, i);
        continue;
      }
      if (isSpan(node)) {
        i += parseRuby(node, out, nodes, i);
        continue;
      }
      if (isItalic(node)) {
        // [CORPUS] 朝晩 : `<i>in the mornings and evenings</i>`
        out.push({
          text: cbes(textOf(node, ReasonCode.CONTENT_UNEXPECTED), ReasonCode.CONTENT_UNEXPECTED),
          style: 'italic',
        });
        continue;
      }
      if (isBold(node)) {
        // [CORPUS] 開院 : `<b>開院式</b>`
        out.push({
          text: cbes(textOf(node, ReasonCode.CONTENT_UNEXPECTED), ReasonCode.CONTENT_UNEXPECTED),
          style: 'bold',
        });
        continue;
      }
      fail(ReasonCode.CONTENT_UNEXPECTED, `Unknown tag: ${node.tagName}`);
    }

    if (!isElementNode(node)) {
      fail(ReasonCode.CONTENT_UNEXPECTED, `Unknown nodeType: ${node.nodeType}`);
    }
  }
  return out;
}
