import { useEffect, useState } from "react";
import { Alert, Card, Empty, Flex, Spin, Tag, Typography } from "antd";
import api, { errorMessage } from "../api/client";

export default function TagsPage() {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/api/tags")
      .then((res) => setTags(res.data.tags))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spin size="large" />;
  if (error) return <Alert type="error" message={error} />;
  return (
    <Card style={{ maxWidth: 960, margin: "0 auto" }}>
      <Typography.Title level={3} style={{ fontFamily: "Space Grotesk" }}>
        Tags
      </Typography.Title>
      {tags.length === 0 ? (
        <Empty description="No tags yet" />
      ) : (
        <Flex wrap gap={8}>
          {tags.map((tag) => (
            <Tag key={tag.id}>
              {tag.name} · {tag.postCount}
            </Tag>
          ))}
        </Flex>
      )}
    </Card>
  );
}
