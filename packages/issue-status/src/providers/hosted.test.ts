import { afterEach, describe, expect, test, vi } from "vitest";
import { hosted } from "./hosted";
import { mockFetch } from "./test-utils";

const context = { runtime: "node" as const, env: {} };
const provider = hosted({ url: "https://status.test/status.json" });
const snapshot = {
  schemaVersion: 1,
  generatedAt: "2024-06-01T00:00:00.000Z",
  components: [{ id: "1", name: "API", status: "operational" }],
  incidents: [],
};

describe("hosted", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("reads a published snapshot", async () => {
    mockFetch(() => snapshot);
    await expect(provider.load(context)).resolves.toEqual(snapshot);
  });

  test("rejects a failed request, another format and a newer schema", async () => {
    mockFetch(() => new Response("", { status: 503 }));
    await expect(provider.load(context)).rejects.toThrow("503");

    mockFetch(() => ({ page: {} }));
    await expect(provider.load(context)).rejects.toThrow(
      "isn't a status snapshot",
    );

    mockFetch(() => ({ ...snapshot, schemaVersion: 2 }));
    await expect(provider.load(context)).rejects.toThrow("Update issue-status");
  });
});
