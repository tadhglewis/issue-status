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

Live examples:

- [Default](https://tadhglewis.github.io/issue-status/)
- [Themed](https://tadhglewis.github.io/issue-status/themed/)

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
  logo: "./logo.svg",
  favicon: "./favicon.svg",

  provider: github({ owner: "your-github-username", repo: "your-repo-name" }),
});
```

| Option            | Description                                                                  |
| ----------------- | ---------------------------------------------------------------------------- |
| `name`            | Page title. Shown in the header when there's no logo.                        |
| `description`     | Meta description.                                                            |
| `logo`            | Path relative to the config file. Defaults to `public/logo.*` if present.    |
| `favicon`         | Path relative to the config file. Defaults to `public/favicon.*` if present. |
| `theme`           | Colours for light and dark mode. See [themes](#themes).                      |
| `css`             | Path to a CSS file, relative to the config file, loaded after the defaults.  |
| `render`          | `"client"` (default) or `"static"`. See [rendering](#rendering).             |
| `statusJson`      | Write `dist/status.json` in `static` mode. Defaults to `true`.               |
| `refreshInterval` | How often (ms) an open page checks for new data. Off by default.             |
| `provider`        | Where the data comes from. See [providers](#providers).                      |

### Themes

Every colour on the page is a CSS variable. Set any of them with `theme`, separately for light and dark mode:

```typescript
export default defineConfig({
  // ...
  theme: {
    light: { background: "#fafaf9", operational: "#15803d" },
    dark: { background: "#0c0a09" },
  },
});
```

| Colour            | Used for                                           |
| ----------------- | -------------------------------------------------- |
| `background`      | The page                                           |
| `foreground`      | Text                                               |
| `card`            | The component list and incidents                   |
| `muted`           | Loading placeholders, borders and closed incidents |
| `mutedForeground` | Dates and other secondary text                     |
| `maintenance`     | Scheduled maintenance                              |

The status colours are `operational`, `degraded`, `partialOutage`, `majorOutage` and `unknown`. They're also used for text, so pick ones that read on `background`.

For anything else, such as fonts, point `css` at your own stylesheet. It's loaded after the default styles, so your rules win:

```typescript
export default defineConfig({
  // ...
  css: "./theme.css",
});
```

```css
/* theme.css */
body {
  font-family: Georgia, serif;
}

/* The theme colours are CSS variables, so you can set them here too. */
:root {
  --major-outage: crimson;
}
```

[`apps/example-themed`](apps/example-themed) uses both to make a page that looks like a terminal.

### Rendering

| Mode               | Provider runs       | Notes                                                               |
| ------------------ | ------------------- | ------------------------------------------------------------------- |
| `client` (default) | In the browser      | Data is always live.                                                |
| `static`           | Once, at build time | Data is baked into the page. Rebuild to update it. Can use secrets. |

Something else can also update a static page's data without rebuilding it, such as a script or your own backend:

```typescript
import { replaceSnapshot } from "issue-status/snapshot";

// The built dist/index.html, showing new data.
const html = replaceSnapshot(builtHtml, snapshot);
```

To serve several status pages from one build, `customizePage(html, { name, logo, theme })` changes the name and look the same way.

Publish the same snapshot as `status.json` and set `refreshInterval`, and pages that are already open update too.

### Vite

`public/` works as normal. Vite options go in the `vite` key of `issue-status.config.ts` (a `vite.config.ts` is ignored). For example, to change the base path:

```typescript
vite: { base: "/status/" },
```

## Providers

The data fetching is separated into so called _providers_. This allows you to swap out the underlying data source that powers the frontend.

- [GitHub](#github-provider) - powered by GitHub Issues
- [GitLab](#gitlab-provider) - powered by GitLab Issues
- [Hosted](#hosted-provider) - powered by a published `status.json`
- [Static](#static-provider)
- [Combine](#combine-provider) - several providers on one page
- [Custom](#custom-provider)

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
    historyDays: 14, // optional, days of resolved incidents to show
  }),
});
```

#### Labels

| To show…    | Add these labels                                                                                                 | Notes                                                |
| ----------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| A component | `issue status`, `component` and one of `operational`, `degraded performance`, `partial outage` or `major outage` | Keep it open. Change the label to change the status. |
| An incident | `issue status`, `incident`                                                                                       | Close it when it's resolved.                         |
| Maintenance | `issue status`, `incident`, `maintenance`                                                                        | Shown as "Scheduled" instead of "Active".            |

