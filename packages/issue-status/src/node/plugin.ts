import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import {
  normalizePath,
  runnerImport,
  type HtmlTagDescriptor,
  type Plugin,
  type PluginOption,
  type ResolvedConfig,
} from "vite";
import { serializeSnapshot, SNAPSHOT_ELEMENT_ID } from "../api/html";
import { loadSnapshot, resolveRenderMode } from "../api/snapshot";
import type {
  IssueStatusConfig,
  RenderMode,
  StatusSnapshot,
  Theme,
  ThemeColors,
} from "../api/types";

export type IssueStatusPluginOptions = {
  /**
   * Path to the issue-status config file, relative to the Vite root.
   * Defaults to the first `issue-status.config.{ts,mts,js,mjs}` found in the root.
   */
  configFile?: string;
  /**
   * Called in dev when the config file (or anything it imports) changes.
   * Defaults to restarting the Vite server.
   */
  onConfigChange?: () => void | Promise<void>;
};

const CONFIG_FILE_NAMES = [
  "issue-status.config.ts",
  "issue-status.config.mts",
  "issue-status.config.js",
  "issue-status.config.mjs",
];

const ASSET_EXTENSIONS = [
  "svg",
  "png",
  "ico",
  "webp",
  "avif",
  "jpg",
  "jpeg",
  "gif",
];

const MIME_TYPES: Record<string, string> = {
  svg: "image/svg+xml",
  png: "image/png",
  ico: "image/x-icon",
  webp: "image/webp",
  avif: "image/avif",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
};

export const VIRTUAL_CONFIG_ID = "virtual:issue-status/config";
const RESOLVED_VIRTUAL_CONFIG_ID = "\0" + VIRTUAL_CONFIG_ID;
const ENTRY_ID = "/@issue-status/main.tsx";
/** Marks the browser's import of the user's config, which drops its `vite` key. */
const CLIENT_QUERY = "?issue-status-client";

/** This package's root, whether running from dist/ or src/node/. */
const packageRoot = (() => {
  let dir = path.dirname(fileURLToPath(import.meta.url));
  while (!fs.existsSync(path.join(dir, "package.json"))) {
    const parent = path.dirname(dir);
    if (parent === dir)
      throw new Error("[issue-status] package root not found");
    dir = parent;
  }
  return dir;
})();

/** Absolute path of the app's browser entry, inside this package. */
const appEntry = path.join(packageRoot, "src", "main.tsx");

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const INDEX_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="${ENTRY_ID}"></script>
  </body>
</html>
`;

type Asset = {
  /** Absolute file path. */
  file: string;
  /** Whether the file lives in Vite's publicDir (served as-is, not hashed). */
  public: boolean;
};

type Loaded = {
  configFile: string;
  config: IssueStatusConfig;
  render: RenderMode;
  dependencies: string[];
  logo?: Asset;
  favicon?: Asset;
  css?: string;
};

const findConfigFile = (root: string, configFile?: string) => {
  if (configFile) {
    const file = path.resolve(root, configFile);
    if (!fs.existsSync(file)) {
      throw new Error(`[issue-status] Config file not found: ${file}`);
    }
    return file;
  }

  const file = CONFIG_FILE_NAMES.map((name) => path.join(root, name)).find(
    (file) => fs.existsSync(file),
  );

  if (!file) {
    throw new Error(
      `[issue-status] No config file found in ${root}. Create one of: ${CONFIG_FILE_NAMES.join(", ")}`,
    );
  }

  return file;
};

/** Resolves a path from the config file, which must exist. */
const resolveFile = (field: string, value: string, configFile: string) => {
  const file = path.resolve(path.dirname(configFile), value);

  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    throw new Error(
      `[issue-status] \`${field}\` in ${path.basename(configFile)} points to "${value}", but ${file} does not exist. Paths are relative to the config file.`,
    );
  }

  return file;
};

/**
 * Resolves `logo` or `favicon`. Explicit values are paths relative to the config
 * file and must exist. When omitted, falls back to `public/<name>.*`.
 */
