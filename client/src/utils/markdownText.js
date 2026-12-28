// Turns Markdown into plain text for short previews (the excerpt on post cards).
// Not a full parser: it just removes the symbols so "**Hi** `x`" reads as "Hi x".
export function markdownToText(md = "") {
  return md
    .replace(/```[\s\S]*?```/g, " ") // code blocks: left out of the preview
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "") // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links: keep the link text
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "") // headings, quotes, list markers
    .replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gm, " ") // table divider rows like |---|---|
    .replace(/\|/g, " ") // table cell borders
    .replace(/(\*\*|__|\*|_|~~|`)/g, "") // bold, italic, strikethrough, inline code
    .replace(/\s+/g, " ") // line breaks and runs of spaces become one space
    .trim();
}
