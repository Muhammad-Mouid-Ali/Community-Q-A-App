import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Alert, App, Avatar, Badge, Button, Card, Empty, Flex, Pagination, Spin, Tabs, Typography } from "antd";
import { CheckOutlined, ClockCircleOutlined, CrownOutlined, MessageOutlined, RollbackOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import api, { errorMessage, fileUrl } from "../api/client";
import { useNotifications } from "../context/NotificationsContext";
import { useScreen } from "../hooks/useScreen";

const PAGE_SIZE = 20;

// What each notification type says, and the little icon on the avatar.
const KINDS = {
  post_comment: { action: "commented on your post", icon: <MessageOutlined />, color: "#0F766E" },
  comment_reply: { action: "replied to your comment on", icon: <RollbackOutlined />, color: "#F59E0B" },
  role_change: { action: "changed your role", icon: <CrownOutlined />, color: "#92400E" },
};

// "Today", "Yesterday" or "Earlier", like the design's groups.
function groupLabel(date) {
  const d = dayjs(date);
  if (d.isSame(dayjs(), "day")) return "Today";
  if (d.isSame(dayjs().subtract(1, "day"), "day")) return "Yesterday";
  return "Earlier";
}

// One row. Unread rows have a soft teal background and a dot on the right.
function NotificationRow({ n, onOpen }) {
  const kind = KINDS[n.type] ?? KINDS.post_comment;
  const who = n.actor?.username ?? "Someone"; // the actor may have been deleted
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(n)}
      onKeyDown={(e) => e.key === "Enter" && onOpen(n)}
      style={{
        display: "flex",
        gap: 14,
        padding: "16px 18px",
        cursor: "pointer",
        background: n.isRead ? "#fff" : "#F0F8F6",
        borderBottom: "1px solid #EEF0EE",
      }}
    >
      {/* Avatar with a small type icon in the corner */}
      {/* inline-flex + fixed size: the wrapper is exactly the avatar, so the icon sits on its corner */}
      <span style={{ position: "relative", flexShrink: 0, display: "inline-flex", width: 42, height: 42 }}>
        <Avatar
          size={42}
          src={n.actor?.avatarUrl ? fileUrl(n.actor.avatarUrl) : undefined}
          style={{ background: "#E6F4F1", color: "#115E59", fontWeight: 600 }}
        >
          {who[0].toUpperCase()}
        </Avatar>
        <span
          style={{
            position: "absolute",
            right: -7,
            bottom: -5,
            width: 20,
            height: 20,
            borderRadius: 999,
            border: "2px solid #fff",
            background: kind.color,
            color: "#fff",
            fontSize: 10,
            lineHeight: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {kind.icon}
        </span>
      </span>

      <Flex vertical gap={4} style={{ flex: 1, minWidth: 0 }}>
        <span style={{ fontSize: 14, lineHeight: 1.5 }}>
          <b>{who}</b> {kind.action}{" "}
          {n.post && <b style={{ color: "#0F766E", fontWeight: 600 }}>{n.post.title}</b>}
        </span>
        {n.comment && (
          <Typography.Paragraph type="secondary" ellipsis={{ rows: 2 }} style={{ margin: 0, fontSize: 13 }}>
            “{n.comment.excerpt}”
          </Typography.Paragraph>
        )}
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          <ClockCircleOutlined /> {dayjs(n.createdAt).fromNow()}
        </Typography.Text>
      </Flex>

      {!n.isRead && (
        <span
          aria-label="Unread"
          style={{ width: 10, height: 10, borderRadius: 999, background: "#0F766E", flexShrink: 0, marginTop: 6 }}
        />
      )}
    </div>
  );
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { isPhone } = useScreen();
  const { unreadCount, setUnreadCount } = useNotifications();
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = searchParams.get("filter") === "unread" ? "unread" : "all";
  const page = Number(searchParams.get("page")) || 1;

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the spinner again each time a new request starts
    setLoading(true);
    setError(null);
    api
      .get("/api/notifications", {
        params: { page, limit: PAGE_SIZE, unread: filter === "unread" ? "true" : undefined },
      })
      .then((res) => {
        setItems(res.data.data);
        setTotal(res.data.total);
        setUnreadCount(res.data.unreadCount); // keep every badge in sync with what we see
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [filter, page, setUnreadCount]);

  // Clicking a row: mark it read (if needed), then open the post it is about.
  async function openNotification(n) {
    if (!n.isRead) {
      try {
        const res = await api.patch(`/api/notifications/${n.id}/read`);
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
        setUnreadCount(res.data.unreadCount);
      } catch (err) {
        message.error(errorMessage(err));
      }
    }
    if (n.post) navigate(`/posts/${n.post.id}`);
    else if (n.type === "role_change") navigate("/profile");
  }

  async function markAllRead() {
    setMarkingAll(true);
    try {
      await api.patch("/api/notifications/read-all");
      setUnreadCount(0);
      // In the Unread view everything just disappears; in All they all turn read.
      setItems((prev) => (filter === "unread" ? [] : prev.map((x) => ({ ...x, isRead: true }))));
      if (filter === "unread") setTotal(0);
      message.success("All caught up");
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setMarkingAll(false);
    }
  }

  function changeFilter(key) {
    setSearchParams(key === "unread" ? { filter: "unread" } : {}); // also resets page to 1
  }

  function changePage(p) {
    const next = new URLSearchParams(searchParams);
    if (p === 1) next.delete("page");
    else next.set("page", p);
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Group the current page into Today / Yesterday / Earlier, keeping the newest-first order.
  const groups = [];
  for (const n of items) {
    const label = groupLabel(n.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(n);
    else groups.push({ label, items: [n] });
  }

  return (
    <Flex vertical gap={16} style={{ maxWidth: 860 }}>
      <Flex wrap justify="space-between" align="flex-end" gap={12}>
        <div>
          <Typography.Title level={1} style={{ margin: 0, fontFamily: "Space Grotesk", fontSize: isPhone ? 22 : 28 }}>
            Notifications
          </Typography.Title>
          <Typography.Text type="secondary">Comments on your posts and replies to your comments.</Typography.Text>
        </div>
        <Button icon={<CheckOutlined />} onClick={markAllRead} loading={markingAll} disabled={unreadCount === 0}>
          Mark all as read
        </Button>
      </Flex>

      <Tabs
        activeKey={filter}
        onChange={changeFilter}
        items={[
          { key: "all", label: "All" },
          {
            key: "unread",
            label: (
              <Flex align="center" gap={6}>
                Unread <Badge count={unreadCount} size="small" />
              </Flex>
            ),
          },
        ]}
        style={{ marginBottom: -8 }}
      />

      {loading ? (
        <Flex justify="center" style={{ padding: 48 }}>
          <Spin size="large" />
        </Flex>
      ) : error ? (
        <Alert type="error" title={error} />
      ) : items.length === 0 ? (
        <Card>
          <Empty description={filter === "unread" ? "You're all caught up" : "No notifications yet"} />
        </Card>
      ) : (
        groups.map((g) => (
          <Flex key={g.label} vertical gap={8}>
            <Typography.Text
              type="secondary"
              style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}
            >
              {g.label}
            </Typography.Text>
            <Card styles={{ body: { padding: 0 } }} style={{ overflow: "hidden" }}>
              {g.items.map((n) => (
                <NotificationRow key={n.id} n={n} onOpen={openNotification} />
              ))}
            </Card>
          </Flex>
        ))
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
