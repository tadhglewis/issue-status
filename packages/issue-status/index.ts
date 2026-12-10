#!/usr/bin/env node

import { parseArgs } from "node:util";
import { build, createServer, preview, type InlineConfig } from "vite";
import { issueStatus } from "./src/node/plugin";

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

A vite.config.{ts,js,mjs} in the project is merged in, so you can add plugins
or change options such as \`base\` or \`build.outDir\`.`;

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

const inlineConfig: InlineConfig = {
  root: process.cwd(),
  plugins: [issueStatus({ configFile: values.config })],
  server: {
    port: values.port ? Number(values.port) : undefined,
    host: values.host,
  },
  preview: {
    port: values.port ? Number(values.port) : undefined,
    host: values.host,
  },
};

try {
  switch (command) {
    case "dev": {
      const server = await createServer(inlineConfig);
      await server.listen();
      server.printUrls();
      server.bindCLIShortcuts({ print: true });
      break;
    }
    case "build": {
      await build(inlineConfig);
      break;
    }
    case "preview": {
      // Preview only serves the built output; the plugin isn't needed.
      const server = await preview({ ...inlineConfig, plugins: [] });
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
