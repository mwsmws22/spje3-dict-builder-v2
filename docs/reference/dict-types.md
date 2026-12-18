# Gold domain model — `src/model/dictTypes.ts`

Started from `~/git/spje3-dict-builder/spje3-dict-builder/parser/dictTypes.ts`
(gold, human-reviewed); `Example.jp` widened from `Text` to `Text[]` for inline
example ruby per D-014. Do not edit without review; `src/model/entry.zod.ts`
mirrors the serialised (parent-free) view strictly.

```ts
const NUMERALS = ['I', 'II'] as const;       // 原義 / 比喩
const INDICES = [1, 2, 3, 4, 5] as const;
type Style = 'italic' | 'bold';
type Heading = { term: string; reading: string };
type Entry = Heading & { contents: Section[] };
type Section = { definition?: Text[] };
type Sense = Section & { numeral: Numeral; contents: (Term | Example | Meaning)[] };
type Meaning = Section & { parent?: Sense; index?: Index; contents: (Term | Example)[] };
type Translation = { jp: Text };
type Term = Translation & { parent: Section } & (
  | { en: Text[]; contents: null }
  | { en?: Text[]; contents: (Example | Meaning)[] }
);
type Example = { parent: Section | Term; jp: Text[]; en: Text[] }; // jp Text[] per D-014
type Text = { text: string; style?: Style; link?: Heading; ruby?: string };
```

Guards: `isNumeral(text)`, `isIndex(text)`, `isSection(texts)` (first Text bold
and I/II or 1–5). In-memory `parent` pointers are omitted by
`src/model/serialize.ts` for corpus/build JSON.

Notes on the fresh parser (D-004):
- nested `Sense`/`Meaning` under a `Meaning` is promoted to top-level
  `Section[]` so the runtime tree satisfies the gold TS/Zod types;
- deep examples under nested blocks are preserved (v1 dropped them);
- `Term` is defined but not yet produced from HTML (F3).
