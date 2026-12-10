---
"issue-status": minor
---

Rework how the status page is built with Vite. Your project is now the Vite root: `public/` and an optional `vite.config.*` are picked up like any Vite app, and the new `issue-status/vite` plugin is exported for running Vite directly.

- `logo` and `favicon` are paths relative to the config file. They're bundled and hashed, and a missing file fails the build with a clear error. When omitted, `public/logo.*` and `public/favicon.*` are used.
- The page title and description are escaped, and the favicon gets the right MIME type for its extension.
- The config is now bundled into the page. Previously production builds imported it from an absolute path on the build machine.
- Locales load when the package is installed from npm.
- New CLI flags: `--config`, `--port`, `--host` and `--help`.
