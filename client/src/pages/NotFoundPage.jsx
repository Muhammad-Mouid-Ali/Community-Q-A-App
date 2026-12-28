import { useNavigate } from "react-router";
import { Button, Card, Result } from "antd";
import { HomeOutlined } from "@ant-design/icons";

// Shown for any URL the router doesn't know (the "*" route), inside the normal header and menu.
export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <Card>
      <Result
        status="404"
        title="Page not found"
        subTitle="This page doesn't exist, or it may have been moved or deleted."
        extra={
          <Button type="primary" icon={<HomeOutlined />} onClick={() => navigate("/")}>
            Back to Home
          </Button>
        }
      />
    </Card>
  );
}
