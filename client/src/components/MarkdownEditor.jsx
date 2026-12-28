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
  PictureOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import MarkdownView from "./MarkdownView";

// Markdown editor with Write/Preview and a small toolbar.
// Takes value/onChange so it works inside Form.Item like any input.
export default function MarkdownEditor({ value = "", onChange, id, placeholder, minRows = 8 }) {
  const [mode, setMode] = useState("write");
  const textAreaRef = useRef(null);

  // antd wraps the textarea; we need the DOM node for the selection
  function getTextArea() {
    const ref = textAreaRef.current;
    return ref?.resizableTextArea?.textArea ?? ref?.nativeElement ?? null;
  }

  // Wraps the selection, e.g. **bold**. With no selection it inserts `fallback`
  // and selects it so you can type over it.
  function wrap(before, after, fallback) {
    const el = getTextArea();
    const start = el ? el.selectionStart : value.length;
    const end = el ? el.selectionEnd : value.length;
    const selected = value.slice(start, end) || fallback;
    onChange?.(value.slice(0, start) + before + selected + after + value.slice(end));
    // wait for the re-render before restoring the selection
    requestAnimationFrame(() => {
      const ta = getTextArea();
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  // Adds a prefix to the current line ("## ", "- ", ...)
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

  // Toolbar buttons are plain data; runTool() does the work on click.
  // (Putting the handlers in this array made the react-hooks lint think refs were read during render.)
  const tools = [
    { label: "Heading", icon: <FontSizeOutlined />, prefix: "## " },
    { label: "Bold", icon: <BoldOutlined />, wrap: ["**", "**", "bold text"] },
    { label: "Italic", icon: <ItalicOutlined />, wrap: ["*", "*", "italic text"] },
    { label: "Bulleted list", icon: <UnorderedListOutlined />, prefix: "- " },
    { label: "Numbered list", icon: <OrderedListOutlined />, prefix: "1. " },
    { label: "Code block", icon: <CodeOutlined />, wrap: ["\n```\n", "\n```\n", "your code"] },
    { label: "Link", icon: <LinkOutlined />, wrap: ["[", "](https://)", "link text"] },
    // no body-image upload on the server, so this inserts a link
    { label: "Image (paste a link)", icon: <PictureOutlined />, wrap: ["![", "](https://)", "image description"] },
  ];

  function runTool(tool) {
    if (tool.prefix) prefixLine(tool.prefix);
    else wrap(...tool.wrap);
  }

  return (
    <div style={{ border: "1px solid #D9DEDA", borderRadius: 12, overflow: "hidden", background: "#fff" }}>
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
              onClick={() => runTool(t)}
              disabled={mode === "preview"}
            />
          </Tooltip>
        ))}
      </Flex>

      {/* preview uses the same renderer as the post page */}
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
            <MarkdownView small>{value}</MarkdownView>
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nothing to preview yet" />
          )}
        </div>
      )}
    </div>
  );
}
