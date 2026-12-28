import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Links open in a new tab, images load lazily.
// `node` is pulled out so it doesn't end up as a DOM attribute.
const components = {
  a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
  img: ({ node, ...props }) => <img {...props} loading="lazy" />,
};

// Renders post/comment Markdown. remark-gfm adds tables, strikethrough and task lists.
// react-markdown doesn't render raw HTML, so posts can't inject scripts.
export default function MarkdownView({ children, small = false }) {
  return (
    <div className={small ? "markdown markdown-small" : "markdown"}>
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </Markdown>
    </div>
  );
}
