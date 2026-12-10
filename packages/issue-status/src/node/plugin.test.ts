import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { build } from "vite";
import { afterEach, describe, expect, test } from "vitest";
import { issueStatus } from "./plugin";

const fixture = path.resolve(import.meta.dirname, "../../test/fixture");
const tmpDirs: string[] = [];

const copyFixture = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "issue-status-"));
  fs.cpSync(fixture, dir, { recursive: true });
  tmpDirs.push(dir);
  return dir;
};

const buildAt = (root: string) =>
  build({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [issueStatus()],
  });

/** Edits the fixture's config file in place. */
const editConfig = (root: string, edit: (source: string) => string) => {
  const file = path.join(root, "issue-status.config.ts");
  fs.writeFileSync(file, edit(fs.readFileSync(file, "utf8")));
};

const withRender = (render: string) => (source: string) =>
  source.replace("provider: {", `render: "${render}",\n  provider: {`);

const failingProvider = (source: string) =>
  source.replace("return {", `throw new Error("API down");\n      return {`);

/** All built JavaScript, concatenated. */
const builtJs = (root: string) => {
  const dir = path.join(root, "dist/assets");
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".js"))
    .map((file) => fs.readFileSync(path.join(dir, file), "utf8"))
    .join("\n");
};

/** Matches the snapshot's generatedAt, which only exists in the bundle when inlined. */
const INLINED_SNAPSHOT = /\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z/;

const statusJson = (root: string) => {
  const file = path.join(root, "dist/status.json");
  return fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, "utf8"))
    : undefined;
};

afterEach(() => {
  for (const dir of tmpDirs.splice(0)) fs.rmSync(dir, { recursive: true });
});

describe("issueStatus plugin", () => {
  test("builds a page with escaped metadata, a hashed logo and the public favicon", async () => {
    const root = copyFixture();
    await buildAt(root);

    const html = fs.readFileSync(path.join(root, "dist/index.html"), "utf8");
    expect(html).toContain(
      "<title>Acme &lt;Status&gt; &amp; &quot;Co&quot;</title>",
    );
    expect(html).toContain(
      '<meta name="description" content="Status for &lt;Acme&gt; &amp; friends">',
    );
    expect(html).toContain(
      '<link rel="icon" type="image/x-icon" href="./favicon.ico">',
    );

    const assets = fs.readdirSync(path.join(root, "dist/assets"));
    expect(assets.some((file) => /^logo-[\w-]+\.svg$/.test(file))).toBe(true);
  }, 30_000);

  test("hashes a favicon referenced from the config", async () => {
    const root = copyFixture();
    editConfig(root, (source) =>
      source.replace(
        `logo: "./assets/logo.svg",`,
        `favicon: "./assets/logo.svg",`,
      ),
    );

    await buildAt(root);

    const html = fs.readFileSync(path.join(root, "dist/index.html"), "utf8");
    expect(html).toMatch(
      /<link rel="icon" type="image\/svg\+xml" href="\.\/assets\/logo-[\w-]+\.svg">/,
    );
  }, 30_000);

  test("fails clearly when the logo doesn't exist", async () => {
    const root = copyFixture();
    fs.rmSync(path.join(root, "assets/logo.svg"));

    await expect(buildAt(root)).rejects.toThrow(
      /`logo` in issue-status\.config\.ts points to "\.\/assets\/logo\.svg", but .* does not exist/,
    );
  });

  test("fails clearly when there is no config file", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "issue-status-"));
    tmpDirs.push(root);

    await expect(buildAt(root)).rejects.toThrow(/No config file found/);
  });

  test("fails clearly for a provider without load()", async () => {
    const root = copyFixture();
    editConfig(root, (source) =>
      source.replace("load: () => {", "getComponents: () => {"),
    );

    await expect(buildAt(root)).rejects.toThrow(/has no `load\(\)` function/);
  });

  describe("render modes", () => {
    test("hybrid inlines the snapshot, keeps the provider and writes status.json", async () => {
      const root = copyFixture();
      editConfig(root, withRender("hybrid"));
      await buildAt(root);

      const js = builtJs(root);
      expect(js).toMatch(INLINED_SNAPSHOT);
      expect(js).toContain("server-only-provider-code");
      expect(statusJson(root)).toMatchObject({
        schemaVersion: 1,
        generatedAt: expect.any(String),
        components: [{ id: "1", name: "Fixture API", status: "operational" }],
        incidents: [],
      });
    }, 30_000);

    test("hybrid falls back to fetching in the browser when the build-time fetch fails", async () => {
      const root = copyFixture();
      editConfig(root, (source) =>
        failingProvider(withRender("hybrid")(source)),
      );
      await buildAt(root);

      const js = builtJs(root);
      expect(js).not.toMatch(INLINED_SNAPSHOT);
      expect(js).toContain("server-only-provider-code");
      expect(statusJson(root)).toBeUndefined();
    }, 30_000);

    test("static inlines the snapshot and leaves the provider out of the bundle", async () => {
      const root = copyFixture();
      editConfig(root, withRender("static"));
      await buildAt(root);

      const js = builtJs(root);
      expect(js).toMatch(INLINED_SNAPSHOT);
      expect(js).toContain("Fixture API");
      expect(js).not.toContain("server-only-provider-code");
      expect(statusJson(root)?.components).toHaveLength(1);
    }, 30_000);

    test("static fails the build when the provider fails", async () => {
      const root = copyFixture();
      editConfig(root, (source) =>
        failingProvider(withRender("static")(source)),
      );

      await expect(buildAt(root)).rejects.toThrow(
        /Couldn't load status data at build time \(render: "static"\): API down/,
      );
    }, 30_000);

    test("client (default) fetches only in the browser", async () => {
      const root = copyFixture();
      await buildAt(root);

      expect(builtJs(root)).not.toMatch(INLINED_SNAPSHOT);
      expect(statusJson(root)).toBeUndefined();
    }, 30_000);

    test("statusJson: false skips status.json", async () => {
      const root = copyFixture();
      editConfig(root, (source) =>
        withRender("static")(source).replace(
          "provider: {",
          "statusJson: false,\n  provider: {",
        ),
      );
      await buildAt(root);

      expect(statusJson(root)).toBeUndefined();
    }, 30_000);
  });
});
