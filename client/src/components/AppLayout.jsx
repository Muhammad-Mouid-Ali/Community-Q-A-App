import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { Button, Flex, Layout, Menu, Spin, Typography } from "antd";
import { useAuth } from "../context/AuthContext";

const { Header, Content } = Layout;

const navItems = [
  { key: "/", label: "Home" },
  { key: "/tags", label: "Tags" },
];

export default function AppLayout() {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Header
        style={{
          display: "flex",
          alignItems: "center",
          gap: 24,
          borderBottom: "1px solid #E4E7E4",
        }}
      >
        <NavLink
          to="/"
          style={{ fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20 }}
        >
          AskHive
        </NavLink>
        <Menu
          mode="horizontal"
          items={navItems}
          selectedKeys={[location.pathname]}
          onClick={({ key }) => navigate(key)}
          style={{ flex: 1, borderBottom: "none" }}
        />
        <Flex gap={8} align="center">
          <Button type="primary" onClick={() => navigate("/posts/new")}>
            Ask a question
          </Button>
          {loading ? (
            <Spin size="small" />
          ) : user ? (
            <>
              <Typography.Text strong>{user.username}</Typography.Text>
              <Button onClick={logout}>Log out</Button>
            </>
          ) : (
            <Button
              onClick={() =>
                navigate("/login", { state: { from: location.pathname } })
              }
            >
              Sign in
            </Button>
          )}
        </Flex>
      </Header>
      <Content style={{ padding: 24 }}>
        <Outlet />
      </Content>
    </Layout>
  );
}
