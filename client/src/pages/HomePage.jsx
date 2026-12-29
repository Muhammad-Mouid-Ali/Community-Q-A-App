import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import {
  Alert,
  Button,
  Card,
  Empty,
  Flex,
  Pagination,
  Spin,
  Typography,
  Select,
} from "antd";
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
import { useAuth } from "../context/AuthContext";

const tips = [
  { icon: <SearchOutlined />, text: "Search before you post" },
  { icon: <EditOutlined />, text: "Use a clear, specific title" },
  { icon: <TagOutlined />, text: "Add 1 to 5 tags" },
  { icon: <MessageOutlined />, text: "Be kind in comments" },
];

// side cards: right column on laptop, below the posts otherwise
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

const PAGE_SIZE = 10;

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?.id;
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") || "";
  const page = Number(searchParams.get("page")) || 1;
  const tag = searchParams.get("tag") || "";
  const [tags, setTags] = useState([]);
  const { isPhone, isTablet } = useScreen();
  const [posts, setPosts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/api/tags")
      .then((res) => setTags(res.data.tags))
      .catch(() => setTags([]));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the spinner again each time a new request starts
    setLoading(true);
    setError(null);
    api
      .get("/api/posts", {
        params: {
          page,
          limit: PAGE_SIZE,
          search: search || undefined,
          tag: tag || undefined,
        },
      })
      .then((res) => {
        setPosts(res.data.data);
        setTotal(res.data.total);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [search, tag, page, userId]); // userId: refetch so myVote is right after login/logout

  function changePage(newPage) {
    const next = new URLSearchParams(searchParams);
    if (newPage === 1) next.delete("page");
    else next.set("page", newPage);
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function changeTag(newTag) {
    const next = new URLSearchParams(searchParams);
    if (newTag) next.set("tag", newTag);
    else next.delete("tag");
    next.delete("page");
    setSearchParams(next);
  }

  const railBelow = isPhone || isTablet;

  // The line under the title. The number is shown only once the posts have arrived.
  const filtered = Boolean(search || tag);
  let summary = "";
  if (loading) {
    summary = "Loading posts…";
  } else if (!error && filtered) {
    summary = `${total} ${total === 1 ? "result" : "results"}`;
    if (search) summary += ` for “${search}”`;
    if (tag) summary += ` tagged “${tag}”`;
  } else if (!error) {
    summary = `Newest first · ${total} ${total === 1 ? "post" : "posts"}`;
  }

  const feed = (
    <Flex vertical gap={16} style={{ flex: 1, minWidth: 0 }}>
      <div>
        <Flex justify="space-between" align="center" gap={12} wrap>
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
          <Select
            prefix={<TagOutlined />}
            placeholder="Filter by tag"
            allowClear
            showSearch
            value={tag || undefined}
            onChange={changeTag}
            options={tags.map((t) => ({
              value: t.name,
              label: `${t.name} (${t.postCount})`,
            }))}
            style={{ width: isPhone ? "100%" : 220 }}
          />
        </Flex>
        {filtered ? (
          <Flex align="center" gap={8} wrap>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {summary && <SearchOutlined />} {summary}
            </Typography.Text>
            <Button
              size="small"
              type="link"
              onClick={() => setSearchParams({})}
            >
              Clear filters
            </Button>
          </Flex>
        ) : (
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            {summary && <ClockCircleOutlined />} {summary}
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
      {!loading && !error && (
        <Pagination
          align="center"
          current={page}
          pageSize={PAGE_SIZE}
          total={total}
          onChange={changePage}
          showSizeChanger={false}
          hideOnSinglePage
          simple={isPhone}
        />
      )}
    </Flex>
  );

  const rail = <HomeRail onAsk={() => navigate("/posts/new")} />;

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
