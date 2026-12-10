import type { IncidentType } from "../api/types";
import { defineProvider } from "./define";
import {
  DEFAULT_HISTORY_DAYS,
  buildComponentHierarchy,
  daysAgo,
  fetchAllPages,
} from "./shared";

type GitLabIssue = {
  id: number;
  title: string;
  description: string | null;
  labels: string[];
  created_at: string;
  closed_at: string | null;
};

/**
 * GitLab provider which uses GitLab Issues with specific labels as the data source.
 *
 * Responses are cached in the browser for 30 seconds: with 3 requests per page
 * load that is 6 requests a minute, about 1% of GitLab.com's unauthenticated
 * limit of 500 requests a minute per IP.
 *
 * https://docs.gitlab.com/user/gitlab_com/#rate-limits-on-gitlabcom
 */
export const gitlab = defineProvider(
  ({
    projectId,
    host = "https://gitlab.com",
    historyDays = DEFAULT_HISTORY_DAYS,
  }: {
    /** Numeric project ID or full path, e.g. `"group/project"`. */
    projectId: string;
    /** Defaults to `https://gitlab.com`. */
    host?: string;
    /** How many days of closed incidents to show. Defaults to 14. */
    historyDays?: number;
  }) => {
    const getIssues = (params: Record<string, string>) => {
      const url = new URL(
        `/api/v4/projects/${encodeURIComponent(projectId)}/issues`,
        host,
      );
      for (const [key, value] of Object.entries({
        per_page: "100",
        ...params,
      })) {
        url.searchParams.set(key, value);
      }

      return fetchAllPages<GitLabIssue>(url.href);
    };

    const getIncidents = async (
      state: "opened" | "closed",
    ): Promise<IncidentType[]> => {
      const issues = await getIssues({
        labels: "issue status,incident",
        state,
        ...(state === "closed" && { updated_after: daysAgo(historyDays) }),
      });

      return issues.map((issue) => ({
        id: String(issue.id),
        title: issue.title,
        description: issue.description ?? "",
        createdAt: issue.created_at,
        scheduled: issue.labels.includes("maintenance"),
        active: !issue.closed_at,
      }));
    };

    return {
      getComponents: async () =>
        buildComponentHierarchy(
          await getIssues({ labels: "issue status,component" }),
        ),
      getIncidents: () => getIncidents("opened"),
      getHistoricalIncidents: () => getIncidents("closed"),
      cacheTime: 30 * 1000,
    };
  },
);