Create subcomponents by naming issues `CDN`, `CDN > Oceania`, `CDN > Southeast Asia`.

#### Limitations

- The provider respects GitHub's unauthenticated requests API rate limit and therefore responses are cached in the browser for 10 minutes.
- Set `GITHUB_TOKEN` at build time with `render: "static"` for higher limits or private repositories.

### GitLab Provider

This provider utilises GitLab Issues with specific labels as the data source for the status page

```typescript
import { gitlab } from "issue-status/providers";

export default defineConfig({
  ...
  provider: gitlab({
    projectId: "your-project-id",
    host: "https://gitlab.com", // optional, defaults to gitlab.com
    historyDays: 14, // optional, days of resolved incidents to show
  }),
});
```

#### Labels

| To show…    | Add these labels                                                                                                 | Notes                                                |
| ----------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| A component | `issue status`, `component` and one of `operational`, `degraded performance`, `partial outage` or `major outage` | Keep it open. Change the label to change the status. |
| An incident | `issue status`, `incident`                                                                                       | Close it when it's resolved.                         |
| Maintenance | `issue status`, `incident`, `maintenance`                                                                        | Shown as "Scheduled" instead of "Active".            |

Create subcomponents by naming issues `CDN`, `CDN > Oceania`, `CDN > Southeast Asia`.

#### Limitations

- The provider respects GitLab's API rate limits and therefore responses are cached in the browser for 30 seconds.
- Set `GITLAB_TOKEN` at build time with `render: "static"` for higher limits or private projects.

### Hosted Provider

Reads a `status.json` published somewhere else, such as by another static issue-status page or your own backend.

```typescript
import { hosted } from "issue-status/providers";

export default defineConfig({
  provider: hosted({ url: "https://status.example.com/status.json" }),
});
```

In `client` mode, that server must allow cross-origin requests.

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

### Combine Provider

Shows data from several providers on one page. Pass an array to merge them into one list:

```typescript
import { combine, github, gitlab } from "issue-status/providers";

export default defineConfig({
  provider: combine([
    github({ owner: "acme", repo: "api-status" }),
    gitlab({ projectId: "123" }),
  ]),
});
```

Or pass an object to group each provider's components under a parent named by its key:

```typescript
provider: combine({
  API: github({ owner: "acme", repo: "api-status" }),
  Website: gitlab({ projectId: "123" }),
}),
```

A group shows the worst status of its components. Components that already have children are flattened into the group as `Parent > Child`.

Incidents from every provider are listed together, newest first. If any provider fails to load, the page shows an error rather than a partial status.

### Custom Provider

A provider has a `load()` function that returns `{ components, incidents }`. Use `fetch` and plain objects so it works both at build time and in the browser.

```typescript
import { defineConfig, defineProvider } from "issue-status";

const myProvider = defineProvider(({ url }: { url: string }) => ({
  load: async ({ signal }) => {
    const response = await fetch(url, { signal });
    return response.json();
  },
}));

export default defineConfig({
  name: "My Status Page",
  provider: myProvider({ url: "https://api.example.com/status" }),
});
```

## Upgrading from 0.2

- Node.js 22.12 or newer is required.
- `staticProvider`: move `historicalIncidents` into `incidents` with `active: false`.

  ```ts
  // 0.2
  staticProvider({ components, incidents, historicalIncidents });
  // 0.3
  staticProvider({
    components,
    incidents: [...incidents, ...historicalIncidents],
  });
  ```

- Custom providers: replace `getComponents`, `getIncidents` and `getHistoricalIncidents` with one `load()` that returns `{ components, incidents }`. See [Custom Provider](#custom-provider).
- `logo` and `favicon` are now paths relative to the config file. If you set `logo: "logo.svg"` to show `public/logo.svg`, delete the line: files in `public/` named `logo.*` or `favicon.*` are used automatically.
- Incident descriptions are sanitised, so scripts and inline event handlers in issue bodies no longer render.

## Templates

Pre-built incident templates are included to quickly provide updates on an incident. These templates are available when creating a GitHub Issue.

You may [modify templates](./.github/ISSUE_TEMPLATE/) to suit your needs.

## Demo

[**View demo now!**](https://tadhglewis.github.io/issue-status)

This demo is hosted on GitHub Pages and using the GitHub [provider](#github-provider).
