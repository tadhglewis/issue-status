import type { IncidentType, ProviderContext } from "../api/types";
import { defineProvider } from "./define";
import {
  DEFAULT_HISTORY_DAYS,
  buildComponentHierarchy,
  daysAgo,
  fetchAllPages,
} from "./shared";

type GitHubIssue = {
  id: number;
  title: string;
  body?: string | null;
  labels: (string | { name?: string | null })[];
  created_at: string;
  closed_at: string | null;
  /** Present when the "issue" is a pull request. */
  pull_request?: unknown;
};

const labelNames = (issue: GitHubIssue) =>
  issue.labels
    .map((label) => (typeof label === "string" ? label : label.name))
    .filter((name): name is string => Boolean(name));

/**
 * GitHub provider which uses GitHub Issues with specific labels as the data source.
 *
 * Responses are cached in the browser for 10 minutes to stay within GitHub's
 * unauthenticated rate limit of 60 requests per hour: with 3 requests per page
 * load that is at most 18 requests an hour.
 *
 * At build time a `GITHUB_TOKEN` environment variable is used when set, which raises
 * the rate limit and allows private repositories. It never reaches the browser.
 *
 * https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
 */
export const github = defineProvider(
  ({
    owner,
    repo,
    historyDays = DEFAULT_HISTORY_DAYS,
  }: {
    owner: string;
    repo: string;
    /** How many days of closed incidents to show. Defaults to 14. */
    historyDays?: number;
  }) => {
    const getIssues = async (
      context: ProviderContext,
      params: Record<string, string>,
    ) => {
      const url = new URL(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues`,
      );
      for (const [key, value] of Object.entries({
        per_page: "100",
        ...params,
      })) {
        url.searchParams.set(key, value);
      }

      const token =
        context.runtime === "node" ? context.env.GITHUB_TOKEN : undefined;

      const issues = await fetchAllPages<GitHubIssue>(url.href, {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        signal: context.signal,
      });

      // The issues API also returns pull requests.
      return issues.filter((issue) => !issue.pull_request);
    };

    const getIncidents = async (
      context: ProviderContext,
      state: "open" | "closed",
    ): Promise<IncidentType[]> => {
      const issues = await getIssues(context, {
        labels: "issue status,incident",
        state,
        ...(state === "closed" && { since: daysAgo(historyDays) }),
      });

      return issues.map((issue) => ({
        id: String(issue.id),
        title: issue.title,
        description: issue.body ?? "",
        createdAt: issue.created_at,
        scheduled: labelNames(issue).includes("maintenance"),
        active: !issue.closed_at,
      }));
    };

    return {
      load: async (context) => {
        const [componentIssues, open, closed] = await Promise.all([
          getIssues(context, { labels: "issue status,component" }),
          getIncidents(context, "open"),
          getIncidents(context, "closed"),
        ]);

        return {
          components: buildComponentHierarchy(
            componentIssues.map((issue) => ({
              ...issue,
              labels: labelNames(issue),
            })),
          ),
          incidents: [...open, ...closed],
        };
      },
      cacheTime: 10 * 60 * 1000,
    };
  },
);
