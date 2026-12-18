/**
 * Type declarations for the `snapshot` harness (`scripts/snapshot.mjs`), so the
 * typed test suites can import `renderStructuredContent` without dropping to
 * `any`. The `.mjs` implementation is intentionally untyped (it loads Yomitan's
 * plain-JS generator); this file pins the two-entry-point surface tests use.
 */

/** Render a StructuredContent node to normalised HTML. */
export function renderStructuredContent(content: unknown, dictionary?: string): Promise<string>;

/** Import Yomitan's StructuredContentGenerator once (stub imports wired in). */
export function loadStructuredContentGenerator(): Promise<unknown>;
