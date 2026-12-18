# Architecture

How SPJE3 Kindle HTML becomes a Yomitan dictionary zip in this repo.

Related: `docs/TYPES.md` (generated rule table), `docs/reference/dict-types.md`
(gold domain model), `docs/PLAN.md`, `docs/ORCHESTRATION.md`.

## Pipeline

```
input/PJE/PJE.html  (copyrighted; local-only, gitignored)
  │  splitSourceHtml: /<mbp:frameset>(...)<\/mbp:frameset>/ → split /<hr>/ → normalise <a id="filepos…" />
  ▼
parseSource (src/source/load.ts) [single JSDOM document reused]
  per chunk:
    isPjeAppendixStart?  → stop (アーガイル boundary)
    extractOrth          → idx:orth@value (fail HEADING_UNEXPECTED if missing)
    replaceImageKanji    → <img> → resources/image-kanji-glossary.json kanji
    applyEntryRepairs    → D-003 かくしん heading repair (only exception)
    parseEntry (src/parse/entry.ts)
      ├─ parseHeading → Heading[]  (reading-only / reading<br>terms / ・ split; コラム → SKIPPED_COLUMN)
      └─ parseContent → Section[]  (Sense I/II, Meaning 1–5, plain, Examples; recursive)
    ParseError(code) → quarantine {code, orth, message, snippet}
  ▼
Entry[] (src/model/dictTypes.ts gold)
  │  validateEntry: EntrySchema.parse(parent-free JSON) (src/model/entry.zod.ts)
  ▼
entryToRow (src/build/build.ts)
  ├─ deinflectRulesFor (src/ref/jitendex.ts, .cache/ref-index.json; overrides first)
  ├─ entryToStructuredContent (src/render/sc.ts → data-sc-sp roles)
  └─ TermEntry (vendored library via @mwsmws22/yomitan-dict-common)
  ▼
Dictionary (styles.css added as file) → out/dist/spje3-v2.<sha>.zip + index.json
  out/quarantine/<CODE>.jsonl, out/warnings/<CODE>.jsonl, out/stats.json
```

No HTTP server. `npm run ref:index` reads the Jitendex zip directly into
`.cache/ref-index.json` (spelling → `[{reading, rules}]`), loaded in-process.

## Gold model (`src/model/dictTypes.ts`)

Copied verbatim from spje3 v1:

```
Entry = Heading{term,reading} & { contents: Section[] }
Section = { definition?: Text[] }
Sense   = Section & { numeral: 'I'|'II'; contents: (Term|Example|Meaning)[] }
Meaning = Section & { parent?: Sense; index?: 1..5; contents: (Term|Example)[] }
Term    = { jp, parent, en?, contents: null | (Example|Meaning)[] }
Example = { jp: Text[], parent, en: Text[] }  (inline ruby preserved, D-014)
Text    = { text, style?: 'italic'|'bold', link?: Heading, ruby?: string }
```

In-memory `parent` links make the tree cyclic; `src/model/serialize.ts` omits
`parent` for JSON/goldens, and `src/model/entry.zod.ts` validates that
parent-free shape strictly.

### Fresh parser notes (D-004)

- Recurses into nested blockquotes at every level, preserving deep examples the
  v1 parser dropped.
- A `Meaning` holding a nested `Sense`/`Meaning` would violate gold
  `Meaning.contents: (Term|Example)[]`; the fresh parser **promotes** that
  nested section to the entry's top-level `Section[]` (schema-valid, nothing
  dropped). See `corpus/promote-korikatamaru`.
- Definitions after `1–5` / `I–II` prefixes are consistently trimmed (`tss`)
  at every nesting level (v1 only trimmed top-level, leaving a leading space).
- `かくしん` heading repair is a documented single-source DOM fix (D-003).

## Package boundaries

- App code: `src/`, `scripts/`, `tests/`.
- Shared toolkit: `@mwsmws22/yomitan-dict-common` (git pinned): vendored
  `yomichan-dict-builder`, theme token helper, CSS/leak lint, corpus/verify
  helpers. Do not fork a second export or lint implementation.
- `corpus/legacy/` is read-only v1 reference; active corpus lives in
  `corpus/<slug>/`.

## Data layout

| Path | Purpose |
|---|---|
| `input/PJE/PJE.html`, `PJE-intro.html` | local SPJE3 source (gitignored) |
| `input/Jitendex/jitendex-yomitan-2025-07-05.zip` | reference zip, rules only (gitignored) |
| `input/SOURCES.json` | tracked manifest: local inputs + Jitendex sha256 |
| `.cache/ref-index.json`, `.cache/yomitan` | generated caches (gitignored) |
| `out/dist/`, `out/quarantine/`, `out/warnings/`, `out/stats.json` | build outputs (gitignored) |
| `corpus/<slug>/` | active goldens (tracked, small) |
| `corpus/legacy/<slug>/` | copied v1 fixtures (tracked, reference-only) |
