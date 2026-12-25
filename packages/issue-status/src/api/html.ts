import type { StatusSnapshot } from "./types";

/** Id of the `<script type="application/json">` holding a static page's snapshot. */
export const SNAPSHOT_ELEMENT_ID = "issue-status-snapshot";

/** JSON that is safe inside a `<script>`: escaping "<" keeps "</script>" from ending it. */
export const serializeSnapshot = (snapshot: StatusSnapshot): string =>
  JSON.stringify(snapshot).replace(/</g, "\\u003c");

/**
 * Swaps the data in a built static page, without rebuilding it.
 *
 * Takes the `index.html` from a `render: "static"` build and returns it showing
 * `snapshot`. Uses no Node APIs, so it runs in edge functions and workers too.
 *
 * @example
 * const html = replaceSnapshot(builtHtml, snapshot);
 */
export const replaceSnapshot = (
  html: string,
  snapshot: StatusSnapshot,
): string => {
  const element = new RegExp(
    `(<script\\b[^>]*\\bid="${SNAPSHOT_ELEMENT_ID}"[^>]*>)[^<]*(</script>)`,
  );

  if (!element.test(html)) {
    throw new Error(
      `[issue-status] This page has no snapshot to replace. Build it with render: "static".`,
    );
  }

  // A function, because "$&" and friends in incident text are special in a replacement string.
  return html.replace(
    element,
    (_, open: string, close: string) =>
      open + serializeSnapshot(snapshot) + close,
  );
};
