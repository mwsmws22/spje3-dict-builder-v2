# FEAT-002 — Hierarchy-first SPJE3 layout (rail kept)

- Status: done
- Requested: 2026-12-18 (human)
- Source: human review of `docs/style-board/hierarchy-draft.html` + rail variants (`hierarchy-draft-variants.html`)

## Request
Diverge the rendering organization from jawikt's flat POS sections and recreate
SPJE3's rigid I/II → 1–5 → examples hierarchy while keeping jawikt's green /
compact design language. After reviewing drafts: keep the original draft style
with the vertical rail (initially dropped, then restored after human review:
"actually i like the rail version from before better, go back to that").

## Wanted behaviour
- One article card per entry; I/II are header strips with a hairline.
- Numbered meanings (1–5) are nested badges under I/II; examples hang under
  their meaning/sense as JP then EN lines.
- Vertical green rail + indent on `sense-body` under each I/II header strip
  (restored per D-013); top-level blocks stay flush-left.
- Green palette/tokens, card, chips, badges, example rail, bold/italic accents
  unchanged from the draft.

## Acceptance
- [x] `src/render/sc.ts` emits the hierarchy-first structure.
- [x] `src/render/styles.css` updated (rail restored on `sense-body`), CSS lint
      bijection passes.
- [x] Corpus render/row goldens refrozen; tests/verify pass.
- [x] `docs/STYLE.md` + `docs/DECISIONS.md` (D-012, D-013) updated; style board
      regenerated.

## Build (builder fills in)
- Implementation (Constitution Art. 5 order): roles enum -> styles.css -> sc.ts -> render tests -> corpus freeze -> docs/style board.
- General rule (rule + data class + class size): all `Sense` nodes render as header strips, all `Meaning` nodes as badge/definition blocks, all `Example` nodes as JP/EN pairs; class = every entry (48,047 in full build), no word-specific cases.
- Regression (existing frozen corpus case(s) and/or test file + test; case meta `covers` + `features` filled): corpus cases `sense-ai-no-ko`, `ruby-aikata`, `heading-reading-computer`, `heading-multi-aigamo`, `deinflect-oou`, `image-aun`, `promote-korikatamaru`, `repair-kakushin`; tests `tests/render.test.ts` ("emits data-sc-sp roles and no inline styles"), `tests/snapshot.test.ts` ("renders I/II sense header strips with nested body"), `tests/css-lint.test.ts` ("passes the shipped stylesheet").
- Docs updated: STYLE, DECISIONS D-012 + D-013, TYPES not affected, style-board
  green.html + hierarchy-draft.html restored to the rail version.
- Branch/commit: `unit/STYLE-HIERARCHY`.
