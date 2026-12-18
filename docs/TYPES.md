# TYPES.md — generated rule table

Do not edit by hand. Regenerate with `npm run docs:types`.

| rule id | description |
| --- | --- |
| R-HEADING-READING | reading-only <h3> yields term === reading |
| R-HEADING-BR | reading nbsp + <br> + kanji term(s) yields Heading(s) |
| R-HEADING-MULTI | ・-split kanji headings expand to multiple entries sharing contents |
| R-HEADING-NOTATION | heading <sup>×/▲</sup> notation marks are dropped |
| R-SENSE-NUMERAL | bold I / II becomes a Sense numeral (原義 / 比喩) |
| R-MEANING-INDEX | bold 1–5 becomes a Meaning index |
| R-MEANING-PLAIN | unnumbered blockquote becomes an unindexed Meaning |
| R-EXAMPLE | • / ｜ lines become Example jp + en Text[] runs (inline ruby preserved) |
| R-TEXT-STYLE | nested <b>/<i> runs become Text.style bold/italic |
| R-TEXT-RUBY | KANJI(<font size="-3">reading</font>) becomes Text.ruby (plain, bold/link base, example runs) |
| R-TEXT-LINK | #filepos anchors become Text.link Heading; コラム links drop |
| R-COLUMN-SKIP | コラム headings are skipped with SKIPPED_COLUMN warning |
| R-APPENDIX-STOP | parsing stops at the アーガイル appendix boundary |
| R-IMAGE-KANJI | <img> glyphs resolve through the image-kanji glossary |
| R-HEADING-REPAIR | known-bad source headings are repaired in the DOM before parsing |
| R-SECTION-PROMOTE | nested Sense/Meaning under a Meaning is promoted to top-level Section[] (never dropped) |
| R-DEINFLECT-REF | term-row deinflection rules come from the local Jitendex ref-index (no server) |
| R-SERIALIZE-PARENT | cyclic parent pointers are omitted from corpus JSON |
