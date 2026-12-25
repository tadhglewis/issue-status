import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "index.ts",
    plugin: "src/node/plugin.ts",
    snapshot: "src/snapshot.ts",
  },
  tsconfig: "tsconfig.node.json",
  // Oxc emits declarations from explicit export types, so dts generation
  // doesn't depend on the TypeScript compiler API.
  dts: { generator: "oxc" },
});
