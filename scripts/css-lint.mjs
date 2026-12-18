#!/usr/bin/env node
/**
 * `lint:css` — enforce the styles.css contract via the shared common linter.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lintCss } from '@mwsmws22/yomitan-dict-common';
import { KIND_VALUES, ROLE_VALUES } from '../src/render/roles.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CSS_PATH = path.join(repoRoot, 'src/render/styles.css');
const MAX_CSS_BYTES = 6 * 1024;

function main() {
  let css;
  try {
    css = fs.readFileSync(CSS_PATH, 'utf8');
  } catch (error) {
    console.error(`lint:css: cannot read ${CSS_PATH}: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
    return;
  }
  const result = lintCss(css, {
    roleValues: ROLE_VALUES,
    kindValues: KIND_VALUES,
    prefix: 'sp',
    maxBytes: MAX_CSS_BYTES,
  });
  if (result.size > MAX_CSS_BYTES) {
    console.error(`lint:css: styles.css is ${result.size} bytes, over the ${MAX_CSS_BYTES}-byte cap`);
  }
  for (const error of result.errors) console.error(`lint:css: ${error}`);
  if (!result.ok || result.size > MAX_CSS_BYTES) process.exitCode = 1;
}

main();
