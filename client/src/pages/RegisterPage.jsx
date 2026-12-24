import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router";
import { Alert, Button, Flex, Form, Input, Typography } from "antd";
import { LockOutlined, MailOutlined, SafetyOutlined, UserOutlined } from "@ant-design/icons";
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
    <Flex vertical gap={22}>
      <div>
        <Typography.Title level={2} style={{ margin: 0, fontFamily: "Space Grotesk", fontSize: 28 }}>
          Join AskHive
        </Typography.Title>
        <Typography.Text type="secondary" style={{ fontSize: 15 }}>
          It takes less than a minute.
        </Typography.Text>
      </div>

      {error && <Alert type="error" title={error} />}

      <Form form={form} layout="vertical" onFinish={handleFinish} requiredMark={false} size="large">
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
          <Input prefix={<UserOutlined />} placeholder="e.g. mouid_ali" />
        </Form.Item>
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
          rules={[
            { required: true, message: "Please enter your password" },
            { min: 8, message: "At least 8 characters" },
            {
              pattern: /(?=.*[A-Za-z])(?=.*\d)/,
              message: "Use at least one letter and one number",
            },
          ]}
        >
          <Input.Password prefix={<LockOutlined />} placeholder="At least 8 characters" />
        </Form.Item>
        <Form.Item
          label="Confirm password"
          name="confirm"
          dependencies={["password"]}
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
        >
          <Input.Password prefix={<LockOutlined />} placeholder="Repeat your password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" block loading={submitting} style={{ height: 46 }}>
          Create account
        </Button>
      </Form>

      <Flex vertical gap={8} align="center">
        <Typography.Text type="secondary">
          Already have an account?{" "}
          <NavLink to="/login" state={{ from }} style={{ fontWeight: 600 }}>
            Sign in
          </NavLink>
        </Typography.Text>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          <SafetyOutlined /> New accounts start with the user role.
        </Typography.Text>
      </Flex>
    </Flex>
  );
}
