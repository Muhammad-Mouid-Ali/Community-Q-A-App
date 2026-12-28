import { useEffect, useState } from "react";
import { App, Button, Flex, Typography, Upload } from "antd";
import { CheckCircleOutlined, DeleteOutlined, FileImageOutlined, InboxOutlined, SwapOutlined } from "@ant-design/icons";
import { fileUrl } from "../api/client";

// Same limits as the server (server/src/middleware/upload.js).
const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const TYPES = ["image/jpeg", "image/png", "image/webp"];

// Picks a cover photo. A form control like MarkdownEditor: Form.Item passes `value` and `onChange`.
//   value = null          no cover
//         = File          a photo picked on this computer, not uploaded yet
//         = "/uploads/…"  the post's current cover (used by the Edit page)
// Nothing is uploaded here: the page uploads the File after the post is saved.
// canRemoveSaved=false hides Remove for a cover that is already saved (the API can replace a cover
// but has no way to delete one).
export default function CoverPicker({ value, onChange, canRemoveSaved = true }) {
  const { message } = App.useApp();
  const isFile = value instanceof File;

  // A temporary browser address for the picked file, so we can preview it before uploading.
  // It is created inside the effect and freed in its cleanup, so each address is released
  // when the file changes or the form closes (and React's StrictMode double run stays correct).
  const [objectUrl, setObjectUrl] = useState(null);
  useEffect(() => {
    if (!isFile) return; // a saved cover (a path) or nothing: previewUrl below ignores objectUrl
    const url = URL.createObjectURL(value);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the preview address comes from the browser (an outside system), so it is set here
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [value, isFile]);

  const previewUrl = isFile ? objectUrl : value ? fileUrl(value) : null;

  // Called by Upload when a file is chosen or dropped. Returning false stops antd
  // from uploading it by itself; we only keep the File in the form.
  function beforeUpload(file) {
    if (!TYPES.includes(file.type)) {
      message.error("Please choose a JPG, PNG or WebP image.");
      return Upload.LIST_IGNORE;
    }
    if (file.size > MAX_BYTES) {
      message.error("That image is larger than 2 MB.");
      return Upload.LIST_IGNORE;
    }
    onChange?.(file);
    return false;
  }

  const uploadProps = {
    accept: TYPES.join(","),
    beforeUpload,
    showUploadList: false,
    maxCount: 1,
  };

  // Empty state: a drag-and-drop area.
  if (!value) {
    return (
      <Upload.Dragger {...uploadProps} style={{ background: "#FAFCFB" }}>
        <p className="ant-upload-drag-icon">
          <InboxOutlined style={{ color: "#0F766E" }} />
        </p>
        <p style={{ fontWeight: 600, margin: 0 }}>Click or drag an image here</p>
        <p style={{ color: "#5B6661", fontSize: 12, margin: "4px 0 0" }}>JPG, PNG or WebP, up to 2 MB. 16:9 works best.</p>
      </Upload.Dragger>
    );
  }

  // A photo is chosen (or the post already has one): 16:9 preview plus details and buttons.
  return (
    <Flex wrap gap={16} align="center" style={{ padding: 12, border: "1px solid #E4E7E4", borderRadius: 12 }}>
      <div
        role="img"
        aria-label="Cover photo preview"
        style={{
          flex: "0 0 240px",
          maxWidth: "100%",
          aspectRatio: "16 / 9",
          borderRadius: 10,
          backgroundColor: "#10201C",
          backgroundImage: previewUrl ? `url(${previewUrl})` : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <Flex vertical gap={8} style={{ flex: "1 1 200px", minWidth: 0 }}>
        <Typography.Text strong ellipsis>
          <FileImageOutlined style={{ color: "#0F766E" }} /> {isFile ? value.name : "Current cover"}
        </Typography.Text>
        {isFile && (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {(value.size / (1024 * 1024)).toFixed(1)} MB · uploads when you save
          </Typography.Text>
        )}
        {!isFile && (
          <Typography.Text style={{ fontSize: 12, color: "#15803D" }}>
            <CheckCircleOutlined /> Uploaded
          </Typography.Text>
        )}
        <Flex gap={8} wrap>
          <Upload {...uploadProps}>
            <Button size="small" icon={<SwapOutlined />}>
              Replace
            </Button>
          </Upload>
          {(isFile || canRemoveSaved) && (
            <Button size="small" danger icon={<DeleteOutlined />} onClick={() => onChange?.(null)}>
              Remove
            </Button>
          )}
        </Flex>
      </Flex>
    </Flex>
  );
}
