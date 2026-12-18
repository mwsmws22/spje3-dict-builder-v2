/**
 * Closed reason codes + typed parse error (Constitution Art. 1/6).
 *
 * Parser boundaries throw `ParseError(code, detail)`; the build quarantines the
 * entry into `out/quarantine/<CODE>.jsonl` and never ships it. Soft codes are
 * budgeted warnings written to `out/warnings/<CODE>.jsonl` while the entry
 * still ships.
 */
export const ReasonCode = {
  // Hard (quarantine)
  HEADING_UNEXPECTED: 'HEADING_UNEXPECTED',
  CONTENT_UNEXPECTED: 'CONTENT_UNEXPECTED',
  RUBY_UNEXPECTED: 'RUBY_UNEXPECTED',
  ANCHOR_UNEXPECTED: 'ANCHOR_UNEXPECTED',
  EXAMPLE_UNEXPECTED: 'EXAMPLE_UNEXPECTED',
  IMAGE_KANJI_UNKNOWN: 'IMAGE_KANJI_UNKNOWN',
  NO_CONTENT: 'NO_CONTENT',
  // Soft (warning)
  SKIPPED_COLUMN: 'SKIPPED_COLUMN',
  NO_REF_READING: 'NO_REF_READING',
  NO_REF_RULES: 'NO_REF_RULES',
  MULTI_REF_RULES: 'MULTI_REF_RULES',
  // Non-error (stats only)
  APPENDIX_STOP: 'APPENDIX_STOP',
} as const;

export type ReasonCode = (typeof ReasonCode)[keyof typeof ReasonCode];

export const DISPOSITION_VALUES = ['fix', 'deliberate-skip', 'future'] as const;

export type Disposition = (typeof DISPOSITION_VALUES)[number];

export interface ReasonCodeMeta {
  disposition: Disposition;
  doc: string;
  module: string;
}

export const REASON_CODE_META: Record<ReasonCode, ReasonCodeMeta> = {
  HEADING_UNEXPECTED: {
    disposition: 'fix',
    doc: 'heading (h3) has an unexpected shape (br count, nbsp/space, sup mark)',
    module: 'src/parse/heading.ts',
  },
  CONTENT_UNEXPECTED: {
    disposition: 'fix',
    doc: 'blockquote content has an unexpected tag/node/section shape',
    module: 'src/parse/content.ts',
  },
  RUBY_UNEXPECTED: {
    disposition: 'fix',
    doc: 'furigana span does not match the KANJI(<font size="-3">…) form',
    module: 'src/parse/ruby.ts',
  },
  ANCHOR_UNEXPECTED: {
    disposition: 'fix',
    doc: 'anchor is not a filepos marker, #filepos link, or コラム wrapper',
    module: 'src/parse/anchor.ts',
  },
  EXAMPLE_UNEXPECTED: {
    disposition: 'fix',
    doc: 'example line cannot be split on ｜ or has furigana in a collapsed JP run',
    module: 'src/parse/example.ts',
  },
  IMAGE_KANJI_UNKNOWN: {
    disposition: 'fix',
    doc: 'img glyph has no entry in resources/image-kanji-glossary.json',
    module: 'src/parse/imageKanji.ts',
  },
  NO_CONTENT: {
    disposition: 'fix',
    doc: 'entry has no top-level blockquote content',
    module: 'src/parse/content.ts',
  },
  SKIPPED_COLUMN: {
    disposition: 'deliberate-skip',
    doc: 'コラム entry skipped (future-todo)',
    module: 'src/parse/heading.ts',
  },
  NO_REF_READING: {
    disposition: 'future',
    doc: 'Jitendex ref-index knows no reading for this heading term',
    module: 'src/ref/jitendex.ts',
  },
  NO_REF_RULES: {
    disposition: 'deliberate-skip',
    doc: 'Jitendex ref-index has no deinflection rules for this term/reading',
    module: 'src/ref/jitendex.ts',
  },
  MULTI_REF_RULES: {
    disposition: 'deliberate-skip',
    doc: 'Jitendex ref-index returned multiple rule sets; first kept',
    module: 'src/ref/jitendex.ts',
  },
  APPENDIX_STOP: {
    disposition: 'future',
    doc: 'stopped at the appendix headword (人名・地名, future-todo)',
    module: 'src/parse/bounds.ts',
  },
};

export class ParseError extends Error {
  readonly code: ReasonCode;

  constructor(code: ReasonCode, message: string) {
    super(`${code}: ${message}`);
    this.name = 'ParseError';
    this.code = code;
  }
}

export function fail(code: ReasonCode, message: string): never {
  throw new ParseError(code, message);
}

export interface ParseWarning {
  code: ReasonCode;
  message: string;
}

export interface QuarantineRecord {
  code: ReasonCode;
  orth: string;
  message: string;
  snippet: string;
}
