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

## Usage

```bash
# Scaffold your status page repository
pnpm create issue-status

# Start development server
pnpm dev

# Build the static status page using the configuration provided with output `dist`
pnpm build
```

This status page can be deployed to any static hosting provider such as GitHub Pages, GitLab Pages, Cloudflare, Netlify, Vercel, Surge, Azure Static Web Apps, Render, Flightcontrol, Kinsta, xmit and more.

For deployment options and guides, see the [Vite static deployment documentation](https://vite.dev/guide/static-deploy).

### Configuration

`pnpm create issue-status` will scaffold a new status page repository and guide you through the configuration.

You can make further configurations to the `issue-status.config.ts` file with the below syntax:

```typescript
import { defineConfig } from "issue-status";
import { github } from "issue-status/providers";

export default defineConfig({
  name: "My Status Page",
  description: "Status page for my services",
  logo: "./assets/logo.svg", // optional
  favicon: "./assets/favicon.svg", // optional

  provider: github({ owner: "your-github-username", repo: "your-repo-name" }),
});
```

| Option        | Description                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `name`        | Page title, and the header text when there's no logo.                                                                    |
| `description` | Meta description.                                                                                                        |
| `logo`        | Path relative to the config file. Bundled and hashed. Defaults to `public/logo.*` if present, otherwise `name` is shown. |
| `favicon`     | Path relative to the config file. Bundled and hashed. Defaults to `public/favicon.*` if present.                         |
| `provider`    | Where the data comes from. See [providers](#providers).                                                                  |
| `render`      | When the provider is called: `"client"` (default), `"hybrid"` or `"static"`. See [rendering](#rendering).                |
| `statusJson`  | Write the build-time data to `status.json` next to the page. Defaults to `true`.                                         |

The build fails with a clear error if `logo` or `favicon` points to a missing file.

### Rendering

`render` decides when the provider is called. Every mode builds a static site you can host anywhere.

| Mode               | Provider runs                    | Good for                                                                                                                                                                                                                                                                                                                             |
| ------------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `client` (default) | In the browser only              | Any hosting. Data is always live, and the page shows a loading state until it arrives.                                                                                                                                                                                                                                               |
| `hybrid`           | At build time and in the browser | Pages rebuilt when incidents change. Build-time data younger than the provider's cache time shows instantly. Older data is never shown as current: the page fetches live data, and falls back to the build-time data, marked with its time, only if that fetch fails. If the build-time fetch fails, the page behaves like `client`. |
| `static`           | At build time only               | Pages rebuilt when incidents change that should keep working when the provider's API is down or rate limited. The provider never reaches the browser, so it can read secrets from environment variables. The page shows when its data was fetched. A failed fetch fails the build.                                                   |

In `static` and `hybrid` modes the data is embedded in `index.html` and also written to `dist/status.json` (a [`StatusSnapshot`](./packages/issue-status/src/api/types.ts)), for other tools to read. Set `statusJson: false` to skip it.

The `github` and `gitlab` providers read `GITHUB_TOKEN` or `GITLAB_TOKEN` from the environment at build time, which raises rate limits and allows private repositories. Tokens are never sent from the browser, so a private repository needs `render: "static"`.

### Rebuilding on changes

`static` and `hybrid` pages are only as fresh as their last build, so rebuild the page whenever an incident changes. The GitHub template from `pnpm create issue-status` includes a workflow, [`.github/workflows/status-page.yml`](./packages/create-issue-status/template-github/_github/workflows/status-page.yml), that rebuilds and deploys to GitHub Pages when an issue in the repository is opened, edited, labelled or closed. To use it:

1. Keep the status issues in the same repository as the status page, or see below.
2. In the repository settings, under **Pages**, set the source to **GitHub Actions**.
3. Push to `main`.

If your issues live in another repository, trigger the workflow from there with a [`repository_dispatch`](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#repository_dispatch) event, or uncomment the `schedule` trigger to rebuild on a timer.

### Customising Vite

`issue-status` is a thin CLI over [Vite](https://vite.dev). Your project is the Vite root, so files in `public/` are copied as-is, and a `vite.config.ts` in your project is merged in. Use it to set [`base`](https://vite.dev/config/shared-options.html#base) (defaults to `./`), change `build.outDir` or add plugins:

```typescript
// vite.config.ts
import { defineConfig } from "vite";

export default defineConfig({
  base: "/status/",
});
```

To drive Vite yourself, add the plugin and run `vite` directly:

```typescript
// vite.config.ts
import { defineConfig } from "vite";
import { issueStatus } from "issue-status/vite";

export default defineConfig({
  plugins: [issueStatus()],
});
```

## Providers

The data fetching is separated into so called _providers_. This allows you to swap out the underlying data source that powers the frontend.

- [GitHub](#github-provider) - powered by GitHub Issues
- [GitLab](#gitlab-provider) - powered by GitLab Issues
- [Static](#static-provider)

- [Custom](#custom-providers)

> [!NOTE]  
> Contributions: reach out if you've created a custom provider which may have value to others :)

### GitHub Provider

This provider utilises GitHub Issues with specific labels as the data source for the status page

```typescript
import { github } from "issue-status/providers";

export default defineConfig({
  ...
  provider: github({
    owner: "your-github-username",
    repo: "your-repo-name",
    historyDays: 14, // optional, days of closed incidents to show
  }),
});
```

#### Components

Labels: `issue status`, `component` and one of `operational`, `degraded performance`, `partial outage` or `major outage`

You can create subcomponents by naming issues with the following syntax:

- `CDN`
- `CDN > Oceania`
- `CDN > Southeast Asia`

#### Incidents

Labels: `issue status`, `incident` and optionally `maintenance` which will mark the incident as "Scheduled" instead of "Active"

#### Limitations

- The provider respects GitHub's unauthenticated requests API rate limit and therefore responses are cached in the browser for 10 minutes.

### GitLab Provider

This provider utilises GitLab Issues with specific labels as the data source for the status page

```typescript
import { gitlab } from "issue-status/providers";

export default defineConfig({
  ...
  provider: gitlab({
    projectId: "your-project-id",
    host: "https://gitlab.com", // optional, defaults to gitlab.com
    historyDays: 14, // optional, days of closed incidents to show
  }),
});
```

#### Components

Labels: `issue status`, `component` and one of `operational`, `degraded performance`, `partial outage` or `major outage`

You can create subcomponents by naming issues with the following syntax:

- `CDN`
- `CDN > Oceania`
- `CDN > Southeast Asia`

#### Incidents

Labels: `issue status`, `incident` and optionally `maintenance` which will mark the incident as "Scheduled" instead of "Active"

#### Limitations

- The provider respects GitLab's API rate limits and therefore responses are cached in the browser for 30 seconds.

### Static Provider

A provider that uses static data, primarily useful for testing and development.

```typescript
import { staticProvider } from "issue-status/providers";

export default defineConfig({
  provider: staticProvider({
    components: [
      {
        id: "api",
        name: "API",
        status: "operational",
        children: [
          {
            id: "auth",
            name: "Authentication",
            status: "operational",
          },
        ],
      },
      {
        id: "database",
        name: "Database",
        status: "degradedPerformance",
      },
    ],
    // Active incidents and maintenance first, then resolved ones (`active: false`).
    incidents: [
      {
        id: "1",
        title: "API Response Times",
        description:
          "We are investigating slower than normal API response times.",
        createdAt: "2023-01-01T00:00:00Z",
        scheduled: false,
        active: true,
      },
      {
        id: "2",
        title: "Database Maintenance",
        description: "Scheduled database maintenance completed successfully.",
        createdAt: "2023-01-01T00:00:00Z",
        scheduled: true,
        active: false,
      },
    ],
  }),
});
```

### Custom providers

A provider has one `load()` function that returns `{ components, incidents }`. (Providers written for 0.2 with `getComponents`, `getIncidents` and `getHistoricalIncidents` still work, with a deprecation warning.) Use `defineProvider` to create one. Stick to `fetch` and plain objects (no React, DOM or Node-only APIs) so a provider works at build time and in the browser.

```typescript
import { defineConfig, defineProvider } from "issue-status";

const myProvider = defineProvider(({ url }: { url: string }) => ({
  load: async ({ runtime, env, signal }) => {
    // `env` holds environment variables at build time and is empty in the browser.
    const headers =
      runtime === "node" ? { Authorization: `Bearer ${env.MY_API_KEY}` } : {};
    const response = await fetch(url, { headers, signal });
    return response.json(); // { components: [...], incidents: [...] }
  },
  cacheTime: 60 * 1000, // optional, ms the browser treats data as fresh
  runtimes: ["node"], // optional, where it can run; this one needs a secret, so build time only
}));

export default defineConfig({
  name: "My Status Page",
  provider: myProvider({ url: "https://api.example.com/status" }),
});
```

Incident descriptions are rendered as Markdown. Inline HTML is allowed but sanitised, so scripts and event handlers are removed.

## Templates

Pre-built incident templates are included to quickly provide updates on an incident. These templates are available when creating a GitHub Issue.

You may [modify templates](./.github/ISSUE_TEMPLATE/) to suit your needs.

## Demo

[**View demo now!**](https://tadhglewis.github.io/issue-status)

This demo is hosted on GitHub Pages and using the GitHub [provider](#github-provider).
