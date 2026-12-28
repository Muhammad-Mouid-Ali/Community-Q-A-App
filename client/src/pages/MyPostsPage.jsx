import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Alert, Button, Card, Empty, Flex, Pagination, Spin, Typography } from "antd";
import { FileTextOutlined, PlusOutlined } from "@ant-design/icons";
import api, { errorMessage } from "../api/client";
import PostCard from "../components/PostCard";
import { useAuth } from "../context/AuthContext";
import { useScreen } from "../hooks/useScreen";

const PAGE_SIZE = 10;

// Your own posts, newest first. Same cards and pagination as Home,
// using the new ?author= filter of GET /api/posts.
export default function MyPostsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { isPhone } = useScreen();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Number(searchParams.get("page")) || 1;

  const [posts, setPosts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the spinner again each time a new request starts
    setLoading(true);
    setError(null);
    api
      .get("/api/posts", { params: { author: user.username, page, limit: PAGE_SIZE } })
      .then((res) => {
        setPosts(res.data.data);
        setTotal(res.data.total);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [user.username, page]); // reloads if you rename yourself on the Profile page

  function changePage(p) {
    setSearchParams(p === 1 ? {} : { page: String(p) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <Flex vertical gap={16} style={{ maxWidth: 900 }}>
      <Flex wrap justify="space-between" align="flex-end" gap={12}>
        <div>
          <Typography.Title level={1} style={{ margin: 0, fontFamily: "Space Grotesk", fontSize: isPhone ? 22 : 28 }}>
            My posts
          </Typography.Title>
          <Typography.Text type="secondary">
            <FileTextOutlined /> {total} {total === 1 ? "post" : "posts"} by you
          </Typography.Text>
        </div>
        {!isPhone && (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate("/posts/new")}>
            Ask question
          </Button>
        )}
      </Flex>

      {loading ? (
        <Flex justify="center" style={{ padding: 48 }}>
          <Spin size="large" />
        </Flex>
      ) : error ? (
        <Alert type="error" title={error} />
      ) : posts.length === 0 ? (
        <Card>
          <Empty description="You haven't posted anything yet">
            <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate("/posts/new")}>
              Ask your first question
            </Button>
          </Empty>
        </Card>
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
}
