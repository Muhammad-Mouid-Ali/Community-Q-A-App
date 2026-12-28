import { NavLink, Outlet } from "react-router";
import { Result } from "antd";
import { useAuth } from "../context/AuthContext";

// Guard for admin pages. It sits INSIDE ProtectedRoute, so by the time it runs
// we know someone is logged in; here we only check their role.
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
