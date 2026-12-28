// Rough Markdown -> plain text for card excerpts. Not a real parser,
// just strips the syntax so previews don't show ** and #.
export function markdownToText(md = "") {
  return md
    .replace(/```[\s\S]*?```/g, " ") // drop code blocks
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "") // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links -> link text
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "") // headings, quotes, list markers
    .replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gm, " ") // table divider rows like |---|---|
    .replace(/\|/g, " ") // table cell borders
    .replace(/(\*\*|__|\*|_|~~|`)/g, "") // bold, italic, strikethrough, inline code
    .replace(/\s+/g, " ")
    .trim();
}
