import type { ComponentType } from "../api/types";

/** Label → component status, shared by the issue-tracker providers. */
const STATUS_LABELS = new Map<string, ComponentType["status"]>([
  ["operational", "operational"],
  ["degraded performance", "degradedPerformance"],
  ["partial outage", "partialOutage"],
  ["major outage", "majorOutage"],
  ["unknown", "unknown"],
]);

export const DEFAULT_HISTORY_DAYS = 14;

export const statusFromLabels = (labels: string[]): ComponentType["status"] =>
  labels.map((label) => STATUS_LABELS.get(label)).find(Boolean) ?? "unknown";

/**
 * Builds components from issues titled `Parent` and `Parent > Child`.
 * Children whose parent doesn't exist are dropped.
 */
export const buildComponentHierarchy = (
  issues: { id: number | string; title: string; labels: string[] }[],
): ComponentType[] => {
  // Sorting puts each parent before its children.
  const sorted = [...issues].sort((a, b) => a.title.localeCompare(b.title));
  const separator = " > ";

  return sorted.reduce<ComponentType[]>((components, { id, title, labels }) => {
    const status = statusFromLabels(labels);

    if (!title.includes(separator)) {
      components.push({ id: String(id), name: title, status });
      return components;
    }

    const [parentName, childName] = title.split(separator);
    const parent = components.find((c) => c.name === parentName.trim());

    if (parent) {
      parent.children ??= [];
      parent.children.push({ id: String(id), name: childName.trim(), status });
    }

    return components;
  }, []);
};

export const daysAgo = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

const nextLink = (link: string | null) =>
  link?.match(/<([^>]+)>;\s*rel="next"/)?.[1];

/**
 * GETs a JSON array, following `Link: rel="next"` pagination (GitHub and GitLab
 * both send it) up to `maxPages`. Uses only `fetch`, so it runs in the browser
 * and in Node (e.g. at build time).
 */
export const fetchAllPages = async <T>(
  url: string,
  init: RequestInit = {},
  maxPages = 10,
): Promise<T[]> => {
  const items: T[] = [];
  let next: string | undefined = url;

  for (let page = 0; next && page < maxPages; page++) {
    const response: Response = await fetch(next, init);

    if (!response.ok) {
      throw new Error(
        `Request to ${new URL(next).origin} failed: ${response.status} ${response.statusText}`,
      );
    }

    items.push(...((await response.json()) as T[]));
    next = nextLink(response.headers.get("link"));
  }

  return items;
};
