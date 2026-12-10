# issue-status

## 0.3.0

### Minor Changes

- eaff354: New `combine` provider for showing several providers on one page. Pass an array to merge them, or an object to group each provider's components under its key.
- 1d8c0f5: `issue-status.config.ts` is now the only config a project needs. Vite options go in its new `vite` key (for example `vite: { base: "/status/" }` or plugins). They're used to build the page and are never bundled into it.
  
  The CLI no longer reads `vite.config.*` and warns if it finds one. To keep using your own Vite config, run Vite directly with the `issue-status/vite` plugin.
- e4cbfa4: Add `theme` and `css` config options for custom colours and styles. Every colour on the page now comes from a CSS variable, so dark mode and themes apply everywhere.
- 9ff900b: - Require Node.js 22.12 or newer.
  - Incident descriptions are rendered with `marked` instead of `react-markdown`, cutting the main bundle by about a third.
  - `create-issue-status` writes the latest published `issue-status` version into new projects. Offline, it falls back to the version in the template.
  - Releases are published with npm trusted publishing (OIDC) instead of a stored npm token.
- 9ff900b: Leaner runtime and a public provider API.
  
  - The GitHub and GitLab providers now use `fetch` directly instead of Octokit and Gitbeaker. They follow pagination (up to 1,000 issues), skip pull requests and report API errors clearly.
  - New `historyDays` option for both, the number of days of closed incidents to show (default 14).
  - New `defineProvider` helper and exported `ComponentType`/`IncidentType` types for writing custom providers.
  - Incident Markdown is sanitised with `DOMPurify`, so scripts and event handlers in issue bodies are no longer rendered.
  - Dates are formatted with `Intl` (dayjs removed).
  - The bundle is about 15% smaller than with the old SDKs.
- d27a4b9: Static rendering, with one provider contract.
  
  - **Breaking:** a provider is now a single `load(context)` function that returns `{ components, incidents }`, instead of `getComponents`, `getIncidents` and `getHistoricalIncidents`. Resolved incidents go in `incidents` with `active: false`. `staticProvider` takes the same `{ components, incidents }`: move `historicalIncidents` into `incidents`.
  - New `render` option. `"client"` (default) fetches in the browser, as before. `"static"` fetches once at build time, leaves the provider out of the page and shows when the data was fetched.
  - Static builds embed the data in `index.html` (`<script type="application/json" id="issue-status-snapshot">`), so it can be swapped without rebuilding the page's code, and write it to `status.json`, a versioned `StatusSnapshot`. Turn it off with `statusJson: false`.
  - The `github` and `gitlab` providers use `GITHUB_TOKEN` or `GITLAB_TOKEN` at build time, which raises rate limits and allows private repositories. Tokens never reach the browser.
  - New exports: `loadSnapshot` and the `StatusSnapshot`, `StatusData`, `ProviderContext`, `RenderMode` and `Runtime` types.
- 96d225d: 0.3 has breaking changes. To upgrade from 0.2:
  
  - Node.js 22.12 or newer is required.
  - `staticProvider`: move `historicalIncidents` into `incidents` with `active: false`.
  - Custom providers: replace `getComponents`, `getIncidents` and `getHistoricalIncidents` with one `load()` that returns `{ components, incidents }`.
  - `logo` and `favicon` are now paths relative to the config file. If you set `logo: "logo.svg"` to show `public/logo.svg`, delete the line: files in `public/` named `logo.*` or `favicon.*` are used automatically.
  - Incident descriptions are sanitised, so scripts and inline event handlers in issue bodies no longer render.
- 9ff900b: Rework how the status page is built with Vite. Your project is now the Vite root, so `public/` works like in any Vite app, and the new `issue-status/vite` plugin is exported for running Vite directly.
  
  - `logo` and `favicon` are paths relative to the config file. They're bundled and hashed, and a missing file fails the build with a clear error. When omitted, `public/logo.*` and `public/favicon.*` are used.
  - The page title and description are escaped, and the favicon gets the right MIME type for its extension.
  - The config is now bundled into the page. Previously production builds imported it from an absolute path on the build machine.
  - Locales load when the package is installed from npm.
  - New CLI flags: `--config`, `--port`, `--host` and `--help`.

### Patch Changes

- 9ff900b: Fix `issue-status build` failing with `ERR_MODULE_NOT_FOUND` for `dayjs/esm/constant`, fix the `create-issue-status` bin pointing at a missing file, and update all dependencies. New projects now depend on the current `issue-status` version.

## 0.2.1

### Patch Changes

- d2084c2: Fix tsx dependency declaration

## 0.2.0

### Minor Changes

- 47c70a6: Add localisation support for Spanish, French and German
- 133d9f0: Add branding configuration

### Patch Changes

- e84102b: Reduce GitLab provider cache duration from 10 minutes to 30 seconds for more responsive updates
- e740a4c: Optimise data fetching

## 0.1.3

### Patch Changes

- 5eef69f: Fix gitlab provider payload

## 0.1.2

### Patch Changes

- b6d0268: Tweak status page colors

## 0.1.1

### Patch Changes

- d95ca8e: github: only show incidents from the past 14 days
- d95ca8e: gitlab: only show incidents from the past 14 days

## 0.1.0

### Minor Changes

- fe1cca4: Add gitlab provider

### Patch Changes

- 4ae03e0: Update the subcomponent chevron icons

## 0.0.28

### Patch Changes

- 0b73833: Add support for sub-components
- b6a7753: Show overall system status

## 0.0.27

### Patch Changes

- 432bf08: Fix md gfm html specific issues
- 8b8af47: Fix markdown typoography styling
- 5c6573e: Add proper support for GitHub Flavoured Markdown

## 0.0.26

### Patch Changes

- Fix vite config path

## 0.0.25

### Patch Changes

- Fix index.html not being published

## 0.0.24

### Patch Changes

- Explicitly state published files

## 0.0.23

### Patch Changes

- Fix entrypoint

## 0.0.22

### Patch Changes

- Refactor packages to use Vite's internal JavaScript API

## 0.0.21

### Patch Changes

- Utilise vite shims for pkg managers

## 0.0.20

### Patch Changes

- Refactor internal bin to utilise vite's javascript api

## 0.0.19

### Patch Changes

- WIP

## 0.0.18

### Patch Changes

- d04e0b9: Fix issues with locating vite executable

## 0.0.17

### Patch Changes

- Fix file system permissions when importing the config

## 0.0.16

### Patch Changes

- WIP

## 0.0.15

### Patch Changes

- Fix incorrect labeling of devDependencies

## 0.0.14

### Patch Changes

- Fix the working directory of vite

## 0.0.13

### Patch Changes

- WIP

## 0.0.12

### Patch Changes

- WIP

## 0.0.11

### Patch Changes

- WIP

## 0.0.10

### Patch Changes

- Add support for handling yarn and npm

## 0.0.9

### Patch Changes

- Utilise npx to find executables to avoid pnpm issues

## 0.0.8

### Patch Changes

- Work through multiple publishing issues

## 0.0.7

### Patch Changes

- Fix

## 0.0.6

### Patch Changes

- Fix shabang

## 0.0.5

### Patch Changes

- Fix dependencies

## 0.0.4

### Patch Changes

- Add init commands to bin

## 0.0.3

### Patch Changes

- Fixup readme during publishing

## 0.0.2

### Patch Changes

- Fixup released code

## 0.0.1

### Patch Changes

- Init
