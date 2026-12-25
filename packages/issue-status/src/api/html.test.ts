import { describe, expect, test } from "vitest";
import { customizePage, replaceSnapshot } from "./html";
import type { StatusSnapshot } from "./types";

const snapshot = (description: string): StatusSnapshot => ({
  schemaVersion: 1,
  generatedAt: "2024-06-01T00:00:00.000Z",
  components: [],
  incidents: [
    {
      id: "1",
      title: "Down",
      description,
      active: true,
      scheduled: false,
      createdAt: "2024-06-01T00:00:00.000Z",
    },
  ],
});

const page = (json: string) =>
  `<head><script type="application/json" id="issue-status-snapshot">${json}</script><script src="a.js"></script></head>`;

const read = (html: string) =>
  JSON.parse(html.match(/id="issue-status-snapshot">(.*?)<\/script>/)![1]);

describe("replaceSnapshot", () => {
  test("swaps the data, repeatedly, and leaves the rest of the page alone", () => {
    const once = replaceSnapshot(page("{}"), snapshot("first"));
    const twice = replaceSnapshot(once, snapshot("second"));

    expect(read(twice)).toEqual(snapshot("second"));
    expect(twice).toContain('</script><script src="a.js"></script></head>');
  });

  test("keeps incident text from breaking out of the page", () => {
    const text = "</script><script>alert(1)</script> costs $& and $1";
    const html = replaceSnapshot(page("{}"), snapshot(text));

    expect(html).not.toContain("alert(1)</script>");
    expect(read(html)).toEqual(snapshot(text));
  });

  test("rejects a page built without a snapshot", () => {
    expect(() => replaceSnapshot("<html></html>", snapshot(""))).toThrow(
      'Build it with render: "static"',
    );
  });
});

describe("customizePage", () => {
  const built = `<head><title>Old</title><meta name="description" content="Old"><link rel="icon" href="old.svg"></head>`;

  test("replaces the built page's details", () => {
    const html = customizePage(built, {
      name: "A & B",
      description: 'Say "hi"',
      favicon: "https://x.test/f.svg",
      theme: { light: { majorOutage: "red" } },
    });

    expect(html).toContain("<title>A &amp; B</title>");
    expect(html).toContain('content="Say &quot;hi&quot;"');
    expect(html).toContain('<link rel="icon" href="https://x.test/f.svg">');
    expect(html).toContain("--major-outage: red;");
    expect(html).not.toContain("Old");
    expect(html).not.toContain("old.svg");
  });

  test("keeps details from breaking out of the page", () => {
    const html = customizePage(built, { name: "</script><script>x" });
    expect(html).not.toContain("<script>x");
    expect(() =>
      customizePage(built, {
        name: "A",
        theme: { light: { card: "red}</style>" } },
      }),
    ).toThrow("invalid value");
  });
});
