import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Alert, App, Avatar, Button, Card, Empty, Flex, Input, Popconfirm, Spin, Tag, Typography } from "antd";
import {
  ClockCircleOutlined,
  CodeOutlined,
  DeleteOutlined,
  DownOutlined,
  MessageOutlined,
  RollbackOutlined,
  SendOutlined,
  UpOutlined,
} from "@ant-design/icons";
import MarkdownView from "./MarkdownView";
import dayjs from "dayjs";
import api, { errorMessage, fileUrl } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useScreen } from "../hooks/useScreen";
import VoteControl from "./VoteControl";

const PAGE_SIZE = 10;

// Small round avatar used by the comment box and every comment.
function UserAvatar({ user, size }) {
  return (
    <Avatar
      size={size}
      src={user.avatarUrl ? fileUrl(user.avatarUrl) : undefined}
      style={{ flexShrink: 0, background: "#E6F4F1", color: "#115E59", fontSize: 12, fontWeight: 600 }}
    >
      {user.username[0].toUpperCase()}
    </Avatar>
  );
}

// Which page to ask for next, worked out from how many items are already on screen.
// Counting a page forward ("page + 1") breaks after a delete: everything after the deleted
// item moves up one place, so one item would never be loaded. Starting from what we have,
// and skipping ids we already show, can only repeat an item (and drop it), never skip one.
function nextPageFor(loadedCount) {
  return Math.floor(loadedCount / PAGE_SIZE) + 1;
}

