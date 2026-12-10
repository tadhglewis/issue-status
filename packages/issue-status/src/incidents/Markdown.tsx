import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

/**
 * Renders incident descriptions. Loaded lazily: the Markdown and HTML parsers are
 * a large share of the bundle and aren't needed to show component status.
 */
const Markdown = ({ children }: { children: string }) => (
  <ReactMarkdown
    remarkPlugins={[remarkGfm]}
    // Allow inline HTML in incident descriptions, then strip anything unsafe
    // (scripts, event handlers): descriptions come from issue trackers anyone may edit.
    rehypePlugins={[rehypeRaw, rehypeSanitize]}
  >
    {children}
  </ReactMarkdown>
);

export default Markdown;
