import { afterEach, describe, expect, test, vi } from "vitest";
import { loadSnapshot, resolveRenderMode, toProvider } from "./snapshot";
import type { Provider, StatusData } from "./types";

const data = {
  components: [{ id: "1", name: "API", status: "operational" as const }],
  incidents: [],
};

describe("loadSnapshot", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("wraps provider data with a schema version and time", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2024-06-01T00:00:00Z"));

    const load = vi.fn<Provider["load"]>(async () => data as StatusData);
    const snapshot = await loadSnapshot(
      { load },
      { runtime: "node", env: { TOKEN: "x" } },
    );

    expect(snapshot).toEqual({
      schemaVersion: 1,
      generatedAt: "2024-06-01T00:00:00.000Z",
      ...data,
    });
    expect(load).toHaveBeenCalledWith({ runtime: "node", env: { TOKEN: "x" } });
  });

  test("rejects data in the wrong shape", async () => {
    const provider = {
      load: () => ({ components: [] }),
    } as unknown as Provider;

    await expect(
      loadSnapshot(provider, { runtime: "browser", env: {} }),
    ).rejects.toThrow("must return { components: [], incidents: [] }");
  });
});

describe("resolveRenderMode", () => {
  const provider = (runtimes?: Provider["runtimes"]): Provider => ({
    load: () => data,
    runtimes,
  });

  test("defaults to client, or static for build-time-only providers", () => {
    expect(resolveRenderMode(provider(), undefined)).toBe("client");
    expect(resolveRenderMode(provider(["node"]), undefined)).toBe("static");
    expect(resolveRenderMode(provider(["browser"]), undefined)).toBe("client");
  });

  test("keeps a supported choice", () => {
    expect(resolveRenderMode(provider(), "client")).toBe("client");
    expect(resolveRenderMode(provider(["node"]), "static")).toBe("static");
  });

  test("rejects modes the provider can't run in", () => {
    expect(() => resolveRenderMode(provider(["browser"]), "static")).toThrow(
      "only runs in the browser",
    );
    expect(() => resolveRenderMode(provider(["node"]), "hybrid")).toThrow(
      'Use render: "static"',
    );
  });
});

describe("toProvider", () => {
  test("adapts the deprecated three-function shape", async () => {
    const provider = toProvider({
      getComponents: () => data.components,
      getIncidents: async () => [
        {
          id: "1",
          title: "Now",
          description: "",
          active: true,
          scheduled: false,
          createdAt: "2024-01-01T00:00:00Z",
        },
      ],
      getHistoricalIncidents: () => [],
      cacheTime: 5,
    });

    expect(provider.cacheTime).toBe(5);
    expect(await provider.load({ runtime: "browser", env: {} })).toMatchObject({
      components: data.components,
      incidents: [{ id: "1" }],
    });
  });

  test("returns load() providers unchanged", () => {
    const provider: Provider = { load: () => data };
    expect(toProvider(provider)).toBe(provider);
  });
});
