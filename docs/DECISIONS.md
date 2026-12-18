# Decisions (append-only ADR log)

Format: `D-NNN — date — title`, then **Decision**, **Why**, **Source**. Never
edit an old decision; supersede it with a new one that cites it. Agents may
append decisions only for schema/KB changes the checker approved; product
decisions are human-only (record them in `docs/ESCALATIONS.md` instead).

---

## D-001 — 2026-12-18 — Share a common toolkit via a pinned git dependency

**Decision:** Create `mwsmws22/yomitan-dict-common` (option a from the human
planning Q&A) owning the vendored `yomichan-dict-builder`, theme token
generator (`ACCENTS` orange/green, `accentTokens`), shared CSS/leak linters,
corpus/verify helpers and doc templates. Builder repos pin a commit in
`package.json`. jawikt migrates lazily later without touching its goldens.
**Why:** avoids duplicating the vendored library, lint contracts and corpus
machinery while keeping jawikt and this repo independent build repos.
**Source:** human (planning answers 1a).

## D-002 — 2026-12-18 — Fresh repo name, green theme, `sp` data prefix

**Decision:** Repo `spje3-dict-builder-v2`, dictionary title
`プログレッシブ和英中辞典 第3版`; green accent `#1f8a4c` replacing jawikt's
orange `#e0531f`; SC data prefix `sp` (`data-sc-sp`, CSS vars `--sp-*`); same
compact card/badge/rail visual language.
**Why:** human answered "v2 for now" and "sounds good" to the proposed green.
**Source:** human (planning answers 2-3).

## D-003 — 2026-12-18 — Single DOM repair exception (`かくしん`) preserved

**Decision:** `src/parse/repairs.ts` keeps the v1 DOM repair that appends
`核心` to the `かくしん` heading when `<idx:iform value="核心"/>` is present.
It is the only word-specific branch in `src/` (Constitution Art. 11 exception)
and is covered by `corpus/repair-kakushin` (`R-HEADING-REPAIR`).
**Why:** the source HTML drops the kanji after `<br>`; a general rule cannot
recover a string absent from the entry. Scope is exactly this one record.
**Source:** v1 `entryRepairs.ts`; human instruction to keep the corpus and
closely follow the v1 schema.

## D-004 — 2026-12-18 — Fresh recursive parser; schema-valid promotion

**Decision:** Parse nested blockquotes recursively at every level, preserving
deep examples the v1 parser dropped. When a `Meaning` would contain a nested
`Sense`/`Meaning` (forbidden by gold `Meaning.contents: (Term|Example)[]`),
promote that nested section to the entry's top-level `Section[]` instead of
casting. Leading whitespace after `1–5` / `I–II` prefixes is trimmed at every
nesting level (`tss`).
**Why:** "completely fresh take on SPJE3 parsing" while adhering to
`dictTypes.ts` without `as`/`any`; promotion is type-valid and loses nothing.
**Source:** human (planning answers 4-6); verified in `npm run legacy:diff`
(18/23 legacy goldens identical; 5 differ exactly by these fixes).

## D-005 — 2026-12-18 — No dict server; local Jitendex ref-index

**Decision:** Drop the Express server / axios client. `npm run ref:index`
reads the Jitendex zip into `.cache/ref-index.json`; `src/ref/jitendex.ts`
loads it in-process for deinflection `rules` (with the v1 override map) and a
reading sanity check. It is never a content source.
**Why:** human chose option 4a; one less process, deterministic tests.
**Source:** human (planning answer 4a).

## D-006 — 2026-12-18 — Initial budgets from one measured full build

**Decision:** Initial `budgets/<CODE>.json` maxima are set to the counts
measured by one full build (`out/stats.json`), with all reason codes present.
From then on budgets only go down; raising requires a checker-approved
decision.
**Why:** Constitution Art. 7 needs an honest baseline; a sample slice would
under-count.
**Source:** Constitution Art. 7; human answered "whole regime" (7).

## D-007 — 2026-12-18 — v1 corpus kept as read-only legacy reference

