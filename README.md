![Issue Status](./demo-all.png)

<p align="center">
  <a href="https://tadhglewis.github.io/issue-status"><img src="https://img.shields.io/badge/view-demo-brightgreen" alt="view demo"></a>
  <a href="https://npmjs.com/package/issue-status"><img src="https://img.shields.io/npm/v/issue-status.svg" alt="npm package"></a>
  <a href="https://github.com/tadhglewis/issue-status/actions/workflows/ci.yml"><img src="https://github.com/tadhglewis/issue-status/actions/workflows/ci.yml/badge.svg?branch=master" alt="build status"></a>
</p>

# issue-status

A status page you run from GitHub or GitLab issues.

Open an issue to report an incident, label it to change a component's status, close it when it's resolved. issue-status turns those issues into a fast static page you can host anywhere. There's no server or database to run.

[See the demo](https://tadhglewis.github.io/issue-status), which runs on this repository's own issues.

## How it works

There are four ideas, and that's all of it.

**One config file.** Your status page is a folder with an `issue-status.config.ts` in it. That file sets the name, the logo and where the data comes from. There's no app code to write.

**A provider fetches the data.** The provider is the part that knows where your status lives. The built-in ones read GitHub or GitLab issues, and you can write your own for anything else.

**Issues are components and incidents.** With the GitHub or GitLab provider, a _component_ is an issue that stays open and holds a status label, like "API: operational". An _incident_ is an issue you open when something goes wrong and close when it's fixed. Labels tell them apart.

**The render mode decides when data is fetched.** By default the page fetches live data in the browser. You can instead fetch at build time and rebuild whenever an issue changes, so the page loads instantly and keeps working when the API is down. Either way the output is plain static files.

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

**On GitHub Pages**, the GitHub template already includes a workflow, `.github/workflows/status-page.yml`, that builds and deploys the page on every push and every time an issue is opened, edited, labelled or closed. To turn it on:

1. Keep your status issues in the same repository as the status page.
2. In the repository's **Settings → Pages**, set the source to **GitHub Actions**.
3. Push to `main`.

If your issues live in another repository, trigger the workflow from there with a [`repository_dispatch`](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#repository_dispatch) event, or uncomment the `schedule` trigger in the workflow to rebuild on a timer.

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
  render: "hybrid",
});
```

| Option        | What it does                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| `name`        | The page title, and the header text when there's no logo.                                                      |
| `description` | The page's meta description.                                                                                   |
| `logo`        | Path to an image, relative to the config file. If you leave it out, `public/logo.*` is used if there is one.   |
| `favicon`     | Path to an icon, relative to the config file. If you leave it out, `public/favicon.*` is used if there is one. |
| `provider`    | Where the data comes from. See [Providers](#providers).                                                        |
| `render`      | `"client"` (default), `"hybrid"` or `"static"`. See [Render modes](#render-modes).                             |
| `statusJson`  | In `hybrid` and `static` modes, also write the data to `dist/status.json`. Defaults to `true`.                 |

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

At build time the providers read `GITHUB_TOKEN` or `GITLAB_TOKEN` from the environment, which raises rate limits and lets you use a private repository. Tokens are never sent to the browser, so a private repository needs `render: "static"`.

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

Providers written for 0.2, with `getComponents`, `getIncidents` and `getHistoricalIncidents`, still work and log a deprecation warning.

## Render modes

Every mode builds a static site. They differ in when the provider runs.

| Mode               | Provider runs                    | Use it when                                                           |
| ------------------ | -------------------------------- | --------------------------------------------------------------------- |
| `client` (default) | In the browser                   | You don't want to rebuild on changes. Data is always live.            |
| `hybrid`           | At build time and in the browser | You rebuild when issues change and want the page to load instantly.   |
| `static`           | At build time only               | You want the page to work without the API, or need a token or secret. |

A few details worth knowing:

- In `hybrid` mode, build-time data shows instantly while it's newer than the provider's `cacheTime` (10 minutes for GitHub). Older data is never shown as current: the page fetches live data, and only falls back to the build-time copy, labelled with its time, if that fetch fails.
- In `static` mode the page shows when its data was fetched, and a failed fetch fails the build.
- `hybrid` and `static` pages are only as fresh as their last build, so pair them with a rebuild on issue changes, like the [GitHub Pages workflow](#deploy).
- Both write the data to `dist/status.json` (a [`StatusSnapshot`](./packages/issue-status/src/api/types.ts)) for other tools to read. Turn it off with `statusJson: false`.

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

## Sponsors

Thanks to [my sponsors](https://github.com/sponsors/tadhglewis) for their support, including [Tailscale](https://tailscale.com).

If you've written a provider that others could use, I'd love to hear about it.
