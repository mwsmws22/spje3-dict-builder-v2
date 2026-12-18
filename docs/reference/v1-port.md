# Port notes from spje3 v1

Source (read-only reference): `~/git/spje3-dict-builder`.

Kept concretely:
- `dictTypes.ts` verbatim as gold domain schema.
- HTML rules from `headingParser`, `contentParser`, `exampleParser`,
  `rubyParser`, `anchorParser`, `entryRepairs`, `imageKanji`, `pjeBounds`:
  reading-only `<h3>`, nbsp+`<br>` headings, `・` expansion (1–4 terms),
  `<sup>×/▲</sup>` stripping, reading-only space/nbsp rejection, I/II vs 1–5
  section prefixes, `•`/`｜` examples, `KANJI(<font size="-3">…)` ruby,
  `#filepos` links, `(⇒コラム)` wrapper drop, コラム `《` skip, appendix stop at
  アーガイル, image-kanji glossary, かくしん DOM repair.
- Jitendex as rules oracle + reading sanity check (now local ref-index, D-005).
- Deinflection overrides map (`駆ける`→v1, `抉る`/`湿気る`/`熟す`→v5, `とある`→``,
  `伏せる`→v1).

Changed deliberately:
- No Express server / axios / `ApiClient`; in-process `.cache/ref-index.json`.
- Typed `ParseError(ReasonCode)` + per-entry quarantine + budgets instead of
  untyped throws that abort the build.
- New recursive content parse preserving deep examples and promoting nested
  sections to satisfy gold `Meaning.contents`.
- Uniform `tss` trim after section prefixes at all nesting levels.
- 3-artifact corpus goldens (entry/rows/render) via jawikt harness; old v1
  corpus copied to `corpus/legacy/` as reference only (D-007).
- Green CSS-role renderer (`data-sc-sp`) instead of inline styles.

Not ported (future-todo): コラム content parse, appendix parse, Term nesting
from HTML, cross-entry filepos link resolution.
