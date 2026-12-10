---
"issue-status": minor
"create-issue-status": minor
---

- Require Node.js 22.12 or newer.
- Incident descriptions are rendered with `marked` instead of `react-markdown`, cutting the main bundle by about a third.
- `create-issue-status` writes the latest published `issue-status` version into new projects. Offline, it falls back to the version in the template.
- Releases are published with npm trusted publishing (OIDC) instead of a stored npm token.
