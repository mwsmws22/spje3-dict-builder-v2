#!/usr/bin/env node
/**
 * `visual` — regenerate the static green style-board page from the shipped
 * stylesheet + active corpus renders (docs/style-board/green.html).
 * Optional Playwright screenshot is skipped when not installed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stylePath = path.join(repoRoot, 'src/render/styles.css');
const corpusDir = path.join(repoRoot, 'corpus');
const outPath = path.join(repoRoot, 'docs/style-board/green.html');

const slugs = fs
  .readdirSync(corpusDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== 'legacy')
  .map((entry) => entry.name)
  .filter((slug) => fs.existsSync(path.join(corpusDir, slug, 'expected.render.html')))
  .sort();

const css = fs.readFileSync(stylePath, 'utf8');
const bodies = slugs
  .map((slug) => {
    const html = fs.readFileSync(path.join(corpusDir, slug, 'expected.render.html'), 'utf8').trim();
    return `<section class="case"><h2>${slug}</h2>${html}</section>`;
  })
  .join('\n');

const chrome = `:root{--font-size-no-units:14;--font-size:14px;--line-height:1.5;--list-padding1:1.4em;--list-padding2:2.4em;--text-color:#222;--background-color:#fff;--link-color:#1f8a4c;}
:root[data-theme="dark"]{--text-color:#e8e8e8;--background-color:#1b1b1b;--link-color:#5cc98a;}
body{margin:0;font-family:"Noto Sans JP","Hiragino Sans",sans-serif;font-size:14px;line-height:1.5;color:var(--text-color);background:var(--background-color);}
main{max-width:720px;margin:0 auto;padding:24px 16px 64px;}
h1{font-size:1.1rem;margin:0 0 4px;}
.sub{color:#888;font-size:.8rem;margin:0 0 24px;}
.case{margin:0 0 28px;padding:14px 16px;border:1px solid color-mix(in srgb,var(--text-color) 14%,transparent);border-radius:10px;}
.case h2{font-size:.8rem;color:#888;margin:0 0 10px;font-weight:600;letter-spacing:.02em;}
.structured-content{display:block;}`;

const html = `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SPJE3 v2 — green style board</title>
<style>${chrome}\n${css}</style>
</head>
<body>
<main>
<h1>SPJE3 v2 — green style board</h1>
<p class="sub">Static light-theme reference (shipped <code>src/render/styles.css</code> + real corpus renders). Dark/light Yomitan behavior is via CSS variables + color-mix. Human visual sign-off pending.</p>
${bodies}
</main>
</body>
</html>
`;
fs.writeFileSync(outPath, html, 'utf8');
console.log(`visual: wrote ${path.relative(repoRoot, outPath)} (${slugs.length} cases, ${html.length} bytes)`);
