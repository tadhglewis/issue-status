import { defineConfig } from "issue-status";
import { staticProvider } from "issue-status/providers";

export default defineConfig({
  name: "My Status Page",
  description: "Status page for my services",
  provider: staticProvider({
    components: [
      {
        id: "api",
        name: "API",
        status: "operational",
      },
      {
        id: "database",
        name: "Database",
        status: "operational",
      },
      {
        id: "cdn",
        name: "CDN",
        status: "operational",
      },
    ],
    incidents: [],
  }),
  // The data lives in this file, so there's nothing to fetch in the browser.
  render: "static",
});
