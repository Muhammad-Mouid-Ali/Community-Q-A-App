import { NavLink, useNavigate } from "react-router";
import { App, Card, Flex, Typography } from "antd";
import { BulbOutlined, CodeOutlined, LeftOutlined } from "@ant-design/icons";
import api, { errorMessage } from "../api/client";
import PostForm from "../components/PostForm";
import { useScreen } from "../hooks/useScreen";

const steps = [
  "Summarize the problem in the title.",
  "Describe what you tried and what happened.",
  "Add a small code sample in a code block.",
  "Pick tags people actually follow.",
];

// Right-hand cards from the design: tips and a Markdown cheat sheet.
function AskRail() {
  return (
    <>
      <Card styles={{ body: { padding: 20 } }}>
        <Typography.Title level={5} style={{ marginTop: 0, fontFamily: "Space Grotesk", fontSize: 16 }}>
          <BulbOutlined style={{ color: "#0F766E" }} /> Writing a good question
        </Typography.Title>
        <Flex vertical gap={12}>
          {steps.map((text, i) => (
            <Flex key={text} gap={10} style={{ color: "#3D4742", lineHeight: 1.5 }}>
              <span
                style={{
                  width: 22,
                  height: 22,
                  flexShrink: 0,
                  borderRadius: 999,
                  background: "#E6F4F1",
                  color: "#115E59",
                  fontSize: 11,
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {i + 1}
              </span>
              {text}
            </Flex>
          ))}
        </Flex>
      </Card>
      <Card style={{ background: "#FFFBEB", borderColor: "#FDE7B0" }} styles={{ body: { padding: 20 } }}>
        <Typography.Title level={5} style={{ marginTop: 0, fontFamily: "Space Grotesk", fontSize: 15, color: "#92400E" }}>
          <CodeOutlined /> Markdown cheat sheet
        </Typography.Title>
        <div style={{ font: "13px/1.9 'JetBrains Mono', monospace", color: "#3D4742" }}>
          **bold** · *italic*
          <br />
          `inline code`
          <br />
          ```js … ```
          <br />- list item
          <br />
          [text](url)
        </div>
      </Card>
    </>
  );
}

export default function AskPage() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { isPhone, isTablet } = useScreen();

  // PostForm calls this with clean { title, body, tags }.
  async function createPost({ title, body, tags, cover }) {
    let post;
    try {
      const res = await api.post("/api/posts", { title, body, tags });
      post = res.data.post;
    } catch (err) {
      message.error(errorMessage(err));
      throw err; // let PostForm show field errors from the server
    }

    // The cover needs the new post's id, so it is uploaded second.
    // Files go as multipart/form-data, in the field "image" that the server expects.
    if (cover instanceof File) {
      const data = new FormData();
      data.append("image", cover);
      try {
        await api.post(`/api/posts/${post.id}/cover`, data);
      } catch (err) {
        // The post itself is saved, so don't block: say what went wrong and carry on.
        message.warning(`Question posted, but the cover photo failed: ${errorMessage(err)}`);
        navigate(`/posts/${post.id}`, { replace: true });
        return;
      }
    }
    message.success("Question posted");
    navigate(`/posts/${post.id}`, { replace: true });
  }

  const main = (
    <Flex vertical gap={16} style={{ flex: 1, minWidth: 0 }}>
      <NavLink to="/" style={{ fontWeight: 500, fontSize: 13 }}>
        <LeftOutlined style={{ fontSize: 12 }} /> Back to posts
      </NavLink>
      <div>
        <Typography.Title level={1} style={{ margin: 0, fontFamily: "Space Grotesk", fontSize: isPhone ? 22 : 28 }}>
          Ask a question
        </Typography.Title>
        <Typography.Text type="secondary" style={{ fontSize: 15 }}>
          Be specific. Good questions get faster, better answers.
        </Typography.Text>
      </div>
      <PostForm submitLabel="Post question" onSubmit={createPost} />
    </Flex>
  );

  if (isPhone || isTablet) {
    return (
      <Flex vertical gap={16}>
        {main}
        <div style={{ display: "grid", gridTemplateColumns: isPhone ? "1fr" : "repeat(2, 1fr)", gap: 16, alignItems: "start" }}>
          <AskRail />
        </div>
      </Flex>
    );
  }
  return (
    <Flex gap={24} align="flex-start">
      {main}
      <Flex vertical gap={16} style={{ width: 300, flexShrink: 0 }}>
        <AskRail />
      </Flex>
    </Flex>
  );
}
