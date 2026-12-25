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

/** The snapshot inlined into dist/index.html, if any. */
const inlinedSnapshot = (root: string) => {
  const html = fs.readFileSync(path.join(root, "dist/index.html"), "utf8");
  const json = html.match(
    /<script type="application\/json" id="issue-status-snapshot">(.*?)<\/script>/,
  )?.[1];
  return json ? JSON.parse(json) : undefined;
};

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

  test("adds the theme's colours and the custom CSS file", async () => {
    const root = copyFixture();
    fs.writeFileSync(
      path.join(root, "assets/theme.css"),
      "body { font-family: fixture-font; }",
    );
    editConfig(root, (source) =>
      source.replace(
        "provider: {",
        `theme: {
    light: { majorOutage: "#ff0000" },
    dark: { background: "black" },
  },
  css: "./assets/theme.css",
  provider: {`,
      ),
    );

    await buildAt(root);

    const html = fs.readFileSync(path.join(root, "dist/index.html"), "utf8");
    expect(html).toContain(
      "<style>:root{--major-outage:red}@media (prefers-color-scheme:dark){:root{--background:black}}</style>",
    );

    const css = fs
      .readdirSync(path.join(root, "dist/assets"))
      .filter((file) => file.endsWith(".css"))
      .map((file) =>
        fs.readFileSync(path.join(root, "dist/assets", file), "utf8"),
      )
      .join("\n");
    expect(css).toContain("fixture-font");
    // After the defaults, so it wins at equal specificity.
    expect(css.indexOf("fixture-font")).toBeGreaterThan(
      css.indexOf("--major-outage"),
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
    test("static inlines the snapshot, leaves the provider out of the bundle and writes status.json", async () => {
      const root = copyFixture();
      editConfig(root, withRender("static"));
      await buildAt(root);

      expect(inlinedSnapshot(root)).toEqual(statusJson(root));
      expect(statusJson(root)).toMatchObject({
        schemaVersion: 1,
        generatedAt: expect.any(String),
        incidents: [],
      });

      expect(builtJs(root)).not.toContain("server-only-provider-code");
      expect(inlinedSnapshot(root)?.components).toEqual([
        { id: "1", name: "Fixture API", status: "operational" },
      ]);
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

      expect(builtJs(root)).toContain("server-only-provider-code");
      expect(inlinedSnapshot(root)).toBeUndefined();
      expect(statusJson(root)).toBeUndefined();
    }, 30_000);

    test("escapes the inlined snapshot so incident text can't close the script", async () => {
      const root = copyFixture();
      editConfig(root, (source) =>
        withRender("static")(source).replace(
          `name: "Fixture API"`,
          `name: "</script><script>alert(1)</script>"`,
        ),
      );
      await buildAt(root);

      const html = fs.readFileSync(path.join(root, "dist/index.html"), "utf8");
      expect(html).not.toContain("<script>alert(1)");
      expect(inlinedSnapshot(root)?.components[0].name).toBe(
        "</script><script>alert(1)</script>",
      );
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

  test("keeps the `vite` key, and any plugins it imports, out of the browser bundle", async () => {
    const root = copyFixture();
    fs.writeFileSync(
      path.join(root, "node-only.ts"),
      `import fs from "node:fs";\nexport const nodeOnly = () => ({ name: "node-only", marker: fs.existsSync("NODE_ONLY_MARKER") });\n`,
    );
    editConfig(
      root,
      (source) =>
        `import { nodeOnly } from "./node-only";\n` +
        source.replace(
          "provider: {",
          `vite: { plugins: [nodeOnly()] },\n  provider: {`,
        ),
    );

    await buildAt(root);

    expect(builtJs(root)).not.toContain("NODE_ONLY_MARKER");
  }, 30_000);

  test("rejects refreshInterval when static mode writes no status.json", async () => {
    const root = copyFixture();
    editConfig(root, (source) =>
      withRender("static")(source).replace(
        "provider: {",
        "statusJson: false,\n  refreshInterval: 1000,\n  provider: {",
      ),
    );
    await expect(buildAt(root)).rejects.toThrow("statusJson: false");
  }, 30_000);
});
