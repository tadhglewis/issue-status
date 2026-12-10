import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import Markdown from "./Markdown";

const render = (description: string) =>
  renderToStaticMarkup(<Markdown>{description}</Markdown>);

describe("Markdown", () => {
  test("renders markdown and inline HTML", () => {
    const html = render("We are **investigating**<br><sub>update 1</sub>");

    expect(html).toContain("<strong>investigating</strong>");
    expect(html).toContain("<br/>");
    expect(html).toContain("<sub>update 1</sub>");
  });

  test("strips scripts and event handlers from descriptions", () => {
    const html = render(
      `<img src="x" onerror="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)">link</a>`,
    );

    expect(html).not.toContain("onerror");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("javascript:");
  });
});
