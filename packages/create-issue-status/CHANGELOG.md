# create-issue-status

## 0.2.0

### Minor Changes

- 9ff900b: - Require Node.js 22.12 or newer.
  - Incident descriptions are rendered with `marked` instead of `react-markdown`, cutting the main bundle by about a third.
  - `create-issue-status` writes the latest published `issue-status` version into new projects. Offline, it falls back to the version in the template.
  - Releases are published with npm trusted publishing (OIDC) instead of a stored npm token.
- d27a4b9: Static rendering, with one provider contract.
  
  - **Breaking:** a provider is now a single `load(context)` function that returns `{ components, incidents }`, instead of `getComponents`, `getIncidents` and `getHistoricalIncidents`. Resolved incidents go in `incidents` with `active: false`. `staticProvider` takes the same `{ components, incidents }`: move `historicalIncidents` into `incidents`.
  - New `render` option. `"client"` (default) fetches in the browser, as before. `"static"` fetches once at build time, leaves the provider out of the page and shows when the data was fetched.
  - Static builds embed the data in `index.html` (`<script type="application/json" id="issue-status-snapshot">`), so it can be swapped without rebuilding the page's code, and write it to `status.json`, a versioned `StatusSnapshot`. Turn it off with `statusJson: false`.
  - The `github` and `gitlab` providers use `GITHUB_TOKEN` or `GITLAB_TOKEN` at build time, which raises rate limits and allows private repositories. Tokens never reach the browser.
  - New exports: `loadSnapshot` and the `StatusSnapshot`, `StatusData`, `ProviderContext`, `RenderMode` and `Runtime` types.

### Patch Changes

- 9ff900b: Fix `issue-status build` failing with `ERR_MODULE_NOT_FOUND` for `dayjs/esm/constant`, fix the `create-issue-status` bin pointing at a missing file, and update all dependencies. New projects now depend on the current `issue-status` version.

## 0.1.3

### Patch Changes

- c29b5ac: Bump template versions

## 0.1.2

### Patch Changes

- c892ea4: Don't copy \_gitignore

## 0.1.1

### Patch Changes

- 3b6a7ca: Fix .gitignore copying

## 0.1.0

### Minor Changes

- fe1cca4: Add gitlab provider template

### Patch Changes

- d8750c6: Ensure .gitignore is copied during setup

## 0.0.5

### Patch Changes

- Refactor packages to use Vite's internal JavaScript API

## 0.0.4

### Patch Changes

- d04e0b9: Fix issues with locating vite executable

## 0.0.3

### Patch Changes

- Fixup picocolors import for CJS

## 0.0.2

### Patch Changes

- Fix exported cli package

## 0.0.1

### Patch Changes

- Initial release
