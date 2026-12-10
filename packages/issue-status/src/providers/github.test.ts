import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { github } from "./github";
import { mockFetch, requestedUrls } from "./test-utils";

const label = (name: string) => ({ id: name.length, name });

const componentIssues = [
  {
    id: 4,
    title: "CDN",
    body: null,
    labels: [label("issue status"), label("component")],
    created_at: "2024-05-01T00:00:00Z",
    closed_at: null,
  },
  {
    id: 246,
    title: "CDN > Oceania",
    body: null,
    labels: [
      label("issue status"),
      label("component"),
      label("degraded performance"),
    ],
    created_at: "2024-05-01T00:00:00Z",
    closed_at: null,
  },
  {
    id: 2,
    title: "Website",
    body: null,
    labels: ["issue status", "component", "operational"],
    created_at: "2024-05-01T00:00:00Z",
    closed_at: null,
  },
  {
    id: 16,
    title: "Payment Processor",
    body: null,
    labels: [label("issue status"), label("component"), label("major outage")],
    created_at: "2024-05-01T00:00:00Z",
    closed_at: null,
  },
];

const openIncidents = [
  {
    id: 12,
    title: "Our services may be temporarily unavailable",
    body: "We are **investigating**",
    labels: [label("issue status"), label("incident")],
    created_at: "2024-05-21T08:18:51Z",
    closed_at: null,
  },
  {
    id: 13,
    title: "Database upgrade",
    body: null,
    labels: [label("issue status"), label("incident"), label("maintenance")],
    created_at: "2024-05-22T00:00:00Z",
    closed_at: null,
  },
];

const closedIncidents = [
  {
    id: 11,
    title: "Resolved outage",
    body: "Fixed",
    labels: [label("issue status"), label("incident")],
    created_at: "2024-05-20T00:00:00Z",
    closed_at: "2024-05-20T02:00:00Z",
  },
];

const route = (url: URL) => {
  if (url.pathname !== "/repos/tadhglewis/issue-status/issues") return;
  const labels = url.searchParams.get("labels");
  const state = url.searchParams.get("state");

  if (labels === "issue status,component") return componentIssues;
  if (labels === "issue status,incident" && state === "open")
    return openIncidents;
  if (labels === "issue status,incident" && state === "closed")
    return closedIncidents;
};

describe("github", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2024-06-01T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const provider = () => github({ owner: "tadhglewis", repo: "issue-status" });

  test("builds the component hierarchy from labelled issues", async () => {
    mockFetch(route);

    expect(await provider().getComponents()).toEqual([
      {
        id: "4",
        name: "CDN",
        status: "unknown",
        children: [
          { id: "246", name: "Oceania", status: "degradedPerformance" },
        ],
      },
      { id: "16", name: "Payment Processor", status: "majorOutage" },
      { id: "2", name: "Website", status: "operational" },
    ]);
  });

  test("maps open issues to active incidents", async () => {
    mockFetch(route);

    expect(await provider().getIncidents()).toEqual([
      {
        id: "12",
        title: "Our services may be temporarily unavailable",
        description: "We are **investigating**",
        createdAt: "2024-05-21T08:18:51Z",
        scheduled: false,
        active: true,
      },
      {
        id: "13",
        title: "Database upgrade",
        description: "",
        createdAt: "2024-05-22T00:00:00Z",
        scheduled: true,
        active: true,
      },
    ]);
  });

  test("fetches closed incidents from the last 14 days", async () => {
    const fetchMock = mockFetch(route);

    expect(await provider().getHistoricalIncidents()).toEqual([
      {
        id: "11",
        title: "Resolved outage",
        description: "Fixed",
        createdAt: "2024-05-20T00:00:00Z",
        scheduled: false,
        active: false,
      },
    ]);

    const [url] = requestedUrls(fetchMock);
    expect(url.searchParams.get("since")).toBe("2024-05-18T00:00:00.000Z");
  });

  test("caches for 10 minutes", () => {
    expect(provider().cacheTime).toBe(10 * 60 * 1000);
  });

  test("skips pull requests returned by the issues API", async () => {
    mockFetch((url) =>
      url.searchParams.get("state") === "open"
        ? [
            ...openIncidents,
            { ...openIncidents[0], id: 99, pull_request: { url: "x" } },
          ]
        : undefined,
    );

    const incidents = await provider().getIncidents();
    expect(incidents.map((incident) => incident.id)).toEqual(["12", "13"]);
  });

  test("follows Link pagination", async () => {
    const fetchMock = mockFetch((url) => {
      if (url.searchParams.get("page") === "2") return [componentIssues[2]];
      return new Response(JSON.stringify([componentIssues[3]]), {
        headers: {
          link: `<${url.href}&page=2>; rel="next", <${url.href}&page=2>; rel="last"`,
        },
      });
    });

    const components = await provider().getComponents();
    expect(components.map((component) => component.name)).toEqual([
      "Payment Processor",
      "Website",
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(requestedUrls(fetchMock)[0].searchParams.get("per_page")).toBe(
      "100",
    );
  });

  test("uses a custom history window", async () => {
    const fetchMock = mockFetch(route);

    await github({
      owner: "tadhglewis",
      repo: "issue-status",
      historyDays: 30,
    }).getHistoricalIncidents();

    expect(requestedUrls(fetchMock)[0].searchParams.get("since")).toBe(
      "2024-05-02T00:00:00.000Z",
    );
  });

  test("throws on API errors", async () => {
    mockFetch(
      () =>
        new Response("rate limited", { status: 403, statusText: "Forbidden" }),
    );

    await expect(provider().getComponents()).rejects.toThrow(
      "Request to https://api.github.com failed: 403 Forbidden",
    );
  });
});
