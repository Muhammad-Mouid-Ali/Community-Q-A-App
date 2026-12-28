import { useEffect, useState } from "react";
import { NavLink, useNavigate, useParams } from "react-router";
import { Alert, App, Avatar, Button, Card, Flex, Popconfirm, Result, Spin, Tag, Typography } from "antd";
import {
  BellOutlined,
  ClockCircleOutlined,
  CrownOutlined,
  DeleteOutlined,
  EditOutlined,
  ExpandOutlined,
  LeftOutlined,
  LinkOutlined,
  TagOutlined,
  UserOutlined,
} from "@ant-design/icons";
import MarkdownView from "../components/MarkdownView";
import dayjs from "dayjs";
import api, { errorMessage, fileUrl } from "../api/client";
import { useScreen } from "../hooks/useScreen";
import VoteControl from "../components/VoteControl";
import CommentsSection from "../components/CommentsSection";
import { useAuth } from "../context/AuthContext";

// Right-hand cards: who wrote the post, and a note about notifications.
// The API only gives us the author's name, avatar and role (there is no public profile endpoint),
// so the card shows those, plus a link to your own profile when it's your post.
function PostRail({ author, isMine }) {
  const isAdmin = author.role === "ADMIN" || author.role === "SUPERADMIN";
  return (
    <>
      <Card styles={{ body: { padding: 20 } }}>
        <Flex vertical gap={14}>
          <Flex align="center" gap={12}>
            <Avatar
              size={48}
              src={author.avatarUrl ? fileUrl(author.avatarUrl) : undefined}
              style={{ flexShrink: 0, background: "#E6F4F1", color: "#115E59", fontSize: 16, fontWeight: 600 }}
            >
              {author.username[0].toUpperCase()}
            </Avatar>
            <div>
              <div style={{ fontWeight: 600 }}>{author.username}</div>
              {isAdmin ? (
                <Tag icon={<CrownOutlined />} color="#FEF3C7" style={{ color: "#92400E", marginTop: 4 }}>
                  {author.role === "SUPERADMIN" ? "superadmin" : "admin"}
                </Tag>
              ) : (
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                  Community member
                </Typography.Text>
              )}
            </div>
          </Flex>
          {isMine && (
            <NavLink to="/profile">
              <Button block icon={<UserOutlined />} style={{ background: "#E6F4F1", color: "#115E59", borderColor: "#E6F4F1" }}>
                View your profile
              </Button>
            </NavLink>
          )}
        </Flex>
      </Card>
      <Card styles={{ body: { padding: 20 } }}>
        <Typography.Title level={5} style={{ marginTop: 0, fontFamily: "Space Grotesk", fontSize: 16 }}>
          <BellOutlined style={{ color: "#0F766E" }} /> Stay in the loop
        </Typography.Title>
        <Typography.Text type="secondary" style={{ lineHeight: 1.55 }}>
          You'll get a notification when someone comments on your post or replies to your comment.
        </Typography.Text>
      </Card>
    </>
  );
}

