---
"issue-status": minor
---

`issue-status.config.ts` is now the only config a project needs. Vite options go in its new `vite` key (for example `vite: { base: "/status/" }` or plugins). They're used to build the page and are never bundled into it.

The CLI no longer reads `vite.config.*` and warns if it finds one. To keep using your own Vite config, run Vite directly with the `issue-status/vite` plugin.
