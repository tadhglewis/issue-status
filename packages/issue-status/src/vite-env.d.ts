/// <reference types="vite/client" />

// Both typed in src/config.ts.
declare module "virtual:issue-status/config" {
  const config: unknown;
  export default config;
}

declare module "virtual:issue-status/snapshot" {
  const snapshot: unknown;
  export default snapshot;
}
