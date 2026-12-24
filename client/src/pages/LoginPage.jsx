import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router";
import { Alert, Button, Flex, Form, Input, Typography } from "antd";
import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../api/client";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const location = useLocation();

  const from = location.state?.from || "/";

  async function handleFinish(values) {
    setSubmitting(true);
    setError(null);
    try {
      await login(values.email, values.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Flex vertical gap={22}>
      <div>
        <Typography.Title level={2} style={{ margin: 0, fontFamily: "Space Grotesk", fontSize: 28 }}>
          Welcome back
        </Typography.Title>
        <Typography.Text type="secondary" style={{ fontSize: 15 }}>
          Sign in to ask, comment and vote.
        </Typography.Text>
      </div>

      {error && <Alert type="error" title={error} />}

      <Form layout="vertical" onFinish={handleFinish} requiredMark={false} size="large">
        <Form.Item
          label="Email"
          name="email"
          rules={[
            { required: true, message: "Please enter your email" },
            { type: "email", message: "That email doesn’t look right" },
          ]}
        >
          <Input prefix={<MailOutlined />} placeholder="you@example.com" />
        </Form.Item>
        <Form.Item
          label="Password"
          name="password"
          rules={[{ required: true, message: "Please enter your password" }]}
        >
          <Input.Password prefix={<LockOutlined />} placeholder="Your password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" block loading={submitting} style={{ height: 46 }}>
          Sign in
        </Button>
      </Form>

      <Typography.Text type="secondary" style={{ textAlign: "center" }}>
        New here?{" "}
        <NavLink to="/register" state={{ from }} style={{ fontWeight: 600 }}>
          Create an account
        </NavLink>
      </Typography.Text>
    </Flex>
  );
}
