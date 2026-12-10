import { defineConfig } from "issue-status";
import { github } from "issue-status/providers";

export default defineConfig({
  name: "My Status Page",
  description: "Status page for my services",
  // Paths are relative to this file. Omit them to use public/logo.* and public/favicon.*.
  logo: "./assets/logo.svg",
  favicon: "./assets/favicon.svg",
  provider: github({
    owner: "tadhglewis",
    repo: "issue-status",
  }),
});
