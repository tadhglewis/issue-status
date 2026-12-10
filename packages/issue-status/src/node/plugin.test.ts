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
    const configFile = path.join(root, "issue-status.config.ts");
    fs.writeFileSync(
      configFile,
      fs
        .readFileSync(configFile, "utf8")
        .replace(`logo: "./assets/logo.svg",`, `favicon: "./assets/logo.svg",`),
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
});
