import { NavLink, useNavigate } from "react-router";
import { Avatar, Button, Card, Divider, Flex, Tag, Typography } from "antd";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  ClockCircleOutlined,
  MessageOutlined,
  RightOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { fileUrl } from "../api/client";
import { useScreen } from "../hooks/useScreen";

// Lets dayjs print relative times like "2 hours ago".
dayjs.extend(relativeTime);

export default function PostCard({ post }) {
  const navigate = useNavigate();
  const { isPhone } = useScreen();
  const postUrl = `/posts/${post.id}`;

  const commentLabel =
    post.commentCount === 0
      ? "Be the first to comment"
      : `${post.commentCount} comment${post.commentCount === 1 ? "" : "s"}`;

  // The cover: 200px wide on the right on laptop/tablet, full width on top on phones.
  const cover = post.coverImageUrl && (
    <NavLink
      to={postUrl}
      aria-label="Open post"
      style={
        isPhone
          ? { display: "block", height: 180, borderRadius: 10, overflow: "hidden" }
          : { display: "block", flex: "0 0 200px", alignSelf: "stretch", minHeight: 130, borderRadius: 10, overflow: "hidden" }
      }
    >
      <img
        src={fileUrl(post.coverImageUrl)}
        alt=""
        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
      />
    </NavLink>
  );

  return (
    <Card hoverable className="post-card" styles={{ body: { padding: isPhone ? 16 : 20 } }}>
      {/* Phones stack everything in one column with the cover first */}
      <Flex vertical={isPhone} gap={isPhone ? 12 : 20}>
        {isPhone && cover}

        <Flex vertical gap={10} style={{ flex: 1, minWidth: 0 }}>
          {/* Author row */}
          <Flex wrap align="center" gap={8} style={{ fontSize: 13 }}>
            <Avatar
              size={28}
              src={post.author.avatarUrl ? fileUrl(post.author.avatarUrl) : undefined}
              style={{ flexShrink: 0, background: "#E6F4F1", color: "#115E59", fontSize: 11, fontWeight: 600 }}
            >
              {post.author.username[0].toUpperCase()}
            </Avatar>
            <Typography.Text strong>{post.author.username}</Typography.Text>
            <Typography.Text type="secondary">·</Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              <ClockCircleOutlined /> {dayjs(post.createdAt).fromNow()}
            </Typography.Text>
          </Flex>

          {/* Title: turns teal on card hover (see .post-card:hover in index.css) */}
          <NavLink to={postUrl}>
            <Typography.Title
              level={5}
              className="post-title"
              style={{ margin: 0, fontFamily: "Space Grotesk", fontSize: isPhone ? 17 : 19, fontWeight: 600, lineHeight: 1.35 }}
            >
              {post.title}
            </Typography.Title>
          </NavLink>

          <Typography.Paragraph type="secondary" ellipsis={{ rows: 2 }} style={{ margin: 0 }}>
            {post.body}
          </Typography.Paragraph>

          <Flex wrap gap={6}>
            {post.tags.map((tag) => (
              <Tag key={tag} style={{ marginInlineEnd: 0 }}>
                {tag}
              </Tag>
            ))}
          </Flex>

          <Divider style={{ margin: "2px 0 0" }} />

          {/* Action bar: vote pill, comments, Read post */}
          <Flex wrap align="center" gap={8}>
            {/* Shows the score and highlights my vote. Clicking is wired up in Lesson 6. */}
            <Flex align="center" style={{ border: "1px solid #D9DEDA", borderRadius: 999, padding: 2 }}>
              <Button
                type="text"
                shape="circle"
                size="small"
                icon={<ArrowUpOutlined />}
                aria-label="Upvote"
                style={{ color: post.myVote === 1 ? "#0F766E" : undefined }}
              />
              <Typography.Text strong style={{ minWidth: 22, textAlign: "center", fontSize: 13 }}>
                {post.score}
              </Typography.Text>
              <Button
                type="text"
                shape="circle"
                size="small"
                icon={<ArrowDownOutlined />}
                aria-label="Downvote"
                style={{ color: post.myVote === -1 ? "#DC2626" : undefined }}
              />
            </Flex>

            <Button shape="round" size="small" icon={<MessageOutlined />} onClick={() => navigate(postUrl)} style={{ height: 32 }}>
              {commentLabel}
            </Button>

            {!isPhone && (
              <NavLink to={postUrl} style={{ marginLeft: "auto", fontWeight: 600, fontSize: 13 }}>
                Read post <RightOutlined style={{ fontSize: 11 }} />
              </NavLink>
            )}
          </Flex>
        </Flex>

        {!isPhone && cover}
      </Flex>
    </Card>
  );
}
