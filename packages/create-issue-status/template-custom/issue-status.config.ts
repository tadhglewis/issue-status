import { defineConfig, type Provider } from "issue-status";

// TODO: Implement your custom provider. Use `fetch` and plain data so it runs
// at build time and in the browser.
const customProvider: Provider = {
  load: async () => ({
    // TODO: Return your components here
    components: [
      {
        id: "example",
        name: "Example Component",
        status: "operational",
      },
    ],
    // TODO: Return current (`active: true`) and recent incidents here
    incidents: [],
  }),
};

export default defineConfig({
  name: "My Status Page",
  description: "Status page for my services",
  provider: customProvider,
});
