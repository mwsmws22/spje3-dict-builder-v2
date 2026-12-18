const NUMERALS = [
  'I', // Original sense (原義)
  'II', // Figurative sense (比喩)
] as const;
type Numeral = (typeof NUMERALS)[number];

const INDICES = [1, 2, 3, 4, 5] as const;
type Index = (typeof INDICES)[number];

type Style =
  | 'italic' // a <i>love</i> nest
  | 'bold'; // <b>大陸棚</b>｜a continental shelf

type Heading = {
  term: string;
  reading: string;
};

type Entry = Heading & {
  contents: Section[];
};

/**
 * 語義は 1、2、3 ... で分類したが、重要語などについては必要に応じて原義としての意味と比喩として
 * の意味に分け、原義はI、比喩はIIとし、さらに 1、2、3... と下位分類した。ただし、小規模の語
 * についてはその分類をしていない。
 */

// Base container of content
type Section = {
  definition?: Text[]; // 定義
};

// High-level classification, either literal (I) or figurative (II) sense
type Sense = Section & {
  numeral: Numeral;
  contents: (Term | Example | Meaning)[];
};

// Simple meaning (語義) optionally numbered with 1, 2, 3
type Meaning = Section & {
  parent?: Sense;
  index?: Index;
  contents: (Term | Example)[];
};

// 訳語, the base unit of content
type Translation = {
  jp: Text;
};

type Term = Translation & {
  parent: Section;
} & (
    | { en: Text[]; contents: null }
    | { en?: Text[]; contents: (Example | Meaning)[] }
  );

type Example = {
  parent: Section | Term;
  jp: Text[]; // inline ruby preserved (D-014); Term.jp stays single Text
  en: Text[];
};

type Text = {
  text: string;
  style?: Style;
  link?: Heading;
  ruby?: string; // 囃子方(<span><font size="-3">はやしかた</font></span>)
};

function isNumeral(text: string): boolean {
  return NUMERALS.includes(text as Numeral);
}

function isIndex(text: string): boolean {
  return INDICES.some((i) => String(i) === text);
}

function isSection(texts: Text[]): boolean {
  return (
    texts[0]?.style === 'bold' &&
    (isNumeral(texts[0].text) || isIndex(texts[0].text))
  );
}

export type {
  Entry,
  Heading,
  Section,
  Sense,
  Meaning,
  Term,
  Example,
  Text,
  Numeral,
  Index,
  Style,
};

export { isSection, isNumeral, isIndex };