// One comment: avatar, name (+ "author" badge), time, Markdown body, then actions
// (votes, Reply, Delete) and its replies. Replies are CommentItems too, so this component
// renders itself for each reply (recursion), however deep the conversation goes.
function CommentItem({ comment, postId, postAuthorId, depth, onDeleted, onCountChange, refreshCount }) {
  const { user } = useAuth();
  const { message } = App.useApp();
  const { isPhone } = useScreen();
  const navigate = useNavigate();
  const location = useLocation();

  const [replies, setReplies] = useState([]);
  const [replyTotal, setReplyTotal] = useState(comment.replyCount);
  const [repliesLoaded, setRepliesLoaded] = useState(false);
  const [showReplies, setShowReplies] = useState(false);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyDraft, setReplyDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isModerator = user?.role === "ADMIN" || user?.role === "SUPERADMIN";
  const canDelete = user && (user.id === comment.author.id || isModerator);

  // Loads direct replies: the first page (first = true), or the next one after those shown.
  async function loadReplies(first) {
    setLoadingReplies(true);
    try {
      const res = await api.get(`/api/comments/${comment.id}/replies`, {
        params: { page: first ? 1 : nextPageFor(replies.length), limit: PAGE_SIZE },
      });
      setReplies((prev) => {
        const base = first ? [] : prev;
        const shown = new Set(base.map((r) => r.id));
        return [...base, ...res.data.data.filter((r) => !shown.has(r.id))];
      });
      setReplyTotal(res.data.total);
      setRepliesLoaded(true);
      setShowReplies(true);
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoadingReplies(false);
    }
  }

  function openReply() {
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    setReplyOpen(!replyOpen);
  }

  async function sendReply() {
    const body = replyDraft.trim();
    if (!body) return;
    setSending(true);
    try {
      const res = await api.post(`/api/posts/${postId}/comments`, { body, parentId: comment.id });
      setReplyDraft("");
      setReplyOpen(false);
      setReplyTotal((t) => t + 1);
      onCountChange(1);
      if (!repliesLoaded) {
        await loadReplies(true); // first time: load the replies (the new one is included)
      } else {
        setReplies((prev) => [...prev, res.data.comment]);
        setShowReplies(true);
      }
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  async function deleteComment() {
    setDeleting(true);
    try {
      await api.delete(`/api/comments/${comment.id}`);
      message.success("Comment deleted");
      onDeleted(comment.id); // the parent removes it from its list
    } catch (err) {
      message.error(errorMessage(err));
      setDeleting(false);
    }
  }

  // A reply of this comment was deleted.
  function removeReply(id) {
    setReplies((prev) => prev.filter((r) => r.id !== id));
    setReplyTotal((t) => t - 1);
    refreshCount();
  }

  return (
    <Flex gap={12}>
      <UserAvatar user={comment.author} size={depth === 0 ? 36 : 30} />
      <Flex vertical gap={6} style={{ flex: 1, minWidth: 0 }}>
        <Flex wrap align="center" gap={6} style={{ fontSize: 13 }}>
          <Typography.Text strong>{comment.author.username}</Typography.Text>
          {comment.author.id === postAuthorId && (
            <Tag color="#E6F4F1" style={{ color: "#115E59", fontSize: 11, lineHeight: "16px", marginInlineEnd: 0 }}>
              author
            </Tag>
          )}
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            <ClockCircleOutlined /> {dayjs(comment.createdAt).fromNow()}
          </Typography.Text>
        </Flex>
        <MarkdownView small>{comment.body}</MarkdownView>

        <Flex wrap align="center" gap={4}>
          <VoteControl url={`/api/comments/${comment.id}/vote`} score={comment.score} myVote={comment.myVote} />
          <Button type="text" size="small" icon={<RollbackOutlined />} onClick={openReply}>
            Reply
          </Button>
          {canDelete && (
            <Popconfirm
              title="Delete this comment?"
              description={replyTotal > 0 ? "Its replies will be deleted too." : "This can't be undone."}
              okText="Delete"
              okButtonProps={{ danger: true }}
              onConfirm={deleteComment}
            >
              <Button type="text" size="small" danger icon={<DeleteOutlined />} loading={deleting}>
                Delete
              </Button>
            </Popconfirm>
          )}
        </Flex>

        {/* Inline reply box */}
        {replyOpen && (
          <Flex gap={8} style={{ marginTop: 2 }}>
            <Input
              autoFocus
              value={replyDraft}
              onChange={(e) => setReplyDraft(e.target.value)}
              onPressEnter={sendReply}
              maxLength={10000}
              placeholder={`Reply to ${comment.author.username}…`}
              aria-label={`Reply to ${comment.author.username}`}
            />
            <Button
              type="primary"
              icon={<SendOutlined />}
              aria-label="Send reply"
              loading={sending}
              disabled={!replyDraft.trim()}
              onClick={sendReply}
            />
          </Flex>
        )}

        {/* "View 3 replies" / "Hide replies" */}
        {replyTotal > 0 && (
          <Button
            type="link"
            size="small"
            icon={showReplies ? <UpOutlined /> : <DownOutlined />}
            loading={loadingReplies && !repliesLoaded}
            onClick={() => (showReplies ? setShowReplies(false) : !repliesLoaded ? loadReplies(true) : setShowReplies(true))}
            style={{ alignSelf: "flex-start", padding: 0 }}
          >
            {showReplies ? "Hide replies" : `View ${replyTotal} ${replyTotal === 1 ? "reply" : "replies"}`}
          </Button>
        )}

        {/* The replies, indented with a line on the left */}
        {showReplies && replies.length > 0 && (
          <Flex
            vertical
            gap={16}
            style={{ marginTop: 4, paddingLeft: isPhone ? 10 : 14, borderLeft: "2px solid #E4E7E4" }}
          >
            {replies.map((r) => (
              <CommentItem
                key={r.id}
                comment={r}
                postId={postId}
                postAuthorId={postAuthorId}
                depth={depth + 1}
                onDeleted={removeReply}
                onCountChange={onCountChange}
                refreshCount={refreshCount}
              />
            ))}
            {replies.length < replyTotal && (
              <Button
                type="link"
                size="small"
                loading={loadingReplies}
                onClick={() => loadReplies(false)}
                style={{ alignSelf: "flex-start", padding: 0 }}
              >
                Load more replies
              </Button>
            )}
          </Flex>
        )}
      </Flex>
    </Flex>
  );
}

// The comments card under a post: count, a box to write a comment, the list, "Load more".
export default function CommentsSection({ postId, postAuthorId, initialCount }) {
  const { user } = useAuth();
  const { message } = App.useApp();
  const { isPhone } = useScreen();
  const navigate = useNavigate();
  const location = useLocation();

  const [comments, setComments] = useState([]); // top-level comments loaded so far
  const [total, setTotal] = useState(0); // how many top-level comments exist
  const [count, setCount] = useState(initialCount); // all comments incl. replies, for the heading
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);

  // First page, oldest first. Runs again if you open a different post.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the spinner again each time a new request starts
    setLoading(true);
    setError(null);
    api
      .get(`/api/posts/${postId}/comments`, { params: { page: 1, limit: PAGE_SIZE } })
      .then((res) => {
        setComments(res.data.data);
        setTotal(res.data.total);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [postId, user?.id]); // reload after login/logout so your votes show

  // "Load more" adds the next page to the end of the list instead of replacing it.
  async function loadMore() {
    setLoadingMore(true);
    try {
      const res = await api.get(`/api/posts/${postId}/comments`, {
        params: { page: nextPageFor(comments.length), limit: PAGE_SIZE },
      });
      // Skip any comment already shown (one you just posted, or one that moved up after a delete).
      setComments((prev) => {
        const shown = new Set(prev.map((c) => c.id));
        return [...prev, ...res.data.data.filter((c) => !shown.has(c.id))];
      });
      setTotal(res.data.total);
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  }

  async function submit() {
    const body = draft.trim();
    if (!body) return;
    setPosting(true);
    try {
      const res = await api.post(`/api/posts/${postId}/comments`, { body });
      // Oldest first, so the new comment goes at the end.
      setComments((prev) => [...prev, res.data.comment]);
      setTotal((t) => t + 1);
      setCount((c) => c + 1);
      setDraft("");
      message.success("Comment posted");
    } catch (err) {
      message.error(errorMessage(err)); // e.g. too many comments in a minute (429)
    } finally {
      setPosting(false);
    }
  }

  // A delete also removes all replies under it, so ask the server for the true total.
  function refreshCount() {
    api
      .get(`/api/posts/${postId}`)
      .then((res) => setCount(res.data.post.commentCount))
      .catch(() => {}); // keep the old number if this fails
  }

  // A top-level comment was deleted.
  function removeComment(id) {
    setComments((prev) => prev.filter((c) => c.id !== id));
    setTotal((t) => t - 1);
    refreshCount();
  }

  const hasMore = comments.length < total;

  return (
    <Card styles={{ body: { padding: isPhone ? 16 : 28 } }}>
      <Flex vertical gap={20}>
        <Typography.Title level={2} style={{ margin: 0, fontFamily: "Space Grotesk", fontSize: 20, fontWeight: 600 }}>
          <MessageOutlined style={{ color: "#0F766E" }} /> {count} {count === 1 ? "comment" : "comments"}
        </Typography.Title>

        {/* Write a comment (logged in) or a prompt to sign in (visitor) */}
        {user ? (
          <Flex gap={12}>
            {!isPhone && <UserAvatar user={user} size={36} />}
            <div style={{ flex: 1, minWidth: 0, border: "1px solid #D9DEDA", borderRadius: 12, overflow: "hidden" }}>
              <Input.TextArea
                variant="borderless"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a comment… Markdown is supported"
                autoSize={{ minRows: 3, maxRows: 10 }}
                maxLength={10000}
                aria-label="Write a comment"
                style={{ padding: "12px 14px" }}
              />
              <Flex
                justify="space-between"
                align="center"
                style={{ padding: 8, background: "#FAFBFA", borderTop: "1px solid #EEF0EE" }}
              >
                <Typography.Text type="secondary" style={{ fontSize: 12, paddingLeft: 6 }}>
                  <CodeOutlined /> Markdown
                </Typography.Text>
                <Button type="primary" icon={<SendOutlined />} loading={posting} disabled={!draft.trim()} onClick={submit}>
                  Comment
                </Button>
              </Flex>
            </div>
          </Flex>
        ) : (
          <Flex
            wrap
            align="center"
            justify="space-between"
            gap={12}
            style={{ padding: 16, borderRadius: 12, background: "#F6F7F5" }}
          >
            <Typography.Text type="secondary">Sign in to join the discussion.</Typography.Text>
            <Button type="primary" onClick={() => navigate("/login", { state: { from: location.pathname } })}>
              Sign in to comment
            </Button>
          </Flex>
        )}

        {loading ? (
          <Flex justify="center" style={{ padding: 24 }}>
            <Spin />
          </Flex>
        ) : error ? (
          <Alert type="error" title={error} />
        ) : comments.length === 0 ? (
          <Empty description="No comments yet. Be the first!" />
        ) : (
          comments.map((c) => (
            <CommentItem
              key={c.id}
              comment={c}
              postId={postId}
              postAuthorId={postAuthorId}
              depth={0}
              onDeleted={removeComment}
              onCountChange={(delta) => setCount((n) => n + delta)}
              refreshCount={refreshCount}
            />
          ))
        )}

        {hasMore && (
          <Button onClick={loadMore} loading={loadingMore} style={{ alignSelf: "center" }}>
            Load more comments
          </Button>
        )}
      </Flex>
    </Card>
  );
}