**Decision:** Copy the old `corpus/` verbatim to `corpus/legacy/<slug>/` and
never assert it in `npm test`. `npm run legacy:diff` reports drift for later
one-by-one human review. Active corpus cases live in `corpus/<slug>/` with
fresh goldens (`expected.entry.json`, `expected.rows.json`,
`expected.render.html`) and `meta.json` `covers` + ticket refs.
**Why:** the human wants the old fixtures for later verification; the new
render style makes old render/row goldens obsolete, and the fresh parser
intentionally fixes deep-example drops.
**Source:** human (planning answer 6).

## D-008 — 2026-12-18 — Dictionary data is never committed

**Decision:** `input/*` (except `input/SOURCES.json`), `out/`, `.cache/`,
`dist/` and all `*.zip` are gitignored. `scripts/guard-data.mjs` (in `lint`)
fails if git tracks anything under those prefixes, an archive/data extension,
or a file over 2 MiB.
**Why:** SPJE3 is copyrighted Shogakukan data; the human explicitly required
the dictionary never be backed up to git.
**Source:** human (planning answer 9).

## D-009 — 2026-12-18 — Scope same as v1

**Decision:** Skip コラム entries (`SKIPPED_COLUMN` warning) and stop parsing
at the appendix headword `アーガイル` (`APPENDIX_STOP`, counted not errored).
Both are documented in `docs/future-todo/`.
**Why:** human asked to keep the same scope and leave further work in the
future-todo doc.
**Source:** human (planning answer 5).

## D-010 — 2026-12-18 — ja→en metadata, no external source link

**Decision:** `index.json` is `sourceLanguage: ja`, `targetLanguage: en`,
`revision: spje3-v2.<gitShortSha>`. Dictionary entries carry no external
source link (unlike jawikt's Wiktionary footer), because SPJE3 is copyrighted
and not a public URL source.
**Why:** v1 dictionary is Japanese-English; avoids implying redistribution
rights.
**Source:** human (planning answer 2) + product safety.

## D-011 — 2026-12-18 — Parent-free JSON serialisation + strict Zod mirror

**Decision:** In-memory `dictTypes` keeps cyclic `parent` pointers; corpus
goldens and build validation use `serialiseEntryValue`
(`src/model/serialize.ts`) which drops `parent`, mirrored by strict
`src/model/entry.zod.ts`. `dictTypes.ts` itself stays verbatim v1.
**Why:** `JSON.stringify` cannot serialise cyclic parents; strict Zod enforces
the v1 schema on output without editing the gold file.
**Source:** v1 `corpus/serializeEntry.ts`; Constitution Art. 2.

## D-012 — 2026-12-18 — Hierarchy-first renderer; no vertical rail

**Decision:** Replace jawikt's flat POS-section renderer with a hierarchy-first
SPJE3 tree in one article card: `entry > blocks > sense (I/II header strip with
hairline) > sense-body > meaning (1–5 badge) > meaning-body > examples (JP then
EN)`. Top-level unnumbered `Meaning`s render as plain `meaning` blocks. The
vertical rail on `sense-body` and its extra `margin-left`/`padding-left` indent
are **removed** — the I/II header strip already groups its contents, so nested
content stays flush-left (`docs/style-board/hierarchy-draft.html` after human
review). Example alignment under indexed meanings (`meaning-body`,
`margin-left: 1.42em`) is kept.
**Why:** human feedback: "ok this is awesome, mostly perfect ... keep original
style just drop the rail. its already in the i/ii section dont need this extra
indenting." Keeps jawikt's green/compact material language while recreating
SPJE3's rigid I/II → 1–5 → examples organization.
**Source:** human review of `docs/style-board/hierarchy-draft*.html`
(2026-12-18).

## D-013 — 2026-12-18 — Restore the vertical rail under I/II senses

**Decision:** Supersedes the rail-removal part of D-012: restore the vertical
`border-left` rail and its indentation on `sense-body` (`margin: .22em 0 0 .74em;
padding-left: .62em; border-left: var(--sp-hair-w) solid
var(--sp-accent-hair)`). The rest of the hierarchy-first layout from D-012
(sense header strips, meaning badges, example pairs, flush top-level blocks)
stands unchanged.
**Why:** human feedback after seeing the no-rail build: "actually i like the
rail version from before better, go back to that."
**Source:** human review 2026-12-18.
