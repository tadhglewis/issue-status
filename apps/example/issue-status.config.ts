import { defineConfig } from "issue-status";
import { github } from "issue-status/providers";

// The only config a status page needs: no vite.config, index.html or tsconfig.
// This mirrors `pnpm create issue-status --template github`, plus a logo and favicon.
export default defineConfig({
  name: "My Status Page",
  description: "Status page for my services",
  // Paths are relative to this file. Omit them to use public/logo.* and public/favicon.*.
  logo: "./assets/logo.svg",
  favicon: "./assets/favicon.svg",
  css: "./assets/theme.css",
  provider: github({
    owner: "tadhglewis",
    repo: "issue-status",
  }),
  // Optional Vite options, merged over issue-status's own. The demo is served
  // from a sub-path on GitHub Pages; the default relative base handles that.
  // vite: { base: "/issue-status/" },
});
