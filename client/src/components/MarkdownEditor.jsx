import { useRef, useState } from "react";
import { Button, Empty, Flex, Input, Segmented, Tooltip } from "antd";
import {
  BoldOutlined,
  CodeOutlined,
  EditOutlined,
  EyeOutlined,
  FontSizeOutlined,
  ItalicOutlined,
  LinkOutlined,
  OrderedListOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import Markdown from "react-markdown";

// A small Markdown editor: Write / Preview tabs, a toolbar, and a text area.
// It works as an antd form control: Form.Item gives it `value` and `onChange`,
// so PostForm can use it exactly like an Input (rules and all).
export default function MarkdownEditor({ value = "", onChange, id, placeholder, minRows = 8 }) {
  const [mode, setMode] = useState("write");
  const textAreaRef = useRef(null);

  // The real DOM <textarea> inside antd's TextArea (needed to read and set the selection).
  function getTextArea() {
    const ref = textAreaRef.current;
    return ref?.resizableTextArea?.textArea ?? ref?.nativeElement ?? null;
  }

  // Puts `before` and `after` around the selected text, e.g. **bold**.
  // With nothing selected, it inserts `placeholder` and selects it so you can type over it.
  function wrap(before, after, fallback) {
    const el = getTextArea();
    const start = el ? el.selectionStart : value.length;
    const end = el ? el.selectionEnd : value.length;
    const selected = value.slice(start, end) || fallback;
    onChange?.(value.slice(0, start) + before + selected + after + value.slice(end));
    // Wait for React to show the new text, then select the inner part again.
    requestAnimationFrame(() => {
      const ta = getTextArea();
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  // Adds `prefix` at the start of the current line, e.g. "## " or "- ".
  function prefixLine(prefix) {
    const el = getTextArea();
    const cursor = el ? el.selectionStart : value.length;
    const lineStart = value.lastIndexOf("\n", cursor - 1) + 1;
    onChange?.(value.slice(0, lineStart) + prefix + value.slice(lineStart));
    requestAnimationFrame(() => {
      const ta = getTextArea();
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(cursor + prefix.length, cursor + prefix.length);
    });
  }

  const tools = [
    { label: "Heading", icon: <FontSizeOutlined />, run: () => prefixLine("## ") },
    { label: "Bold", icon: <BoldOutlined />, run: () => wrap("**", "**", "bold text") },
    { label: "Italic", icon: <ItalicOutlined />, run: () => wrap("*", "*", "italic text") },
    { label: "Bulleted list", icon: <UnorderedListOutlined />, run: () => prefixLine("- ") },
    { label: "Numbered list", icon: <OrderedListOutlined />, run: () => prefixLine("1. ") },
    { label: "Code block", icon: <CodeOutlined />, run: () => wrap("\n```\n", "\n```\n", "your code") },
    { label: "Link", icon: <LinkOutlined />, run: () => wrap("[", "](https://)", "link text") },
  ];

  return (
    <div style={{ border: "1px solid #D9DEDA", borderRadius: 12, overflow: "hidden", background: "#fff" }}>
      {/* Toolbar */}
      <Flex
        wrap
        align="center"
        gap={2}
        style={{ padding: "6px 8px", borderBottom: "1px solid #E4E7E4", background: "#FAFBFA" }}
      >
        <Segmented
          size="small"
          value={mode}
          onChange={setMode}
          options={[
            { value: "write", label: "Write", icon: <EditOutlined /> },
            { value: "preview", label: "Preview", icon: <EyeOutlined /> },
          ]}
          style={{ marginRight: 6 }}
        />
        {tools.map((t) => (
          <Tooltip key={t.label} title={t.label}>
            <Button
              type="text"
              size="small"
              icon={t.icon}
              aria-label={t.label}
              onClick={t.run}
              disabled={mode === "preview"}
            />
          </Tooltip>
        ))}
      </Flex>

      {/* Write: the text area. Preview: the same Markdown renderer the post page uses. */}
      {mode === "write" ? (
        <Input.TextArea
          ref={textAreaRef}
          id={id}
          variant="borderless"
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={placeholder}
          autoSize={{ minRows, maxRows: 24 }}
          style={{ padding: 16, fontFamily: "JetBrains Mono, monospace", fontSize: 13.5, lineHeight: 1.75 }}
        />
      ) : (
        <div style={{ minHeight: 220, padding: "16px 20px" }}>
          {value.trim() ? (
            <div className="markdown markdown-small">
              <Markdown>{value}</Markdown>
            </div>
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nothing to preview yet" />
          )}
        </div>
      )}
    </div>
  );
}
