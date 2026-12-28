import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { App, Button, Flex, Typography } from "antd";
import { ArrowDownOutlined, ArrowUpOutlined } from "@ant-design/icons";
import api, { errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";

// Up/down votes for a post or comment.
//   variant "pill" for cards, "column" for the post page (direction="row" on phones)
//   myVote: 1, -1, 0, or null for a visitor
export default function VoteControl({ url, score: initialScore, myVote: initialVote, variant = "pill", direction = "column" }) {
  const { user } = useAuth();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [score, setScore] = useState(initialScore);
  const [storedVote, setMyVote] = useState(initialVote ?? 0);

  // Reset when the parent refetches (e.g. after login). Done during render, which is
  // what the React docs suggest instead of syncing props in an effect.
  const [seen, setSeen] = useState({ initialScore, initialVote });
  if (seen.initialScore !== initialScore || seen.initialVote !== initialVote) {
    setSeen({ initialScore, initialVote });
    setScore(initialScore);
    setMyVote(initialVote ?? 0);
  }

  // don't show the old vote right after logout
  const myVote = user ? storedVote : 0;
  const [saving, setSaving] = useState(false);

  async function vote(value) {
    if (!user) {
      message.info("Sign in to vote");
      navigate("/login", { state: { from: location.pathname + location.search } });
      return;
    }
    if (saving) return; // ignore double clicks

    // optimistic update; clicking the same arrow again removes the vote
    const before = { score, myVote };
    const nextVote = myVote === value ? 0 : value;
    setMyVote(nextVote);
    setScore(score - myVote + nextVote);

    setSaving(true);
    try {
      const res = await api.post(url, { value });
      // use the server's numbers, others may have voted too
      setScore(res.data.score);
      setMyVote(res.data.myVote);
    } catch (err) {
      // roll back
      setScore(before.score);
      setMyVote(before.myVote);
      message.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const scoreColor = myVote === 1 ? "#0F766E" : myVote === -1 ? "#B91C1C" : "#18201D";

  if (variant === "pill") {
    return (
      <Flex align="center" style={{ border: "1px solid #D9DEDA", borderRadius: 999, padding: 2 }}>
        <Button
          type="text"
          shape="circle"
          size="small"
          icon={<ArrowUpOutlined />}
          aria-label="Upvote"
          aria-pressed={myVote === 1}
          onClick={() => vote(1)}
          style={{ color: myVote === 1 ? "#0F766E" : undefined }}
        />
        <Typography.Text strong style={{ minWidth: 22, textAlign: "center", fontSize: 13, color: scoreColor }}>
          {score}
        </Typography.Text>
        <Button
          type="text"
          shape="circle"
          size="small"
          icon={<ArrowDownOutlined />}
          aria-label="Downvote"
          aria-pressed={myVote === -1}
          onClick={() => vote(-1)}
          style={{ color: myVote === -1 ? "#B91C1C" : undefined }}
        />
      </Flex>
    );
  }

  // "column": big round buttons, teal for up / red for down when selected
  const bigButton = (active, color, bg) => ({
    width: 42,
    height: 42,
    borderColor: active ? color : "#D9DEDA",
    background: active ? bg : "#fff",
    color: active ? color : "#5B6661",
  });
  return (
    <Flex vertical={direction === "column"} align="center" gap={6} style={{ flexShrink: 0 }}>
      <Button
        shape="circle"
        icon={<ArrowUpOutlined style={{ fontSize: 18 }} />}
        aria-label="Upvote"
        aria-pressed={myVote === 1}
        onClick={() => vote(1)}
        style={bigButton(myVote === 1, "#0F766E", "#E6F4F1")}
      />
      <span style={{ fontFamily: "Space Grotesk", fontSize: 22, fontWeight: 700, minWidth: 32, textAlign: "center", color: scoreColor }}>
        {score}
      </span>
      <Button
        shape="circle"
        icon={<ArrowDownOutlined style={{ fontSize: 18 }} />}
        aria-label="Downvote"
        aria-pressed={myVote === -1}
        onClick={() => vote(-1)}
        style={bigButton(myVote === -1, "#B91C1C", "#FDECEC")}
      />
    </Flex>
  );
}
