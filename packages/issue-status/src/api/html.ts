import type { StatusSnapshot, Theme, ThemeColors } from "./types";

/** Id of the `<script type="application/json">` holding a static page's snapshot. */
export const SNAPSHOT_ELEMENT_ID = "issue-status-snapshot";

/** Id of the `<script type="application/json">` holding details set by {@link customizePage}. */
export const PAGE_ELEMENT_ID = "issue-status-page";

export const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** `majorOutage: "red"` becomes `--major-outage: red;` */
const themeVariables = (colors: ThemeColors = {}) =>
  Object.entries(colors)
    .map(([key, value]) => {
      if (/[;{}<>]/.test(value)) {
        throw new Error(
          `[issue-status] \`theme\` colour "${key}" has an invalid value: ${value}`,
        );
      }
      return `--${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}: ${value};`;
    })
    .join(" ");

/** CSS that overrides the default colours with the config's theme. */
export const themeCss = (theme: Theme): string => {
  const light = themeVariables(theme.light);
  const dark = themeVariables(theme.dark);
  return [
    light && `:root { ${light} }`,
    dark && `@media (prefers-color-scheme: dark) { :root { ${dark} } }`,
  ]
    .filter(Boolean)
    .join("\n");
};

/** JSON that is safe inside a `<script>`: escaping "<" keeps "</script>" from ending it. */
export const serializeJson = (value: unknown): string =>
  JSON.stringify(value).replace(/</g, "\\u003c");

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
    (_, open: string, close: string) => open + serializeJson(snapshot) + close,
  );
};

/** Details of one status page, for {@link customizePage}. */
export type PageDetails = {
  name: string;
  description?: string;
  /** URL of the logo. `name` is shown when there isn't one. */
  logo?: string;
  /** URL of the favicon. */
  favicon?: string;
  theme?: Theme;
  /** Where open pages check for new data. Defaults to `status.json` next to the page. */
  statusUrl?: string;
};

/**
 * Gives a built static page another name, look and data source, so one build can
 * serve many status pages. Use it with {@link replaceSnapshot}.
 */
export const customizePage = (
  html: string,
  { name, description, logo, favicon, theme, statusUrl }: PageDetails,
): string => {
  const css = theme && themeCss(theme);
  const head = [
    `<title>${escapeHtml(name)}</title>`,
    `<script type="application/json" id="${PAGE_ELEMENT_ID}">${serializeJson({ name, logo, statusUrl })}</script>`,
    description &&
      `<meta name="description" content="${escapeHtml(description)}">`,
    favicon && `<link rel="icon" href="${escapeHtml(favicon)}">`,
  ]
    .filter(Boolean)
    .join("\n    ");

  return (
    html
      .replace(/<meta name="description"[^>]*>\s*/, "")
      .replace(/<link rel="icon"[^>]*>\s*/, "")
      .replace(/<title>[^<]*<\/title>/, () => head)
      // Last in the head, so it beats a theme the page was built with.
      .replace("</head>", () =>
        css ? `<style>${css}</style></head>` : "</head>",
      )
  );
};
