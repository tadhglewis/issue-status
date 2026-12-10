import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { Incident } from "./Incident";

const render = (description: string) =>
  renderToStaticMarkup(
    <Incident
      id="1"
      title="Outage"
      description={description}
      createdAt="2024-05-21T08:18:51Z"
      active
      scheduled={false}
    />,
  );

describe("Incident", () => {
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
