import { defineConfig } from "issue-status";
import { github } from "issue-status/providers";

// The same colours in light and dark mode, so it always looks like a terminal.
const terminal = {
  background: "#0a0f0a",
  foreground: "#b8f5b0",
  card: "#0a0f0a",
  muted: "#1f3320",
  mutedForeground: "#5f9a5a",
  operational: "#4ade80",
  degraded: "#facc15",
  partialOutage: "#fb923c",
  majorOutage: "#f87171",
  unknown: "#5f9a5a",
  maintenance: "#38bdf8",
};

export default defineConfig({
  name: "status.sh",
  description: "Status page for my services",
  favicon: "./assets/favicon.svg",
  theme: { light: terminal, dark: terminal },
  css: "./assets/terminal.css",
  provider: github({
    owner: "tadhglewis",
    repo: "issue-status",
  }),
});
