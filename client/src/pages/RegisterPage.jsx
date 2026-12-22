import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router";
import { Alert, Button, Card, Form, Input, Typography } from "antd";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../api/client";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [form] = Form.useForm();
  const location = useLocation();
  const from = location.state?.from || "/";

  async function handleFinish(values) {
    setSubmitting(true);
    setError(null);
    try {
      await register(values.username, values.email, values.password);
      navigate(from, { replace: true });
    } catch (err) {
      const details = err.response?.data?.error?.details;
      if (details) {
        form.setFields(
          Object.entries(details).map(([name, message]) => ({
            name,
            errors: [message],
          })),
        );
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <Card style={{ maxWidth: 400, margin: "40px auto" }}>
      <Typography.Title level={3}>Create an account</Typography.Title>
      {error && (
        <Alert type="error" title={error} style={{ marginBottom: 16 }} />
      )}
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        requiredMark={false}
      >
        <Form.Item
          label="Username"
          name="username"
          rules={[
            { required: true, message: "Please enter your username" },
            {
              pattern: /^[a-z0-9_]{3,30}$/,
              message: "3-30 characters: lowercase letters, numbers, _",
            },
          ]}
        >
          <Input />
        </Form.Item>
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
          rules={[
            { required: true, message: "Please enter your password" },
            { min: 8, message: "At least 8 characters" },
            {
              pattern: /(?=.*[A-Za-z])(?=.*\d)/,
              message: "Use at least one letter and one number",
            },
          ]}
        >
          <Input.Password />
        </Form.Item>
        <Form.Item
          label="Confirm password"
          name="confirm"
          rules={[
            { required: true, message: "Please re-enter your password" },
            ({ getFieldValue }) => ({
              validator(_, value) {
                return !value || getFieldValue("password") === value
                  ? Promise.resolve()
                  : Promise.reject(new Error("Passwords do not match"));
              },
            }),
          ]}
          dependencies={["password"]}
        >
          <Input.Password />
        </Form.Item>
        <Button type="primary" htmlType="submit" block loading={submitting}>
          Create account
        </Button>
      </Form>
      <Typography.Paragraph style={{ marginTop: 16 }}>
        Already have an account?{" "}
        <NavLink to="/login" state={{ from }}>
          Sign in
        </NavLink>
      </Typography.Paragraph>
    </Card>
  );
}
