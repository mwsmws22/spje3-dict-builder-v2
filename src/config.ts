import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const paths = {
  repoRoot: REPO_ROOT,
  inputHtml: path.join(REPO_ROOT, 'input/PJE/PJE.html'),
  introHtml: path.join(REPO_ROOT, 'input/PJE/PJE-intro.html'),
  jitendexZip: path.join(REPO_ROOT, 'input/Jitendex/jitendex-yomitan-2025-07-05.zip'),
  refIndex: path.join(REPO_ROOT, '.cache/ref-index.json'),
  imageGlossary: path.join(REPO_ROOT, 'resources/image-kanji-glossary.json'),
  corpusDir: path.join(REPO_ROOT, 'corpus'),
  legacyCorpusDir: path.join(REPO_ROOT, 'corpus/legacy'),
  budgetsDir: path.join(REPO_ROOT, 'budgets'),
  outDir: path.join(REPO_ROOT, 'out'),
  distDir: path.join(REPO_ROOT, 'out/dist'),
  quarantineDir: path.join(REPO_ROOT, 'out/quarantine'),
  warningsDir: path.join(REPO_ROOT, 'out/warnings'),
  statsPath: path.join(REPO_ROOT, 'out/stats.json'),
} as const;

export type ProfileName = 'all' | 'corpus' | 'sample';

export const DEFAULT_SAMPLE_N = 2000;

/** Hand-picked orth list for a tiny subset build (`npm run build -- --filter …`). */
export const MANUAL_FILTER: readonly string[] = ['あいのこ'];

/** Deinflection rule overrides ported from spje3's builder (D-007). */
export const DEINFLECTION_OVERRIDES: ReadonlyMap<string, string> = new Map([
  ['駆ける', 'v1'],
  ['抉る', 'v5'],
  ['湿気る', 'v5'],
  ['熟す', 'v5'],
  ['とある', ''],
  ['伏せる', 'v1'],
]);

export const DICTIONARY_TITLE = 'プログレッシブ和英中辞典 第3版';
export const DICTIONARY_FILE_STEM = 'spje3-v2';
