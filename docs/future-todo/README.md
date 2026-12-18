# Future TODO (explicitly OUT of v1 scope — do not implement)

Promoting anything here is a **human decision** (Constitution Art. 10).

## F1 — Appendix entries (人名・地名) — stop at アーガイル

`src/parse/bounds.ts` stops at `<h3>アーガイル</h3>` (orth `アゕガイル`).
The trailing appendix sections (proper names / place names etc.) are not
parsed. Needs: appendix scope decision, heading/reading rules, probably a
low-priority or separate dictionary.

## F2 — コラム (28 thematic columns)

Reading-only `<h3>` entries whose HTML contains `《` are skipped with
`SKIPPED_COLUMN` (e.g. 家・住居, 医療, 宇宙開発). Needs: column layout parse
(`《…》` body, vocabulary lists) into the domain model or a separate column
dictionary.

## F3 — `Term` (訳語) nesting from HTML

`dictTypes.ts` defines `Term` (`jp` + `en` + optional nested contents), but
the current HTML parse leaves translations inline in `Text` runs, same as v1.
Needs: a verified rule for extracting JP/EN translation pairs from definitions
before producing `Term` nodes.

## F4 — Cross-entry `#filepos` link resolution

`Text.link` stores `Heading{term,reading}` from the anchor text; `filepos`
targets are not resolved to actual headwords (same as v1). Needs: two-pass
filepos id → heading index.

## F5 — Reading/deinflection enrichment from `<idx:infl>`

`<idx:infl>` carries 30,746 entries' inflected form strings (noisy, includes
example fragments) and is not used as a rule source. Jitendex ref-index + v1
override map supply rules. Needs: decide whether to infer classes from PJE
headings/inflections when Jitendex misses a word.
