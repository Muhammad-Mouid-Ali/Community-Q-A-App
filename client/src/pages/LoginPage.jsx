import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router";
import { Alert, Button, Card, Form, Input, Typography } from "antd";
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
    <Card style={{ maxWidth: 400, margin: "40px auto" }}>
      <Typography.Title level={3}>Sign in</Typography.Title>
      {error && (
        <Alert type="error" title={error} style={{ marginBottom: 16 }} />
      )}
      <Form layout="vertical" onFinish={handleFinish} requiredMark={false}>
        <Form.Item
          label="Email"
          name="email"
          rules={[
            { required: true, message: "Please enter your email" },
            { type: "email", message: "That email doesn’t look right" },
          ]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          label="Password"
          name="password"
          rules={[{ required: true, message: "Please enter your password" }]}
        >
          <Input.Password />
        </Form.Item>
        <Button type="primary" htmlType="submit" block loading={submitting}>
          Sign in
        </Button>
      </Form>
      <Typography.Paragraph style={{ marginTop: 16 }}>
        New here?{" "}
        <NavLink to="/register" state={{ from }}>
          Create an account
        </NavLink>
      </Typography.Paragraph>
    </Card>
  );
}
