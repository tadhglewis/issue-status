import { describe, expect, test } from "vitest";
import { combine } from "./combine";
import { staticProvider } from "./static";
import type { Provider } from "../api/types";

const context = { runtime: "browser" as const, env: {} };

const incident = (id: string, createdAt: string) => ({
  id,
  title: `Incident ${id}`,
  description: "",
  active: false,
  scheduled: false,
  createdAt,
});

const api = staticProvider({
  components: [
    {
      id: "1",
      name: "API",
      status: "operational",
      children: [{ id: "2", name: "Auth", status: "partialOutage" }],
    },
  ],
  incidents: [incident("1", "2024-05-01T00:00:00Z")],
});

const web = staticProvider({
  components: [{ id: "1", name: "Website", status: "operational" }],
  incidents: [incident("1", "2024-05-02T00:00:00Z")],
});

describe("combine", () => {
  test("merges an array of providers", async () => {
    const data = await combine([api, web]).load(context);

    expect(data.components.map(({ id, name }) => ({ id, name }))).toEqual([
      { id: "0:1", name: "API" },
      { id: "1:1", name: "Website" },
    ]);
    expect(data.components[0].children?.[0].id).toBe("0:2");
    expect(data.incidents.map(({ id }) => id)).toEqual(["1:1", "0:1"]);
  });

  test("groups an object of providers by key", async () => {
    const data = await combine({ Core: api, Web: web }).load(context);

    expect(data.components).toEqual([
      {
        id: "Core",
        name: "Core",
        status: "partialOutage",
        children: [
          { id: "Core:1", name: "API", status: "operational" },
          { id: "Core:2", name: "API > Auth", status: "partialOutage" },
        ],
      },
      {
        id: "Web",
        name: "Web",
        status: "operational",
        children: [{ id: "Web:1", name: "Website", status: "operational" }],
      },
    ]);
  });

  test("fails when any provider fails", async () => {
    const broken: Provider = {
      load: () => Promise.reject(new Error("down")),
    };

    await expect(combine([api, broken]).load(context)).rejects.toThrow("down");
  });

  test("runs where every provider can, with the shortest cache time", () => {
    const nodeOnly: Provider = { ...web, runtimes: ["node"], cacheTime: 5 };
    const provider = combine([{ ...api, cacheTime: 10 }, nodeOnly]);

    expect(provider.runtimes).toEqual(["node"]);
    expect(provider.cacheTime).toBe(5);
  });

  test("throws when providers share no runtime", () => {
    expect(() =>
      combine([
        { ...api, runtimes: ["node"] },
        { ...web, runtimes: ["browser"] },
      ]),
    ).toThrow("same place");
  });
});
