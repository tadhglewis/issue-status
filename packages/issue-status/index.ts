#!/usr/bin/env node

import { existsSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import {
  build,
  createServer,
  mergeConfig,
  preview,
  type InlineConfig,
  type ViteDevServer,
} from "vite";
import { importIssueStatusConfig, issueStatus } from "./src/node/plugin";

const HELP = `Usage: issue-status <command> [options]

Commands:
  dev       Start the development server
  build     Build the static status page into ./dist
  preview   Preview the production build

Options:
  --config <file>  issue-status config file (default: issue-status.config.ts)
  --port <port>    Port for dev/preview
  --host [host]    Expose dev/preview on the network
  -h, --help       Show this help

Everything is configured in issue-status.config.ts. To change Vite options such
as \`base\` or add plugins, use its \`vite\` key; no vite.config is needed.`;

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    config: { type: "string" },
    port: { type: "string" },
    host: { type: "string" },
    help: { type: "boolean", short: "h" },
  },
});

const command = positionals[0];

if (values.help || !command) {
  console.log(HELP);
  process.exit(values.help ? 0 : 1);
}

const root = process.cwd();

// We don't read vite.config files: say so rather than silently ignoring one.
const viteConfig = [".ts", ".mts", ".cts", ".js", ".mjs", ".cjs"]
  .map((ext) => `vite.config${ext}`)
  .find((file) => existsSync(path.join(root, file)));
if (viteConfig && command !== undefined) {
  console.warn(
    `[issue-status] ${viteConfig} is ignored. Move its options into the \`vite\` key of your issue-status config.`,
  );
}
const port = values.port ? Number(values.port) : undefined;

/**
 * Vite config for a command. Only the issue-status config is read: Vite options go
 * in its `vite` key, so projects don't need (and we don't load) a vite.config.
 */
const resolveInlineConfig = async (
  onConfigChange?: () => Promise<void>,
): Promise<InlineConfig> => {
  const { config } = await importIssueStatusConfig(root, values.config);

  return mergeConfig<InlineConfig, InlineConfig>(
    {
      root,
      configFile: false,
      plugins: [issueStatus({ configFile: values.config, onConfigChange })],
      server: { port, host: values.host },
      preview: { port, host: values.host },
    },
    config.vite ?? {},
  );
};

/** Starts the dev server, and starts a fresh one when the config changes. */
const dev = async (isRestart = false) => {
  let server: ViteDevServer | undefined;
  const restart = async () => {
    try {
      // Rebuild from scratch so `vite` options and plugins are re-read too.
      const next = await resolveInlineConfig(restart);
      await server?.close();
      server = await createServer(next);
      await server.listen();
      server.printUrls();
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
    }
  };

  server = await createServer(await resolveInlineConfig(restart));
  await server.listen();
  server.printUrls();
  if (!isRestart) server.bindCLIShortcuts({ print: true });
};

try {
  switch (command) {
    case "dev": {
      await dev();
      break;
    }
    case "build": {
      await build(await resolveInlineConfig());
      break;
    }
    case "preview": {
      // Preview only serves the built output, but needs `vite` options such as base.
      const server = await preview(await resolveInlineConfig());
      server.printUrls();
      server.bindCLIShortcuts({ print: true });
      break;
    }
    default: {
      console.error(`Unknown command "${command}".\n\n${HELP}`);
      process.exit(1);
    }
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
