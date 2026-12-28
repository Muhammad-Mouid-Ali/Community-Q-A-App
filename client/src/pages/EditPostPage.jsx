import { useEffect, useState } from "react";
import { NavLink, useNavigate, useParams } from "react-router";
import { Alert, App, Flex, Result, Spin, Typography } from "antd";
import { LeftOutlined } from "@ant-design/icons";
import api, { errorMessage } from "../api/client";
import PostForm from "../components/PostForm";
import { useAuth } from "../context/AuthContext";
import { useScreen } from "../hooks/useScreen";

// /posts/:id/edit: loads the post, then shows the same PostForm as Ask, filled in.
export default function EditPostPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const { isPhone } = useScreen();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the spinner again each time a new request starts
    setLoading(true);
    setError(null);
    api
      .get(`/api/posts/${id}`)
      .then((res) => setPost(res.data.post))
      .catch((err) => setError(err.response?.status === 404 ? "notFound" : errorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <Flex justify="center" style={{ padding: 48 }}>
        <Spin size="large" />
      </Flex>
    );
  }
  if (error === "notFound") {
    return <Result status="404" title="Post not found" extra={<NavLink to="/">Back to posts</NavLink>} />;
  }
  if (error) return <Alert type="error" title={error} />;

  // Same rule as the server: the author or the superadmin may edit.
  const isMine = user.id === post.author.id;
  if (!isMine && user.role !== "SUPERADMIN") {
    return (
      <Result
        status="403"
        title="You can't edit this post"
        subTitle="Only its author can edit it."
        extra={<NavLink to={`/posts/${post.id}`}>Back to the post</NavLink>}
      />
    );
  }

  async function savePost({ title, body, tags, cover }) {
    // Only send what changed. PATCH means "update these fields, leave the rest".
    const changes = {};
    if (title !== post.title) changes.title = title;
    if (body !== post.body) changes.body = body;
    if (JSON.stringify(tags) !== JSON.stringify(post.tags)) changes.tags = tags;

    if (Object.keys(changes).length > 0) {
      try {
        await api.patch(`/api/posts/${post.id}`, changes);
      } catch (err) {
        message.error(errorMessage(err));
        throw err; // PostForm shows field errors
      }
    }

    // A new photo was picked: upload it (this replaces the old cover on the server).
    if (cover instanceof File) {
      const data = new FormData();
      data.append("image", cover);
      try {
        await api.post(`/api/posts/${post.id}/cover`, data);
      } catch (err) {
        message.warning(`Changes saved, but the cover photo failed: ${errorMessage(err)}`);
        navigate(`/posts/${post.id}`, { replace: true });
        return;
      }
    }

    message.success("Changes saved");
    navigate(`/posts/${post.id}`, { replace: true });
  }

  return (
    <Flex vertical gap={16} style={{ maxWidth: 860 }}>
      <NavLink to={`/posts/${post.id}`} style={{ fontWeight: 500, fontSize: 13 }}>
        <LeftOutlined style={{ fontSize: 12 }} /> Back to the post
      </NavLink>
      <div>
        <Typography.Title level={1} style={{ margin: 0, fontFamily: "Space Grotesk", fontSize: isPhone ? 22 : 28 }}>
          Edit post
        </Typography.Title>
        <Typography.Text type="secondary" style={{ fontSize: 15 }}>
          Fix a typo, add details or change the tags.
        </Typography.Text>
      </div>
      <PostForm
        initialValues={{ title: post.title, body: post.body, tags: post.tags, cover: post.coverImageUrl }}
        submitLabel="Save changes"
        onSubmit={savePost}
        // The author and the superadmin may replace the cover; a saved cover can't be removed (no API for it).
        cover="replace"
      />
    </Flex>
  );
}
