import { defineConfig } from "tsdown";

export default defineConfig({
  entry: { index: "index.ts", plugin: "src/node/plugin.ts" },
  tsconfig: "tsconfig.node.json",
  dts: true,
});
