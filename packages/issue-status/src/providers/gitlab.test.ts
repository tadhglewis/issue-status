import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { gitlab } from "./gitlab";
import { mockFetch, requestedUrls } from "./test-utils";

const issue = (
  id: number,
  title: string,
  labels: string[],
  extra: Partial<{
    description: string | null;
    created_at: string;
    closed_at: string | null;
  }> = {},
) => ({
  id,
  iid: id,
  title,
  labels,
  description: null,
  created_at: "2024-05-01T00:00:00Z",
  closed_at: null,
  ...extra,
});

const components = [
  issue(1, "API", ["issue status", "component", "partial outage"]),
  issue(2, "API > Auth", ["issue status", "component", "operational"]),
  issue(3, "Website", ["issue status", "component"]),
];

const openIncidents = [
  issue(
    10,
    "Planned maintenance",
    ["issue status", "incident", "maintenance"],
    {
      description: "Upgrading",
      created_at: "2024-05-30T00:00:00Z",
    },
  ),
];

const closedIncidents = [
  issue(9, "Old incident", ["issue status", "incident"], {
    description: "Done",
    created_at: "2024-05-25T00:00:00Z",
    closed_at: "2024-05-25T01:00:00Z",
  }),
];

const route = (url: URL) => {
  if (!url.pathname.endsWith("/projects/70936298/issues")) return;
  const labels = url.searchParams.get("labels");
  const state = url.searchParams.get("state");

  if (labels === "issue status,component") return components;
  if (labels === "issue status,incident" && state === "opened")
    return openIncidents;
  if (labels === "issue status,incident" && state === "closed")
    return closedIncidents;
};

describe("gitlab", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2024-06-01T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test("builds the component hierarchy", async () => {
    mockFetch(route);

    expect(await gitlab({ projectId: "70936298" }).getComponents()).toEqual([
      {
        id: "1",
        name: "API",
        status: "partialOutage",
        children: [{ id: "2", name: "Auth", status: "operational" }],
      },
      { id: "3", name: "Website", status: "unknown" },
    ]);
  });

  test("maps open issues to incidents", async () => {
    mockFetch(route);

    expect(await gitlab({ projectId: "70936298" }).getIncidents()).toEqual([
      {
        id: "10",
        title: "Planned maintenance",
        description: "Upgrading",
        createdAt: "2024-05-30T00:00:00Z",
        scheduled: true,
        active: true,
      },
    ]);
  });

  test("fetches recently closed incidents from a custom host", async () => {
    const fetchMock = mockFetch(route);

    expect(
      await gitlab({
        projectId: "70936298",
        host: "https://gitlab.example.com",
      }).getHistoricalIncidents(),
    ).toEqual([
      {
        id: "9",
        title: "Old incident",
        description: "Done",
        createdAt: "2024-05-25T00:00:00Z",
        scheduled: false,
        active: false,
      },
    ]);

    const [url] = requestedUrls(fetchMock);
    expect(url.host).toBe("gitlab.example.com");
    expect(url.searchParams.get("updated_after")).toBe(
      "2024-05-18T00:00:00.000Z",
    );
  });

  test("encodes project paths", async () => {
    const fetchMock = mockFetch(() => []);

    await gitlab({ projectId: "group/sub/project" }).getComponents();

    expect(requestedUrls(fetchMock)[0].pathname).toBe(
      "/api/v4/projects/group%2Fsub%2Fproject/issues",
    );
  });
});
