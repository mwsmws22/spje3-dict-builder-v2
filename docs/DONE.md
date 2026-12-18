# DONE — tickets resolved

Tickets consumed from `docs/issues/` + `docs/features/`; every fix is backed by
a frozen active corpus case and the full jawikt regime gates.

## Bootstrap (2026-12-18)

| ID | State | What changed | Notes / decision |
|---|---|---|---|
| FEAT-001 | ✅ done | Fresh v2 repo: shared `yomitan-dict-common` pinned; gold `dictTypes.ts` + strict Zod mirror + parent-free serialise; strict recursive SPJE3 parser with reason codes/quarantine/budgets; green `data-sc-sp` renderer + `styles.css`; local Jitendex ref-index (no server); jawikt scripts/docs/corpus/budgets/tests; legacy v1 corpus kept reference-only. | D-001…D-011; 10 active corpus cases cover 18 rules; full build 48,047 entries / 1,522 quarantine / 43,427 warnings; `legacy:diff` 18 identical / 5 improved; `verify` PASS. |
| FEAT-002 | ✅ done | Hierarchy-first renderer: one article card, `blocks > sense(I/II) > sense-body > meaning > examples`, hairline sense-head strips, 1–5 badges, JP/EN example lines; vertical rail + indent kept under I/II strips (restored per D-013). | D-012 + D-013; CSS/roles/sc replaced; 8 corpus render+row goldens refrozen; `verify` PASS. |