const resolveAsset = (
  field: "logo" | "favicon",
  value: string | undefined,
  configFile: string,
  publicDir: string | false,
): Asset | undefined => {
  if (value !== undefined) {
    const file = resolveFile(field, value, configFile);

    return {
      file,
      public:
        publicDir !== false && !path.relative(publicDir, file).startsWith(".."),
    };
  }

  if (publicDir === false) {
    return undefined;
  }

  const file = ASSET_EXTENSIONS.map((ext) =>
    path.join(publicDir, `${field}.${ext}`),
  ).find((file) => fs.existsSync(file));

  return file ? { file, public: true } : undefined;
};

export type ImportedConfig = {
  configFile: string;
  config: IssueStatusConfig;
  /** Files the config imports, for watching. */
  dependencies: string[];
};

/** Finds, imports and validates the issue-status config in `root`. */
export const importIssueStatusConfig = async (
  root: string,
  configFileOption?: string,
): Promise<ImportedConfig> => {
  const configFile = findConfigFile(root, configFileOption);

  // runnerImport resolves a dev config, which sets NODE_ENV=development if it's
  // unset. Restore it, or a later production build would bundle dev React.
  const nodeEnv = process.env.NODE_ENV;
  const { module, dependencies } = await runnerImport<{
    default?: IssueStatusConfig;
  }>(configFile, { root, configFile: false, logLevel: "error" }).finally(() => {
    if (nodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = nodeEnv;
  });

  const config = module.default;

  if (!config || typeof config !== "object") {
    throw new Error(
      `[issue-status] ${configFile} must \`export default defineConfig({ ... })\`.`,
    );
  }
  if (typeof config.name !== "string" || !config.name) {
    throw new Error(`[issue-status] \`name\` is required in ${configFile}.`);
  }
  if (!config.provider) {
    throw new Error(
      `[issue-status] \`provider\` is required in ${configFile}.`,
    );
  }
  if (typeof config.provider.load !== "function") {
    throw new Error(
      `[issue-status] The provider in ${configFile} has no \`load()\` function. Providers now return all their data from one \`load()\` call: see "Custom providers" in the README.`,
    );
  }

  return {
    configFile,
    config,
    dependencies: dependencies.map((dep) => path.resolve(root, dep)),
  };
};

const loadIssueStatusConfig = async (
  root: string,
  publicDir: string | false,
  options: IssueStatusPluginOptions,
): Promise<Loaded> => {
  const { configFile, config, dependencies } = await importIssueStatusConfig(
    root,
    options.configFile,
  );

  const render = resolveRenderMode(config.provider, config.render);

  if (
    render === "static" &&
    config.refreshInterval &&
    config.statusJson === false
  ) {
    throw new Error(
      `[issue-status] \`refreshInterval\` reads status.json in static mode, so it can't be used with \`statusJson: false\`.`,
    );
  }

  return {
    configFile,
    config,
    render,
    dependencies,
    logo: resolveAsset("logo", config.logo, configFile, publicDir),
    favicon: resolveAsset("favicon", config.favicon, configFile, publicDir),
    css: config.css && resolveFile("css", config.css, configFile),
  };
};

type Node = {
  type: string;
  start: number;
  end: number;
  [key: string]: unknown;
};

/**
 * Removes the `vite` property from the config object exported by `code`, so Vite
 * options (and any plugins they construct) don't end up in the browser bundle.
 * Handles `export default defineConfig({...})`, `export default {...}` and
 * `const config = ...; export default config`. Returns undefined when unchanged.
 */
export const stripViteKey = (
  code: string,
  program: { body: Node[] },
): string | undefined => {
  const unwrap = (node: Node | undefined): Node | undefined => {
    if (!node) return undefined;
    if (node.type === "ObjectExpression") return node;
    if (node.type === "CallExpression")
      return unwrap((node.arguments as Node[])[0]);
    if (node.type === "TSAsExpression" || node.type === "TSSatisfiesExpression")
      return unwrap(node.expression as Node);
    if (node.type === "Identifier") {
      for (const statement of program.body) {
        const declaration =
          statement.type === "ExportNamedDeclaration"
            ? (statement.declaration as Node | null)
            : statement;
        if (declaration?.type !== "VariableDeclaration") continue;
        for (const declarator of declaration.declarations as Node[]) {
          if ((declarator.id as Node & { name?: string }).name === node.name) {
            return unwrap(declarator.init as Node);
          }
        }
      }
    }
    return undefined;
  };

  const exported = program.body.find(
    (node) => node.type === "ExportDefaultDeclaration",
  );
  const object = unwrap(exported?.declaration as Node | undefined);
  const property = (object?.properties as Node[] | undefined)?.find(
    (prop) =>
      prop.type === "Property" &&
      !prop.computed &&
      ((prop.key as Node & { name?: string; value?: unknown }).name ===
        "vite" ||
        (prop.key as Node & { value?: unknown }).value === "vite"),
  );
  if (!property) return undefined;

  // Remove the property and its trailing comma, if any.
  let end = property.end;
  const rest = code.slice(end).match(/^\s*,/);
  if (rest) end += rest[0].length;
  return code.slice(0, property.start) + code.slice(end);
};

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
const themeCss = (theme: Theme) => {
  const light = themeVariables(theme.light);
  const dark = themeVariables(theme.dark);
  return [
    light && `:root { ${light} }`,
    dark && `@media (prefers-color-scheme: dark) { :root { ${dark} } }`,
  ]
    .filter(Boolean)
    .join("\n");
};

/** URL to reference a public file from the browser bundle or HTML. */
const publicUrl = (asset: Asset, publicDir: string) =>
  normalizePath(path.relative(publicDir, asset.file));

const corePlugin = (options: IssueStatusPluginOptions): Plugin => {
  let resolved: ResolvedConfig;
  let loaded: Loaded;
  /** The snapshot inlined into the page, if any, for status.json. */
  let snapshot: StatusSnapshot | undefined;

  /** Fetches the build-time snapshot, or undefined if this page doesn't get one. */
  const fetchSnapshot = async (): Promise<StatusSnapshot | undefined> => {
    const { render, config } = loaded;
    if (render !== "static") return undefined;

    try {
      return await loadSnapshot(config.provider, {
        runtime: "node",
        env: process.env,
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(
        `[issue-status] Couldn't load status data at build time (render: "static"): ${reason}`,
        { cause: error },
      );
    }
  };

  return {
    name: "issue-status",

    // Defaults only: anything set by the caller (the CLI's merged `vite` key, or a
    // vite.config when running Vite directly) wins.
    config: (userConfig) => ({
      base: userConfig.base ?? "./",
      build: {
        target: userConfig.build?.target ?? "esnext",
        emptyOutDir: userConfig.build?.emptyOutDir ?? true,
      },
      optimizeDeps: {
        entries: [appEntry],
      },
    }),

    async configResolved(config) {
      resolved = config;

      // The app and its dependencies (React etc.) belong to this package, so they may not
      // be resolvable from the user's root (e.g. with pnpm). Resolve them through us.
      // Vite falls back to the root if a package in the chain isn't found.
      const viaPackage = (dep: string) =>
        dep.includes(">") ? dep : `issue-status > ${dep}`;
      for (const optimizeDeps of [
        config.optimizeDeps,
        config.environments.client?.optimizeDeps,
      ]) {
        if (optimizeDeps?.include) {
          optimizeDeps.include = optimizeDeps.include.map(viaPackage);
        }
      }

      loaded = await loadIssueStatusConfig(
        config.root,
        config.publicDir || false,
        options,
      );
    },

    transform(code, id) {
      if (!id.endsWith(CLIENT_QUERY)) return;
      const stripped = stripViteKey(
        code,
        this.parse(code, { lang: "ts" }) as unknown as { body: Node[] },
      );
      return stripped === undefined ? undefined : { code: stripped, map: null };
    },

    resolveId(id) {
      if (id === VIRTUAL_CONFIG_ID) return RESOLVED_VIRTUAL_CONFIG_ID;
      if (id === ENTRY_ID) return appEntry;
      // Vite's default build input is <root>/index.html, which we provide virtually.
      if (id === path.join(resolved.root, "index.html")) return id;
    },

    load(id) {
      if (id === RESOLVED_VIRTUAL_CONFIG_ID) {
        const { configFile, config, render, logo, css } = loaded;
        const meta = JSON.stringify({
          name: config.name,
          description: config.description,
          render,
          refreshInterval: config.refreshInterval,
        });
        const lines: string[] = [];

        // Static pages never call the provider, so the config file (and any secrets
        // or server-only code it uses) stays out of the bundle.
        if (render === "static") {
          lines.push(`const provider = undefined;`);
        } else {
          lines.push(
            `import config from ${JSON.stringify(normalizePath(configFile) + CLIENT_QUERY)};`,
            `const provider = config.provider;`,
          );
        }

        // Imported here so it lands after the default styles.
        if (css) {
          lines.push(`import ${JSON.stringify(normalizePath(css))};`);
        }

        if (logo && !logo.public) {
          lines.push(
            `import logo from ${JSON.stringify(normalizePath(logo.file))};`,
          );
        } else if (logo) {
          lines.push(
            `const logo = import.meta.env.BASE_URL + ${JSON.stringify(publicUrl(logo, resolved.publicDir))};`,
          );
        } else {
          lines.push(`const logo = undefined;`);
        }

        lines.push(`export default { ...${meta}, logo, provider };`);
        return lines.join("\n");
      }

      if (id === path.join(resolved.root, "index.html")) {
        return INDEX_HTML;
      }
    },

    generateBundle() {
      if (snapshot && loaded.config.statusJson !== false) {
        this.emitFile({
          type: "asset",
          fileName: "status.json",
          source: JSON.stringify(snapshot, null, 2) + "\n",
        });
      }
    },

    transformIndexHtml: {
      // "pre" so Vite's HTML asset handling processes (and hashes) the favicon link.
      order: "pre",
      async handler() {
        const { config, favicon } = loaded;
        const tags: HtmlTagDescriptor[] = [
          { tag: "title", children: escapeHtml(config.name), injectTo: "head" },
        ];

        // The snapshot goes in the HTML rather than the JS bundle, so a page's data
        // can be replaced (e.g. by a hosting service) without rebuilding its code.
        // Runs per request in dev, so static pages refetch on every reload.
        snapshot = await fetchSnapshot();
        if (snapshot) {
          tags.push({
            tag: "script",
            attrs: { type: "application/json", id: SNAPSHOT_ELEMENT_ID },
            children: serializeSnapshot(snapshot),
            injectTo: "head",
          });
        }

        // Unlayered, so it beats the defaults in index.css whatever the order.
        const theme = config.theme && themeCss(config.theme);
        if (theme) {
          tags.push({ tag: "style", children: theme, injectTo: "head" });
        }

        if (config.description) {
          tags.push({
            tag: "meta",
            attrs: { name: "description", content: config.description },
            injectTo: "head",
          });
        }

        if (favicon) {
          const ext = path.extname(favicon.file).slice(1).toLowerCase();
          let href: string;

          if (favicon.public) {
            href = `%BASE_URL%${publicUrl(favicon, resolved.publicDir)}`;
          } else if (resolved.command === "serve") {
            href = `/@fs/${normalizePath(favicon.file).replace(/^\//, "")}`;
          } else {
            href = normalizePath(path.relative(resolved.root, favicon.file));
            if (!href.startsWith(".")) href = `./${href}`;
          }

          tags.push({
            tag: "link",
            attrs: { rel: "icon", type: MIME_TYPES[ext], href },
            injectTo: "head",
          });
        }

        return tags;
      },
    },

    configureServer(server) {
      // Restart when the issue-status config (or anything it imports) changes,
      // so the HTML metadata and asset resolution are reloaded.
      const watched = new Set([loaded.configFile, ...loaded.dependencies]);
      server.watcher.add([...watched]);
      // Editors often write a file in several steps: coalesce them into one restart.
      let pending: ReturnType<typeof setTimeout> | undefined;
      server.watcher.on("change", (file) => {
        if (!watched.has(path.resolve(file))) return;
        clearTimeout(pending);
        pending = setTimeout(() => {
          server.config.logger.info(
            "[issue-status] config changed, restarting…",
            { timestamp: true },
          );
          void (options.onConfigChange ?? (() => server.restart()))();
        }, 100);
      });

      // Serve the virtual index.html.
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split("?")[0];
        if (req.method !== "GET" || (url !== "/" && url !== "/index.html")) {
          return next();
        }

        try {
          const html = await server.transformIndexHtml(req.url!, INDEX_HTML);
          res.setHeader("Content-Type", "text/html");
          res.end(html);
        } catch (error) {
          next(error);
        }
      });
    },
  };
};

/**
 * Vite plugin that turns a project containing an `issue-status.config.ts` into a status page.
 * The `issue-status` CLI adds it for you; use it directly only when running Vite yourself.
 */
export const issueStatus = (
  options: IssueStatusPluginOptions = {},
): PluginOption[] => [react(), tailwindcss(), corePlugin(options)];

export default issueStatus;
