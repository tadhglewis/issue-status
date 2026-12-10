import DOMPurify from "dompurify";
import { marked } from "marked";
import { useMemo } from "react";

/**
 * Renders incident descriptions: GitHub-flavoured Markdown with inline HTML,
 * sanitised (scripts, event handlers, javascript: links) because descriptions
 * come from issue trackers anyone may edit. Small enough to ship in the main
 * bundle, so descriptions render with the rest of the incident.
 */
export const Markdown = ({
  children,
  className,
}: {
  children: string;
  className?: string;
}) => {
  const html = useMemo(
    () => DOMPurify.sanitize(marked.parse(children, { async: false })),
    [children],
  );
  return (
    <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
  );
};
