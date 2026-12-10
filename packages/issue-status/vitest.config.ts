import { defineConfig } from "vitest/config";

// Standalone so tests never load vite.config.ts (which needs a user's issue-status.config.ts).
export default defineConfig({
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
