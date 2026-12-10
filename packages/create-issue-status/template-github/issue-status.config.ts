import { defineConfig } from "issue-status";
import { github } from "issue-status/providers";

export default defineConfig({
  name: "My Status Page",
  description: "Status page for my services",
  // Data is fetched at build time for an instant first paint, then refreshed in the
  // browser. .github/workflows/status-page.yml rebuilds the page when issues change.
  provider: github({
    owner: "your-github-username",
    repo: "your-repo-name",
  }),
});
