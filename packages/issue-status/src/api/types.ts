import type { UserConfig } from "vite";

type BaseComponentType = {
  id: string;
  name: string;
  status:
    | "operational"
    | "degradedPerformance"
    | "partialOutage"
    | "majorOutage"
    | "unknown";
};

export type ComponentType = BaseComponentType & {
  children?: BaseComponentType[];
};

export type IncidentType = {
  id: string;
  title: string;
  description: string;
  active: boolean;
  scheduled: boolean;
  createdAt: string;
};

/** The status data a provider returns. */
export type StatusData = {
  /** Components and their current status. */
  components: ComponentType[];
  /** Ongoing incidents and maintenance (`active: true`) plus recently resolved ones. */
  incidents: IncidentType[];
};

/**
 * A point-in-time copy of a status page's data. This is what the page renders,
 * what static builds inline, and what `status.json` contains.
 *
 * Fields may be added within a schema version; removing or changing one bumps it.
 */
export type StatusSnapshot = StatusData & {
  schemaVersion: 1;
  /** ISO time the data was read from the provider. */
  generatedAt: string;
};

export type Runtime = "node" | "browser";

/** Passed to {@link Provider.load} on every call. */
export type ProviderContext = {
  /** Where the provider is running: `node` at build time, `browser` on the page. */
  runtime: Runtime;
  /**
   * Environment variables. Populated from `process.env` at build time and empty in
   * the browser, so secrets read from here never end up in the page.
   */
  env: Record<string, string | undefined>;
  signal?: AbortSignal;
};

/**
 * The data source behind a status page. Create one with `defineProvider`.
 * Keep implementations to `fetch` and plain data so they can run anywhere.
 */
export type Provider = {
  /** Reads the current components and incidents. */
  load: (context: ProviderContext) => Promise<StatusData> | StatusData;
  /** Where this provider can run. Defaults to both. */
  runtimes?: Runtime[];
  /** How long (ms) the browser treats data as fresh before refetching. */
  cacheTime?: number;
};

/**
 * When the provider is called.
 *
 * - `client`: in the visitor's browser on every page load.
 * - `static`: once, at build time. The data is inlined into the page and nothing is fetched at runtime.
 */
export type RenderMode = "client" | "static";

export type IssueStatusConfig = {
  /** Status page name, used for the page title and as the header when there's no logo. */
  name: string;
  /** Meta description for the page. */
  description?: string;
  /**
   * Favicon path, relative to the config file (e.g. `"./assets/favicon.svg"`).
   * Defaults to `public/favicon.{svg,png,ico,...}` if present.
   */
  favicon?: string;
  /**
   * Logo path, relative to the config file (e.g. `"./assets/logo.svg"`).
   * Defaults to `public/logo.{svg,png,...}` if present; otherwise `name` is shown.
   */
  logo?: string;
  /** Colours for the page. See "Themes" in the README. */
  theme?: Theme;
  /**
   * Path to a CSS file, relative to the config file, loaded after the default styles.
   * For anything `theme` doesn't cover, such as fonts.
   */
  css?: string;
  provider: Provider;
  /**
   * When the provider is called: `client` or `static`. Defaults to `client`,
   * or `static` for providers that only run at build time.
   */
  render?: RenderMode;
  /**
   * Write the build-time snapshot to `status.json` next to the page, for other tools
   * to read. Defaults to `true`. Has no effect in `client` mode.
   */
  statusJson?: boolean;
  /**
   * How often (ms) an open page checks for new data. Off by default.
   * In `static` mode it reads `status.json`, so this helps when something
   * republishes that file; in `client` mode it calls the provider again.
   */
  refreshInterval?: number;
  /**
   * Extra [Vite options](https://vite.dev/config/), merged over issue-status's own,
   * e.g. `{ base: "/status/" }` or `{ plugins: [...] }`. You don't need a vite.config.
   */
  vite?: UserConfig;
};

/** Colours the page uses. Any CSS colour works. */
export type ThemeColors = {
  background?: string;
  foreground?: string;
  /** Panels: the component list and incidents. */
  card?: string;
  /** Skeletons, borders and closed incidents. */
  muted?: string;
  /** Dates and other secondary text. */
  mutedForeground?: string;
  operational?: string;
  degraded?: string;
  partialOutage?: string;
  majorOutage?: string;
  unknown?: string;
  /** Scheduled maintenance. */
  maintenance?: string;
};

export type Theme = {
  light?: ThemeColors;
  dark?: ThemeColors;
};

/** The config as the browser app receives it. */
export type ResolvedIssueStatusConfig = {
  name: string;
  description?: string;
  /** URL of the logo. The favicon is handled in the HTML. */
  logo?: string;
  render: RenderMode;
  refreshInterval?: number;
  /** Where an open static page checks for new data. */
  statusUrl?: string;
  /** Absent in `static` mode, where the provider never reaches the browser. */
  provider?: Provider;
};
