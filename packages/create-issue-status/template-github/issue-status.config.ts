import { defineConfig } from "issue-status";
import { github } from "issue-status/providers";

export default defineConfig({
  name: "My Status Page",
  description: "Status page for my services",
  provider: github({
    owner: "your-github-username",
    repo: "your-repo-name",
  }),
  // .github/workflows/status-page.yml rebuilds the page whenever an issue changes, so
  // build-time data is usually current and shows instantly. The browser still fetches
  // live data once it is older than 10 minutes. Use "client" if you don't deploy with
  // the workflow.
  render: "hybrid",
});
