import { NavLink, Outlet } from "react-router";
import { Result } from "antd";
import { useAuth } from "../context/AuthContext";

// Admin-only pages. Always nested in ProtectedRoute, so the user is already
// logged in here and only the role is checked.
export default function AdminRoute() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPERADMIN";

  if (!isAdmin) {
    return (
      <Result
        status="403"
        title="Admins only"
        subTitle="You don't have access to this page."
        extra={<NavLink to="/">Back to posts</NavLink>}
      />
    );
  }
  return <Outlet />;
}
