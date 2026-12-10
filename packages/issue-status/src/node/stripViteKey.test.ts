import { parseAst } from "vite";
import { describe, expect, test } from "vitest";
import { stripViteKey } from "./plugin";

/** Strips, then collapses whitespace so the assertions read naturally. */
const strip = (code: string) =>
  stripViteKey(
    code,
    parseAst(code, { lang: "ts" }) as unknown as Parameters<
      typeof stripViteKey
    >[1],
  )?.replace(/[ ]+/g, " ");

describe("stripViteKey", () => {
  test("removes `vite` from defineConfig({...})", () => {
    expect(
      strip(
        `import { plugin } from "x";\nexport default defineConfig({ name: "A", vite: { plugins: [plugin()] }, provider });`,
      ),
    ).toBe(
      `import { plugin } from "x";\nexport default defineConfig({ name: "A", provider });`,
    );
  });

  test("removes `vite` from a plain object and a named const", () => {
    expect(strip(`export default { name: "A", vite: { base: "/s/" } };`)).toBe(
      `export default { name: "A", };`,
    );
    expect(
      strip(
        `const config = defineConfig({ vite: {}, name: "A" });\nexport default config;`,
      ),
    ).toBe(
      `const config = defineConfig({ name: "A" });\nexport default config;`,
    );
  });

  test("leaves configs without `vite` alone", () => {
    expect(strip(`export default defineConfig({ name: "A" });`)).toBe(
      undefined,
    );
  });
});
