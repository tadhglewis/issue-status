![Issue Status](./demo-all.png)

<p align="center">
  <a href="https://tadhglewis.github.io/issue-status"><img src="https://img.shields.io/badge/view-demo-brightgreen" alt="view demo"></a>
  <a href="https://npmjs.com/package/issue-status"><img src="https://img.shields.io/npm/v/issue-status.svg" alt="npm package"></a>
  <a href="https://github.com/tadhglewis/issue-status/actions/workflows/ci.yml"><img src="https://github.com/tadhglewis/issue-status/actions/workflows/ci.yml/badge.svg?branch=master" alt="build status"></a>
</p>

# issue-status

A flexible, modern and blazingly fast ☄️ status page.

- 💗 System health
- 📝 Incident history, scheduled maintenance and postmortems
- ⌨️ Pre-built templates
- 🛜 Hosted on Cloudflare, GitHub Pages and more
- ✍️ Markdown support

Special thanks to [my sponsors](https://github.com/sponsors/tadhglewis) for their contributions

- [Tailscale](https://tailscale.com)

Open an issue to report an incident, label it to change a component's status, close it when it's resolved. issue-status turns those issues into a fast static page you can host anywhere. There's no server or database to run.

[See the demo](https://tadhglewis.github.io/issue-status), which runs on this repository's own issues.

## How it works

There are four ideas, and that's all of it.

**One config file.** Your status page is a folder with an `issue-status.config.ts` in it. That file sets the name, the logo and where the data comes from. There's no app code to write.

**A provider fetches the data.** The provider is the part that knows where your status lives. The built-in ones read GitHub or GitLab issues, and you can write your own for anything else.

**Issues are components and incidents.** With the GitHub or GitLab provider, a _component_ is an issue that stays open and holds a status label, like "API: operational". An _incident_ is an issue you open when something goes wrong and close when it's fixed. Labels tell them apart.

**The render mode decides when data is fetched.** By default the page fetches live data in the browser, every time someone opens it. You can instead fetch once at build time and bake the data into the page. Either way the output is plain static files.

## Quick start

You need Node 22.12 or later.

```bash
pnpm create issue-status
```

This asks for a name and a provider (GitHub, GitLab, static data or custom) and writes a small project. Then:

```bash
pnpm dev      # run it locally
pnpm build    # build the site into dist/
pnpm preview  # serve the built site
```

npm, Yarn and Bun work too (`npm create issue-status@latest`).

## Deploy

The output in `dist/` is a static site, so any static host works: GitHub Pages, GitLab Pages, Cloudflare, Netlify, Vercel and so on. [Vite's deployment guide](https://vite.dev/guide/static-deploy) covers most of them.

## Configuration

```ts
import { defineConfig } from "issue-status";
import { github } from "issue-status/providers";

export default defineConfig({
  name: "Acme Status",
  description: "Live status of Acme's services",
  logo: "./assets/logo.svg",
  favicon: "./assets/favicon.svg",
  provider: github({ owner: "acme", repo: "status" }),
});
```

| Option        | What it does                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| `name`        | The page title, and the header text when there's no logo.                                                      |
| `description` | The page's meta description.                                                                                   |
| `logo`        | Path to an image, relative to the config file. If you leave it out, `public/logo.*` is used if there is one.   |
| `favicon`     | Path to an icon, relative to the config file. If you leave it out, `public/favicon.*` is used if there is one. |
| `provider`    | Where the data comes from. See [Providers](#providers).                                                        |
| `render`      | `"client"` (default) or `"static"`. See [Render modes](#render-modes).                                         |
| `statusJson`  | In `static` mode, also write the data to `dist/status.json`. Defaults to `true`.                               |

Images set with `logo` and `favicon` are bundled with a content hash, so browsers never show a stale one. If a path doesn't exist, the build stops and tells you which one.

## Providers

### GitHub and GitLab

```ts
import { github, gitlab } from "issue-status/providers";

github({ owner: "acme", repo: "status" });
gitlab({ projectId: "12345", host: "https://gitlab.com" }); // host is optional
```

Both take an optional `historyDays` (default 14), the number of days that resolved incidents stay on the page.

Every status issue needs the `issue status` label. Then:

| To show…    | Add these labels                                                                                 | Notes                                                   |
| ----------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| A component | `component` and one of `operational`, `degraded performance`, `partial outage` or `major outage` | Keep it open. Change the label to change the status.    |
| An incident | `incident`                                                                                       | Open while it's happening, close it when it's resolved. |
| Maintenance | `incident` and `maintenance`                                                                     | Shown as scheduled rather than active.                  |

To group components, put the parent's name in the title: `CDN`, `CDN > Oceania`, `CDN > Southeast Asia`.

Incident descriptions are Markdown, so the issue body is what people see. This repository has [issue templates](./.github/ISSUE_TEMPLATE/) for common updates that you can copy into yours.

At build time the providers read `GITHUB_TOKEN` or `GITLAB_TOKEN` from the environment, which raises rate limits and lets you use a private repository. Tokens are never sent to the browser, so a private repository needs `render: "static"` and a rebuild whenever its issues change.

### Static data

Handy for trying things out, or if you'd rather edit a file than issues.

```ts
import { staticProvider } from "issue-status/providers";

staticProvider({
  components: [
    {
      id: "api",
      name: "API",
      status: "operational",
      children: [{ id: "auth", name: "Authentication", status: "operational" }],
    },
    { id: "db", name: "Database", status: "degradedPerformance" },
  ],
  incidents: [
    {
      id: "1",
      title: "Slow API responses",
      description: "We're looking into slower than normal response times.",
      createdAt: "2026-01-01T00:00:00Z",
      scheduled: false,
      active: true,
    },
  ],
});
```

A component's `status` is `operational`, `degradedPerformance`, `partialOutage`, `majorOutage` or `unknown`.

### Your own

A provider is an object with a `load()` function that returns `{ components, incidents }` in the shape above. Use `fetch` and plain objects, with no React, DOM or Node-only APIs, so it runs both at build time and in the browser.

```ts
import { defineConfig, defineProvider } from "issue-status";

const myApi = defineProvider(({ url }: { url: string }) => ({
  load: async ({ runtime, env, signal }) => {
    // env holds environment variables at build time, and is empty in the browser.
    const headers =
      runtime === "node" ? { Authorization: `Bearer ${env.MY_API_KEY}` } : {};
    const response = await fetch(url, { headers, signal });
    return response.json();
  },
  cacheTime: 60_000, // optional: how long the browser treats data as fresh, in ms
  runtimes: ["node"], // optional: this one needs a secret, so build time only
}));

export default defineConfig({
  name: "Acme Status",
  provider: myApi({ url: "https://api.example.com/status" }),
});
```

## Render modes

Both modes build a static site. They differ in when the provider runs.

| Mode               | Provider runs       | Use it when                                                                        |
| ------------------ | ------------------- | ---------------------------------------------------------------------------------- |
| `client` (default) | In the browser      | Most pages, including GitHub and GitLab. Data is always live.                      |
| `static`           | Once, at build time | Data only changes when you rebuild, or the provider needs a token or other secret. |

In `static` mode:

- The data is baked into `index.html`, and the page shows when it was last updated.
- The provider and your config stay out of the browser bundle, so secrets read from `env` never reach the page.
- If the fetch fails, the build fails, so you never deploy an empty page.
- The data is also written to `dist/status.json` (a [`StatusSnapshot`](./packages/issue-status/src/api/types.ts)) for other tools to read. Turn it off with `statusJson: false`.

A static page is only as fresh as its last build, so rebuild it whenever your data changes.

## Customising Vite

issue-status is a thin layer over [Vite](https://vite.dev), and your project folder is the Vite root. Files in `public/` are copied to the output as they are, and a `vite.config.ts` in your project is merged in. Use it to set [`base`](https://vite.dev/config/shared-options.html#base) (default `./`), change `build.outDir` or add plugins.

```ts
// vite.config.ts
import { defineConfig } from "vite";

export default defineConfig({
  base: "/status/",
});
```

To run Vite yourself instead of the `issue-status` CLI, add the plugin:

```ts
// vite.config.ts
import { defineConfig } from "vite";
import { issueStatus } from "issue-status/vite";

export default defineConfig({
  plugins: [issueStatus()],
});
```

## Contributing

If you've written a provider that others could use, I'd love to hear about it.
