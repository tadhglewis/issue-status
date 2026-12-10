import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { gitlab } from "./gitlab";
import type { Provider, ProviderContext } from "../api/types";
import { mockFetch, requestedUrls } from "./test-utils";

const load = (provider: Provider, context: Partial<ProviderContext> = {}) =>
  Promise.resolve(provider.load({ runtime: "browser", env: {}, ...context }));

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

    expect((await load(gitlab({ projectId: "70936298" }))).components).toEqual([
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

    const { incidents } = await load(gitlab({ projectId: "70936298" }));
    expect(incidents.filter((incident) => incident.active)).toEqual([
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

    const { incidents } = await load(
      gitlab({ projectId: "70936298", host: "https://gitlab.example.com" }),
    );
    expect(incidents.filter((incident) => !incident.active)).toEqual([
      {
        id: "9",
        title: "Old incident",
        description: "Done",
        createdAt: "2024-05-25T00:00:00Z",
        scheduled: false,
        active: false,
      },
    ]);

    const url = requestedUrls(fetchMock).find(
      (url) => url.searchParams.get("state") === "closed",
    )!;
    expect(url.host).toBe("gitlab.example.com");
    expect(url.searchParams.get("updated_after")).toBe(
      "2024-05-18T00:00:00.000Z",
    );
  });

  test("encodes project paths", async () => {
    const fetchMock = mockFetch(() => []);

    await load(gitlab({ projectId: "group/sub/project" }));

    expect(requestedUrls(fetchMock)[0].pathname).toBe(
      "/api/v4/projects/group%2Fsub%2Fproject/issues",
    );
  });

  test("sends GITLAB_TOKEN at build time only", async () => {
    const tokens = async (runtime: ProviderContext["runtime"]) => {
      const fetchMock = mockFetch(route);
      await load(gitlab({ projectId: "70936298" }), {
        runtime,
        env: { GITLAB_TOKEN: "secret" },
      });
      return fetchMock.mock.calls.map(
        ([, init]) =>
          (init?.headers as Record<string, string> | undefined)?.[
            "PRIVATE-TOKEN"
          ],
      );
    };

    expect(await tokens("node")).toEqual(Array(3).fill("secret"));
    expect(await tokens("browser")).toEqual(Array(3).fill(undefined));
  });
});
