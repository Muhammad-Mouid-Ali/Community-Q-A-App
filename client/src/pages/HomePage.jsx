import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Alert, Button, Card, Empty, Flex, Spin, Typography } from "antd";
import {
  BulbOutlined,
  ClockCircleOutlined,
  EditOutlined,
  MessageOutlined,
  PlusOutlined,
  QuestionCircleOutlined,
  SearchOutlined,
  TagOutlined,
} from "@ant-design/icons";
import api, { errorMessage } from "../api/client";
import PostCard from "../components/PostCard";
import { useScreen } from "../hooks/useScreen";

const tips = [
  { icon: <SearchOutlined />, text: "Search before you post" },
  { icon: <EditOutlined />, text: "Use a clear, specific title" },
  { icon: <TagOutlined />, text: "Add 1 to 5 tags" },
  { icon: <MessageOutlined />, text: "Be kind in comments" },
];

// The two cards on the right ("rail"): on laptop a 300px column, on tablet and phone
// they move under the posts.
function HomeRail({ onAsk }) {
  return (
    <>
      <Card
        style={{ background: "#0F766E", borderColor: "#0F766E" }}
        styles={{ body: { padding: 20 } }}
      >
        <Flex vertical gap={12} align="flex-start">
          <span
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: "#14958B",
              color: "#fff",
              fontSize: 20,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <BulbOutlined />
          </span>
          <Typography.Title
            level={4}
            style={{
              margin: 0,
              color: "#fff",
              fontFamily: "Space Grotesk",
              fontSize: 18,
            }}
          >
            Have a question?
          </Typography.Title>
          <Typography.Text style={{ color: "#D7EFEA", lineHeight: 1.6 }}>
            Write a clear title, add tags, and the community will help.
          </Typography.Text>
          <Button
            icon={<PlusOutlined />}
            onClick={onAsk}
            style={{ color: "#0F766E", borderColor: "#fff" }}
          >
            Ask question
          </Button>
        </Flex>
      </Card>
      <Card styles={{ body: { padding: 20 } }}>
        <Typography.Title
          level={5}
          style={{ marginTop: 0, fontFamily: "Space Grotesk", fontSize: 16 }}
        >
          <QuestionCircleOutlined style={{ color: "#0F766E" }} /> Posting tips
        </Typography.Title>
        <Flex vertical gap={12}>
          {tips.map((tip) => (
            <Flex key={tip.text} gap={10} style={{ color: "#3D4742" }}>
              <span style={{ color: "#0F766E" }}>{tip.icon}</span>
              {tip.text}
            </Flex>
          ))}
        </Flex>
      </Card>
    </>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") || "";
  const { isPhone, isTablet } = useScreen();
  const [posts, setPosts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .get("/api/posts", { params: { search: search || undefined } })
      .then((res) => {
        setPosts(res.data.data);
        setTotal(res.data.total);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [search]);

  const railBelow = isPhone || isTablet;

  const feed = (
    <Flex vertical gap={16} style={{ flex: 1, minWidth: 0 }}>
      <div>
        <Typography.Title
          level={2}
          style={{
            margin: 0,
            fontFamily: "Space Grotesk",
            fontSize: isPhone ? 22 : 28,
            letterSpacing: "-0.01em",
          }}
        >
          Latest posts
        </Typography.Title>
        {search ? (
          <Flex align="center" gap={8} wrap>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              <SearchOutlined /> {total} results for “{search}”
            </Typography.Text>
            <Button
              size="small"
              type="link"
              onClick={() => setSearchParams({})}
            >
              Clear search
            </Button>
          </Flex>
        ) : (
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            <ClockCircleOutlined /> Newest first · {total} posts
          </Typography.Text>
        )}
      </div>

      {loading ? (
        <Flex justify="center" style={{ padding: 48 }}>
          <Spin size="large" />
        </Flex>
      ) : error ? (
        <Alert type="error" title={error} />
      ) : posts.length === 0 ? (
        <Empty description="No posts yet" />
      ) : (
        posts.map((post) => <PostCard key={post.id} post={post} />)
      )}
    </Flex>
  );

  const rail = <HomeRail onAsk={() => navigate("/posts/new")} />;

  // Laptop: posts and rail side by side. Tablet: rail below in two columns. Phone: rail below, stacked.
  if (railBelow) {
    return (
      <Flex vertical gap={16}>
        {feed}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isPhone ? "1fr" : "repeat(2, 1fr)",
            gap: 16,
            alignItems: "start",
          }}
        >
          {rail}
        </div>
      </Flex>
    );
  }
  return (
    <Flex gap={24} align="flex-start">
      {feed}
      <Flex vertical gap={16} style={{ width: 300, flexShrink: 0 }}>
        {rail}
      </Flex>
    </Flex>
  );
}
