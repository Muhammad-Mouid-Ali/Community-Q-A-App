import { Navigate, Outlet, useLocation } from "react-router";
import { Flex, Spin } from "antd";
import { useAuth } from "../context/AuthContext";

export default function GuestRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const from = location.state?.from || "/";

  if (loading) {
    return (
      <Flex justify="center" style={{ padding: 48 }}>
        <Spin size="large" />
      </Flex>
    );
  }
  if (user) {
    return <Navigate to={from} replace />;
  }
  return <Outlet />;
}
