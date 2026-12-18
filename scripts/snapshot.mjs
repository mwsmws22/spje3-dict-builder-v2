#!/usr/bin/env node
/**
 * Snapshot harness: render a StructuredContent node to stable, normalised HTML
 * using Yomitan's own StructuredContentGenerator inside jsdom.
 *
 * The generator's three bare-ish relative imports (display-content-manager,
 * anki-template-renderer-content-manager, text-utilities) are redirected to the
 * stubs under scripts/preview/stubs/ via a process-local ESM resolve hook, exactly
 * like spje3's import-map does in the browser.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const yomitanDir = path.join(repoRoot, '.cache/yomitan');
const generatorPath = path.join(
  yomitanDir,
  'ext/js/display/structured-content-generator.js',
);
const generatorUrl = pathToFileURL(generatorPath).href;
const stubsDir = path.join(repoRoot, 'scripts/preview/stubs');

/** Specifier (from the generator) → stub file name in scripts/preview/stubs/. */
const STUB_IMPORTS = new Map([
  ['../display/display-content-manager.js', 'display-content-manager.js'],
  [
    '../templates/anki-template-renderer-content-manager.js',
    'anki-template-renderer-content-manager.js',
  ],
  ['../language/text-utilities.js', 'text-utilities.js'],
]);

/**
 * Minimal content manager, mirroring spje3's PreviewContentManager. The stub
 * classes above exist so the generator's `instanceof` checks see distinct
 * classes; this object is what actually receives the link/media calls.
 */
class PreviewContentManager {
  prepareLink(element, href, internal) {
    element.href = href;
    if (!internal) {
      element.target = '_blank';
      element.rel = 'noreferrer noopener';
    }
  }

  loadMedia() {}

  unloadAll() {}
}

function yomitanExists() {
  return fs.existsSync(generatorPath);
}

function ensureYomitan() {
  if (yomitanExists()) return;
  const ensureScript = path.join(repoRoot, 'scripts/ensure-yomitan.mjs');
  execFileSync(process.execPath, [ensureScript], { stdio: 'inherit' });
}

let generatorModule = null;
let generatorImport = null;

/**
 * Import Yomitan's StructuredContentGenerator once, with the stub imports wired
 * in. Returns a cached promise so tests and later tools share one module graph.
 */
export function loadStructuredContentGenerator() {
  if (generatorModule !== null) return Promise.resolve(generatorModule);
  if (generatorImport === null) {
    generatorImport = (async () => {
      ensureYomitan();
      const hooks = registerHooks({
        resolve(specifier, context, nextResolve) {
          const parent = context.parentURL;
          if (
            parent !== undefined &&
            parent.endsWith('/ext/js/display/structured-content-generator.js')
          ) {
            const stubName = STUB_IMPORTS.get(specifier);
            if (stubName !== undefined) {
              return {
                url: pathToFileURL(path.join(stubsDir, stubName)).href,
                shortCircuit: true,
              };
            }
          }
          return nextResolve(specifier, context);
        },
      });
      try {
        generatorModule = await import(generatorUrl);
        return generatorModule;
      } finally {
        hooks.deregister();
      }
    })();
  }
  return generatorImport;
}

function withWindowLocation(window, fn) {
  const hadLocation = Object.hasOwn(globalThis, 'location');
  const previousLocation = globalThis.location;
  globalThis.location = window.location;
  try {
    return fn();
  } finally {
    if (hadLocation) {
      globalThis.location = previousLocation;
    } else {
      delete globalThis.location;
    }
  }
}

/**
 * Render a StructuredContent node to normalised HTML (jsdom's HTML serializer:
 * double-quoted attributes, fixed attribute order, void elements handled).
 * @param {unknown} content StructuredContent node (string, array, or element object)
 * @param {string} dictionary Dictionary name used in the generator
 * @returns {Promise<string>}
 */
export async function renderStructuredContent(content, dictionary = 'spje3-dict-builder-v2') {
  const { StructuredContentGenerator } = await loadStructuredContentGenerator();
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>');
  const { document } = dom.window;
  const generator = new StructuredContentGenerator(
    new PreviewContentManager(),
    document,
    dom.window,
  );
  return withWindowLocation(dom.window, () => {
    const node = generator.createStructuredContent(content, dictionary);
    return node.outerHTML;
  });
}

async function main() {
  const raw = process.argv[2];
  if (raw === undefined) {
    console.error('Usage: snapshot \'<structured-content-json>\'');
    process.exitCode = 1;
    return;
  }
  let content;
  try {
    content = JSON.parse(raw);
  } catch (error) {
    console.error(
      `snapshot: invalid JSON argument: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
    return;
  }
  process.stdout.write(`${await renderStructuredContent(content)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
