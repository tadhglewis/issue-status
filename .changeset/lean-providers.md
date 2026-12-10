---
"issue-status": minor
---

Leaner runtime and a public provider API.

- The GitHub and GitLab providers now use `fetch` directly instead of Octokit and Gitbeaker. They follow pagination (up to 1,000 issues), skip pull requests and report API errors clearly.
- New `historyDays` option for both, the number of days of closed incidents to show (default 14).
- New `defineProvider` helper and exported `ComponentType`/`IncidentType` types for writing custom providers.
- Incident Markdown is sanitised with `rehype-sanitize`, so scripts and event handlers in issue bodies are no longer rendered.
- Dates are formatted with `Intl` (dayjs removed).
- The bundle is about 15% smaller than with the old SDKs.
