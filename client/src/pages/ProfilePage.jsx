import { useState } from "react";
import { App, Avatar, Button, Card, Flex, Form, Input, Tag, Typography, Upload } from "antd";
import { CalendarOutlined, CameraOutlined, CrownOutlined, MailOutlined, SaveOutlined, UserOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import api, { errorMessage, fileUrl } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useScreen } from "../hooks/useScreen";

// Same rules as the server (server/src/utils/userValidators.js and authValidators.js).
const USERNAME_RE = /^[a-z0-9_]{3,30}$/;
const BIO_MAX = 500;
const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
const AVATAR_MAX = 2 * 1024 * 1024;

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const { message } = App.useApp();
  const { isPhone } = useScreen();
  const [form] = Form.useForm();
  const bio = Form.useWatch("bio", form) ?? ""; // the text as you type, for the counter
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const isAdmin = user.role === "ADMIN" || user.role === "SUPERADMIN";

  // The avatar uploads as soon as you pick it (unlike the post cover, there is nothing else to save first).
  async function uploadAvatar(file) {
    if (!AVATAR_TYPES.includes(file.type)) {
      message.error("Please choose a JPG, PNG or WebP image.");
      return Upload.LIST_IGNORE;
    }
    if (file.size > AVATAR_MAX) {
      message.error("That image is larger than 2 MB.");
      return Upload.LIST_IGNORE;
    }
    setUploading(true);
    try {
      const data = new FormData();
      data.append("image", file);
      const res = await api.post("/api/users/me/avatar", data);
      setUser(res.data.user); // the header pill updates too
      message.success("Photo updated");
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setUploading(false);
    }
    return false; // we uploaded it ourselves
  }

  async function saveProfile(values) {
    const changes = {};
    if (values.username !== user.username) changes.username = values.username;
    if ((values.bio ?? "").trim() !== (user.bio ?? "")) changes.bio = values.bio ?? "";
    if (Object.keys(changes).length === 0) {
      message.info("Nothing to save");
      return;
    }
    setSaving(true);
    try {
      const res = await api.patch("/api/users/me", changes);
      setUser(res.data.user);
      form.setFieldsValue({ username: res.data.user.username, bio: res.data.user.bio ?? "" });
      message.success("Profile saved");
    } catch (err) {
      const details = err.response?.data?.error?.details;
      if (details) form.setFields(Object.entries(details).map(([name, msg]) => ({ name, errors: [msg] })));
      else message.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Flex vertical gap={16} style={{ maxWidth: 860 }}>
      <Typography.Title level={1} style={{ margin: 0, fontFamily: "Space Grotesk", fontSize: isPhone ? 22 : 28 }}>
        Profile
      </Typography.Title>

      {/* Summary card: photo, name, role, email, joined */}
      <Card styles={{ body: { padding: isPhone ? 16 : 28 } }}>
        <Flex vertical={isPhone} align={isPhone ? "center" : "center"} gap={20}>
          <Flex vertical align="center" gap={8}>
            <Avatar
              size={88}
              src={user.avatarUrl ? fileUrl(user.avatarUrl) : undefined}
              style={{ background: "#FEF3C7", color: "#92400E", fontSize: 30, fontWeight: 600 }}
            >
              {user.username[0].toUpperCase()}
            </Avatar>
            <Upload accept={AVATAR_TYPES.join(",")} showUploadList={false} beforeUpload={uploadAvatar}>
              <Button size="small" icon={<CameraOutlined />} loading={uploading}>
                Change photo
              </Button>
            </Upload>
          </Flex>
          <Flex vertical gap={6} align={isPhone ? "center" : "flex-start"} style={{ minWidth: 0 }}>
            <Flex align="center" gap={8} wrap justify={isPhone ? "center" : "flex-start"}>
              <Typography.Title level={3} style={{ margin: 0, fontFamily: "Space Grotesk" }}>
                {user.username}
              </Typography.Title>
              {isAdmin ? (
                <Tag icon={<CrownOutlined />} color="#FEF3C7" style={{ color: "#92400E" }}>
                  {user.role.toLowerCase()}
                </Tag>
              ) : (
                <Tag>user</Tag>
              )}
            </Flex>
            <Typography.Text type="secondary">
              <MailOutlined /> {user.email}
            </Typography.Text>
            <Typography.Text type="secondary">
              <CalendarOutlined /> Joined {dayjs(user.createdAt).format("MMMM YYYY")}
            </Typography.Text>
            {user.bio && (
              <Typography.Paragraph style={{ margin: "6px 0 0", textAlign: isPhone ? "center" : "left" }}>
                {user.bio}
              </Typography.Paragraph>
            )}
          </Flex>
        </Flex>
      </Card>

      {/* Edit card */}
      <Card title="Edit profile" styles={{ body: { padding: isPhone ? 16 : 28 } }}>
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          initialValues={{ username: user.username, bio: user.bio ?? "" }}
          onFinish={saveProfile}
        >
          <Form.Item
            name="username"
            label="Username"
            normalize={(v) => v.toLowerCase()}
            rules={[
              { required: true, message: "Please enter a username" },
              { pattern: USERNAME_RE, message: "3-30 characters: lowercase letters, numbers, _" },
            ]}
          >
            <Input prefix={<UserOutlined />} maxLength={30} />
          </Form.Item>
          {/* The counter lives in the help line (not antd's showCount, which overlapped it on phones) */}
          <Form.Item
            name="bio"
            label="Bio"
            extra={
              <Flex justify="space-between" gap={12}>
                <span>A sentence or two about you. Leave empty for no bio.</span>
                <span style={{ flexShrink: 0 }}>
                  {bio.length} / {BIO_MAX}
                </span>
              </Flex>
            }
          >
            <Input.TextArea autoSize={{ minRows: 3, maxRows: 6 }} maxLength={BIO_MAX} />
          </Form.Item>
          <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
            Email and password can't be changed here.
          </Typography.Paragraph>
          <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saving} block={isPhone}>
            Save changes
          </Button>
        </Form>
      </Card>
    </Flex>
  );
}
