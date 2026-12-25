import { describe, expect, test } from "vitest";
import { replaceSnapshot } from "./html";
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
