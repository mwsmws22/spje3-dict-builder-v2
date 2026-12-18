import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { paths } from '../config.js';
import { fail, ReasonCode } from '../model/errors.js';
import { documentOf, elementsByTag } from './dom.js';
import { cbes } from './util.js';

const GlossarySchema = z.object({
  images: z.record(z.string(), z.object({ kanji: z.string().min(1) })),
});

let kanjiByImage: Map<string, string> | null = null;

function loadGlossary(): Map<string, string> {
  if (kanjiByImage !== null) return kanjiByImage;
  const raw: unknown = JSON.parse(fs.readFileSync(paths.imageGlossary, 'utf8'));
  const parsed = GlossarySchema.parse(raw);
  const map = new Map<string, string>();
  for (const [key, value] of Object.entries(parsed.images)) {
    map.set(key, cbes(value.kanji, ReasonCode.IMAGE_KANJI_UNKNOWN));
  }
  kanjiByImage = map;
  return map;
}

/**
 * Replace every `<img>` under root with the glossary kanji for its basename.
 * Throws IMAGE_KANJI_UNKNOWN if src is missing or the image key is unknown.
 * Call before heading / content parse so parsers never see glyph images.
 */
export function replaceImageKanji(root: Element): void {
  const glossary = loadGlossary();
  const imgs = elementsByTag(root, 'img');
  for (const img of imgs) {
    const src = img.getAttribute('src');
    if (src === null) fail(ReasonCode.IMAGE_KANJI_UNKNOWN, 'img missing src');
    const key = path.basename(src);
    const kanji = glossary.get(key);
    if (kanji === undefined) {
      fail(
        ReasonCode.IMAGE_KANJI_UNKNOWN,
        `img not in image-kanji-glossary.json: ${key} (src=${src})`,
      );
    }
    const text = documentOf(img, ReasonCode.IMAGE_KANJI_UNKNOWN).createTextNode(kanji);
    img.replaceWith(text);
  }
}
