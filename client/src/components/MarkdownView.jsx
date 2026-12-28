import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

// How some Markdown elements are drawn. Links open in a new tab (so readers don't lose the post),
// and images load only when scrolled near. `node` is extra info react-markdown passes; we drop it
// by pulling it out of props (eslint.config.js allows this with ignoreRestSiblings).
const components = {
  a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
  img: ({ node, ...props }) => <img {...props} loading="lazy" />,
};

// Shows Markdown text: used by the post page, comments and the editor's Preview.
// remark-gfm adds GitHub-style extras: tables, ~~strikethrough~~, task lists, bare links.
// react-markdown builds React elements, never raw HTML, so a post can't inject scripts.
export default function MarkdownView({ children, small = false }) {
  return (
    <div className={small ? "markdown markdown-small" : "markdown"}>
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </Markdown>
    </div>
  );
}
