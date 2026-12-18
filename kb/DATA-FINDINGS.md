# DATA-FINDINGS — what the SPJE3 HTML actually looks like

Append-only facts, each with: date, count (and whether from full build or
sample), 2–3 sample words, and the code/rule it affected. Agents update this
whenever a boundary breaks (Constitution Art. 6). Keep entries ≤ 6 lines.

---

- 2026-12-18 · Source baseline `input/PJE/PJE.html`: 51,452 `<idx:entry>` chunks (split on `<hr>`); `<mbp:frameset>` present; `<idx:infl>` on 30,746 entries (noisy inflected/example strings — not used as rule source; F5).
- 2026-12-18 · Preamble `PJE-intro.html` (凡例): 見出し語 / 慣用表現 / 合成語 / 語義の分類と定義 / 訳語 / 用例 / 用法注記 / 発音 / コラム / 検索上の注意 / かっこと記号; I=原義 / II=比喩, 1–5 meanings, 〔〕 definition brackets, (( )) usage markers, ▼ notes, ⇒/◇ refs, ｜ example separator, `・` variants, `<sup>×/▲</sup>` notation.
- 2026-12-18 · Full build (D-006 baseline): scanned 48,421/51,452 chunks before appendix stop; 48,047 entries/rows; quarantine 1,522 — RUBY_UNEXPECTED 798 (samples あいいれない, あいこく, あいまい), CONTENT_UNEXPECTED 343 (あおぎたてる, あか, あかい), EXAMPLE_UNEXPECTED 251 (あいず, あがり, あくしゅう), ANCHOR_UNEXPECTED 130 (あし, あたらない, う゗ん).
- 2026-12-18 · Full-build warnings: 43,427 — NO_REF_RULES 40,219 (ああ, アーカイブ, アーク灯: Jitendex has reading but zero rules, mostly nouns), NO_REF_READING 3,178 (ああいう, アートフラワー), SKIPPED_COLUMN 28 (いえ, いりょう, うちゅうかいはつ), MULTI_REF_RULES 2 (座す, 坐す).
- 2026-12-18 · コラム entries: 28 reading-only `<h3>` entries containing `《` (家・住居, 医療, 宇宙開発 …); skipped with SKIPPED_COLUMN (D-009/F2).
- 2026-12-18 · Appendix boundary: `<h3>アーガイル</h3>` has `<idx:orth value="アゕガイル">` (U+30F5 small カ, not ー); parsing stops there (D-009/F1); `corpus/appendix-argyle`.
- 2026-12-18 · Image-kanji glossary: 46 image keys in `resources/image-kanji-glossary.json`; legacy corpus cases `aun`, `hyousou`, `biteikotsu` contain `<img>` glyphs (`corpus/image-aun`).
- 2026-12-18 · かくしん: `<h3>かくしん <br></h3>` drops 核心; `<idx:iform value="核心"/>` present. Only DOM repair exception (D-003, `corpus/repair-kakushin`).
- 2026-12-18 · Jitendex ref-index (full zip, 211 term banks): 402,573 spellings / 416,848 entries from 418,985 rows; rules examples 凝り固まる→v5, 覆う→v5; 下げ/開院/合いの子 have reading but rules [].
- 2026-12-18 · Legacy v1 corpus: 23 cases copied to `corpus/legacy/`; `legacy:diff` = 18 identical, 5 differ (ai-no-ko/asaban-style leading-space trim only; ashiato/kaiin/oou preserved deep examples or promoted nested Meanings; korikatamaru promoted nested I/II to top-level). No parse errors.
- 2026-12-18 · Active corpus cases: 10 (8 parsed + 2 no-entry: `column-ie` SKIPPED_COLUMN, `appendix-argyle` APPENDIX_STOP); every rule id in `src/model/rules.ts` covered (`coverage:strict` PASS).
- 2026-12-18 · RUBY_UNEXPECTED fix (D-014/D-015): 798 ruby quarantines fixed (454 rest-whitespace + 344 bold-headword ruby) + 251 old EXAMPLE_UNEXPECTED and 791 newly reachable example-ruby entries fixed by `Example.jp: Text[]` (samples あいこく, あじつけ, いいくるめる, 曖昧/あいまい, うり). Full build: 49,156 entries/rows from 48,421 scanned chunks; quarantine 481 — CONTENT_UNEXPECTED 345 (samples ひょうほん, リンパ among 8 newly reachable), ANCHOR_UNEXPECTED 136 (samples き, こころ, じょうじる, て, め, われ). Warnings 44,299.