export default function PostPage() {
  const { id } = useParams();
  const { isPhone, isTablet } = useScreen();
  const { user } = useAuth();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);

  // Load the post. [id] makes it reload when you go from one post to another,
  // because React keeps the same PostPage component and only the URL changes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the spinner again each time a new request starts
    setLoading(true);
    setError(null);
    setNotFound(false);
    api
      .get(`/api/posts/${id}`)
      .then((res) => setPost(res.data.post))
      .catch((err) => {
        if (err.response?.status === 404) setNotFound(true);
        else setError(errorMessage(err));
      })
      .finally(() => setLoading(false));
  }, [id, user?.id]); // reload after login/logout so your vote shows

  // Early returns: each special state gets its own screen, so below this point `post` always exists.
  if (loading) {
    return (
      <Flex justify="center" style={{ padding: 48 }}>
        <Spin size="large" />
      </Flex>
    );
  }
  if (notFound) {
    return (
      <Result
        status="404"
        title="Post not found"
        subTitle="It may have been deleted."
        extra={<NavLink to="/">Back to posts</NavLink>}
      />
    );
  }
  if (error) return <Alert type="error" title={error} />;

  const coverUrl = post.coverImageUrl ? fileUrl(post.coverImageUrl) : null;
  // More than a minute between created and updated means the author edited it.
  const votes = (
    <VoteControl
      url={`/api/posts/${post.id}/vote`}
      score={post.score}
      myVote={post.myVote}
      variant="column"
      direction={isPhone ? "row" : "column"}
    />
  );
  // Same rules as the server (the role table): only the author or the superadmin
  // may edit or delete a post. Admins can delete comments, not other people's posts.
  const isMine = user?.id === post.author.id;
  const canEdit = isMine || user?.role === "SUPERADMIN";
  const canDelete = canEdit;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      message.success("Link copied");
    } catch {
      message.error("Couldn't copy. Copy the address from the address bar instead.");
    }
  }

  async function deletePost() {
    setDeleting(true);
    try {
      await api.delete(`/api/posts/${post.id}`);
      message.success("Post deleted");
      navigate("/", { replace: true }); // replace: Back shouldn't return to a deleted post
    } catch (err) {
      message.error(errorMessage(err));
      setDeleting(false);
    }
  }

  const edited = dayjs(post.updatedAt).diff(post.createdAt, "minute") > 1;

  const main = (
    <Flex vertical gap={16} style={{ flex: 1, minWidth: 0 }}>
      <NavLink to="/" style={{ fontWeight: 500, fontSize: 13 }}>
        <LeftOutlined style={{ fontSize: 12 }} /> Back to posts
      </NavLink>

      <Card styles={{ body: { padding: isPhone ? 16 : 28 } }}>
        {/* Laptop/tablet: votes in a column on the left. Phone: votes in a row under the post. */}
        <Flex vertical={isPhone} gap={isPhone ? 16 : 24}>
          {!isPhone && votes}
          <Flex vertical gap={16} style={{ flex: 1, minWidth: 0 }}>
            {/* Cover banner: a div with a CSS background keeps the 21:9 shape at every width */}
            {coverUrl && (
              <div
                role="img"
                aria-label="Cover photo"
                style={{
                  position: "relative",
                  aspectRatio: "21 / 9",
                  borderRadius: 12,
                  backgroundColor: "#10201C",
                  backgroundImage: `url(${coverUrl})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                <Button
                  size="small"
                  icon={<ExpandOutlined />}
                  href={coverUrl}
                  target="_blank"
                  style={{ position: "absolute", right: 12, bottom: 12 }}
                >
                  View full size
                </Button>
              </div>
            )}

            <Typography.Title
              level={1}
              style={{ margin: 0, fontFamily: "Space Grotesk", fontSize: isPhone ? 22 : 28, lineHeight: 1.25 }}
            >
              {post.title}
            </Typography.Title>

            {/* Author and times */}
            <Flex wrap align="center" gap="8px 18px" style={{ paddingBottom: 16, borderBottom: "1px solid #E4E7E4" }}>
              <Flex align="center" gap={8}>
                <Avatar
                  size={28}
                  src={post.author.avatarUrl ? fileUrl(post.author.avatarUrl) : undefined}
                  style={{ background: "#E6F4F1", color: "#115E59", fontSize: 11, fontWeight: 600 }}
                >
                  {post.author.username[0].toUpperCase()}
                </Avatar>
                <Typography.Text strong>{post.author.username}</Typography.Text>
              </Flex>
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                <ClockCircleOutlined /> Posted {dayjs(post.createdAt).fromNow()}
              </Typography.Text>
              {edited && (
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                  <EditOutlined /> Edited {dayjs(post.updatedAt).fromNow()}
                </Typography.Text>
              )}
            </Flex>

            <MarkdownView>{post.body}</MarkdownView>

            <Flex wrap gap={6}>
              {post.tags.map((tag) => (
                <NavLink key={tag} to={`/?tag=${encodeURIComponent(tag)}`}>
                  <Tag icon={<TagOutlined />} color="#E6F4F1" style={{ color: "#115E59", marginInlineEnd: 0 }}>
                    {tag}
                  </Tag>
                </NavLink>
              ))}
            </Flex>

            {/* Actions: everyone can copy the link; Edit/Delete only for those allowed */}
            <Flex wrap align="center" gap={4} style={{ paddingTop: 12, borderTop: "1px solid #E4E7E4" }}>
              <Button type="text" size="small" icon={<LinkOutlined />} onClick={copyLink}>
                Copy link
              </Button>
              {canEdit && (
                <Button type="text" size="small" icon={<EditOutlined />} onClick={() => navigate(`/posts/${post.id}/edit`)}>
                  Edit
                </Button>
              )}
              {canDelete && (
                <Popconfirm
                  title="Delete this post?"
                  description="Its comments and votes will be deleted too."
                  okText="Delete"
                  okButtonProps={{ danger: true }}
                  onConfirm={deletePost}
                >
                  <Button type="text" size="small" danger icon={<DeleteOutlined />} loading={deleting}>
                    Delete
                  </Button>
                </Popconfirm>
              )}
            </Flex>
          </Flex>
          {isPhone && votes}
        </Flex>
      </Card>

      <CommentsSection postId={post.id} postAuthorId={post.author.id} initialCount={post.commentCount} />
    </Flex>
  );
  const rail = <PostRail author={post.author} isMine={isMine} />;

  // Same layout as Home: rail on the right on laptop, below the post on tablet (2 columns) and phone.
  if (isPhone || isTablet) {
    return (
      <Flex vertical gap={16}>
        {main}
        <div style={{ display: "grid", gridTemplateColumns: isPhone ? "1fr" : "repeat(2, 1fr)", gap: 16, alignItems: "start" }}>
          {rail}
        </div>
      </Flex>
    );
  }
  return (
    <Flex gap={24} align="flex-start">
      {main}
      <Flex vertical gap={16} style={{ width: 300, flexShrink: 0 }}>
        {rail}
      </Flex>
    </Flex>
  );
}
