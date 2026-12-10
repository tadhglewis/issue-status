import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { github } from "./github";
import type { Provider, ProviderContext } from "../api/types";
import { mockFetch, requestedUrls } from "./test-utils";

const load = (provider: Provider, context: Partial<ProviderContext> = {}) =>
  Promise.resolve(provider.load({ runtime: "browser", env: {}, ...context }));

const closedRequest = (fetchMock: ReturnType<typeof mockFetch>) =>
  requestedUrls(fetchMock).find(
    (url) => url.searchParams.get("state") === "closed",
  )!;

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

    expect((await load(provider())).components).toEqual([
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

  test("maps open issues to active incidents, then closed ones", async () => {
    mockFetch(route);

    const { incidents } = await load(provider());
    expect(incidents.filter((incident) => incident.active)).toEqual([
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

    const { incidents } = await load(provider());
    expect(incidents.filter((incident) => !incident.active)).toEqual([
      {
        id: "11",
        title: "Resolved outage",
        description: "Fixed",
        createdAt: "2024-05-20T00:00:00Z",
        scheduled: false,
        active: false,
      },
    ]);

    expect(closedRequest(fetchMock).searchParams.get("since")).toBe(
      "2024-05-18T00:00:00.000Z",
    );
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
        : [],
    );

    const { incidents } = await load(provider());
    expect(incidents.map((incident) => incident.id)).toEqual(["12", "13"]);
  });

  test("follows Link pagination", async () => {
    const fetchMock = mockFetch((url) => {
      if (url.searchParams.get("labels") !== "issue status,component")
        return [];
      if (url.searchParams.get("page") === "2") return [componentIssues[2]];
      return new Response(JSON.stringify([componentIssues[3]]), {
        headers: {
          link: `<${url.href}&page=2>; rel="next", <${url.href}&page=2>; rel="last"`,
        },
      });
    });

    const { components } = await load(provider());
    expect(components.map((component) => component.name)).toEqual([
      "Payment Processor",
      "Website",
    ]);
    // Two pages of components, one each of open and closed incidents.
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(requestedUrls(fetchMock)[0].searchParams.get("per_page")).toBe(
      "100",
    );
  });

  test("uses a custom history window", async () => {
    const fetchMock = mockFetch(route);

    await load(
      github({ owner: "tadhglewis", repo: "issue-status", historyDays: 30 }),
    );

    expect(closedRequest(fetchMock).searchParams.get("since")).toBe(
      "2024-05-02T00:00:00.000Z",
    );
  });

  test("throws on API errors", async () => {
    mockFetch(
      () =>
        new Response("rate limited", { status: 403, statusText: "Forbidden" }),
    );

    await expect(load(provider())).rejects.toThrow(
      "Request to https://api.github.com failed: 403 Forbidden",
    );
  });

  test("sends GITHUB_TOKEN at build time only", async () => {
    const authHeaders = async (runtime: ProviderContext["runtime"]) => {
      const fetchMock = mockFetch(route);
      await load(provider(), { runtime, env: { GITHUB_TOKEN: "secret" } });
      return fetchMock.mock.calls.map(
        ([, init]) =>
          (init?.headers as Record<string, string> | undefined)?.Authorization,
      );
    };

    expect(await authHeaders("node")).toEqual(Array(3).fill("Bearer secret"));
    expect(await authHeaders("browser")).toEqual(Array(3).fill(undefined));
  });
});
