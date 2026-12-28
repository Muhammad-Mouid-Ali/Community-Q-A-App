import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate, useSearchParams } from "react-router";
import { Avatar, Badge, Button, Dropdown, Flex, Input, Layout, Menu, Spin } from "antd";
import {
  BellOutlined,
  DownOutlined,
  FileTextOutlined,
  HomeOutlined,
  LogoutOutlined,
  PlusOutlined,
  SafetyOutlined,
  SearchOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useAuth } from "../context/AuthContext";
import { fileUrl } from "../api/client";
import { useScreen } from "../hooks/useScreen";
import { useNotifications } from "../context/NotificationsContext";
import Logo from "./Logo";

const { Header } = Layout;

export default function AppLayout() {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { isPhone, isTablet } = useScreen();
  const { unreadCount } = useNotifications();
  // phone: search box is behind an icon
  const [searchOpen, setSearchOpen] = useState(false);
  // The box mirrors ?search= so Back/Forward and Home's "Clear" keep it in sync.
  const [searchParams] = useSearchParams();
  const urlSearch = location.pathname === "/" ? searchParams.get("search") || "" : "";

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPERADMIN";
  function handleLogout() {
    logout();
    navigate("/");
  }

  // Account menu. On phones this is the only route to Admin and Log out.
  const accountItems = [
    { key: "/profile", icon: <UserOutlined />, label: "Profile" },
    { key: "/my-posts", icon: <FileTextOutlined />, label: "My posts" },
    ...(isAdmin ? [{ key: "/admin/users", icon: <SafetyOutlined />, label: "Admin" }] : []),
    { type: "divider" },
    { key: "logout", icon: <LogoutOutlined />, label: "Log out", danger: true },
  ];

  const goToLogin = () => navigate("/login", { state: { from: location.pathname } });

  function runSearch(text) {
    const term = text.trim();
    // keep the tag filter when searching from Home
    const next = new URLSearchParams(location.pathname === "/" ? searchParams : undefined);
    if (term) next.set("search", term);
    else next.delete("search");
    next.delete("page"); // a new search starts at page 1
    const query = next.toString();
    navigate(query ? `/?${query}` : "/");
    setSearchOpen(false);
  }

  const menuItems = [{ key: "/", icon: <HomeOutlined />, label: "Home" }];
  if (user) {
    menuItems.push(
      { key: "/my-posts", icon: <FileTextOutlined />, label: "My posts" },
      {
        key: "/notifications",
        // tablet menu is icons only, so the count goes on the icon
        icon: isTablet ? (
          <Badge count={unreadCount} size="small" offset={[4, -2]}>
            <BellOutlined />
          </Badge>
        ) : (
          <BellOutlined />
        ),
        label: (
          <Flex justify="space-between" align="center">
            Notifications
            <Badge count={unreadCount} overflowCount={99} />
          </Flex>
        ),
      },
      { key: "/profile", icon: <UserOutlined />, label: "Profile" },
      { type: "divider" },
    );
    if (isAdmin) menuItems.push({ key: "/admin/users", icon: <SafetyOutlined />, label: "Admin" });
    menuItems.push({ key: "logout", icon: <LogoutOutlined />, label: "Log out" });
  }

  const searchBox = (
    <Input
      // new key = fresh input, so it picks up the URL value (it's uncontrolled)
      key={urlSearch}
      defaultValue={urlSearch}
      prefix={<SearchOutlined />}
      placeholder="Search posts by title or content"
      allowClear
      onPressEnter={(e) => runSearch(e.target.value)}
      // clearing the box drops the search right away
      onChange={(e) => e.target.value === "" && urlSearch && runSearch("")}
      style={{ background: "#F6F7F5" }}
    />
  );

  return (
    <Layout style={{ minHeight: "100vh" }}>
      {/* ---------- Header ---------- */}
      <Header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          height: "auto",
          lineHeight: "normal",
          padding: isPhone ? "10px 12px" : "12px 24px",
          borderBottom: "1px solid #E4E7E4",
        }}
      >
        <Flex align="center" gap={isPhone ? 8 : 20} style={{ maxWidth: 1320, margin: "0 auto" }}>
          <NavLink to="/" aria-label="AskHive home" style={{ flexShrink: 0 }}>
            <Logo />
          </NavLink>

          {!isPhone && <div style={{ flex: 1, maxWidth: 560 }}>{searchBox}</div>}

          <Flex align="center" gap={10} style={{ marginLeft: "auto" }}>
            {isPhone && (
              <Button icon={<SearchOutlined />} aria-label="Search" onClick={() => setSearchOpen(!searchOpen)} />
            )}
            {loading ? (
              <Spin size="small" />
            ) : user ? (
              <>
                {!isPhone && (
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate("/posts/new")}>
                    Ask question
                  </Button>
                )}
                {/* Badge hides itself at 0 */}
                <Badge count={unreadCount} size="small" overflowCount={99}>
                  <Button
                    icon={<BellOutlined />}
                    aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
                    onClick={() => navigate("/notifications")}
                  />
                </Badge>
                {/* account pill; name only on laptop */}
                <Dropdown
                  trigger={["click"]}
                  placement="bottomRight"
                  menu={{ items: accountItems, onClick: ({ key }) => (key === "logout" ? handleLogout() : navigate(key)) }}
                >
                  <button
                    type="button"
                    aria-label="Your account"
                    style={{
                      background: "#fff",
                      cursor: "pointer",
                      font: "inherit",
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      height: 40,
                      padding: isPhone ? 3 : "0 10px 0 4px",
                      border: "1px solid #E4E7E4",
                      borderRadius: 999,
                      color: "#18201D",
                    }}
                  >
                    <Avatar
                      size={32}
                      src={user.avatarUrl ? fileUrl(user.avatarUrl) : undefined}
                      style={{ background: "#FEF3C7", color: "#92400E", fontSize: 12, fontWeight: 600, flexShrink: 0 }}
                    >
                      {user.username[0].toUpperCase()}
                    </Avatar>
                    {!isPhone && !isTablet && <span style={{ fontWeight: 600 }}>{user.username}</span>}
                    {!isPhone && <DownOutlined style={{ fontSize: 11, color: "#5B6661" }} />}
                  </button>
                </Dropdown>
              </>
            ) : (
              <>
                <Button onClick={goToLogin}>Sign in</Button>
                {!isPhone && (
                  <Button type="primary" onClick={() => navigate("/register")}>
                    Sign up
                  </Button>
                )}
              </>
            )}
          </Flex>
        </Flex>
        {/* phone: search opens as a row under the header */}
        {isPhone && searchOpen && <div style={{ paddingTop: 10 }}>{searchBox}</div>}
      </Header>

      {/* ---------- Body: left menu + page ---------- */}
      <Flex
        gap={isPhone ? 16 : 24}
        align="flex-start"
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 1320,
          margin: "0 auto",
          padding: isPhone ? "16px 12px 24px" : 24,
        }}
      >
        {/* laptop: full menu, tablet: icons only, phone: bottom bar instead */}
        {!isPhone && (
          <nav style={{ width: isTablet ? 56 : 220, flexShrink: 0, position: "sticky", top: 88 }}>
            <Menu
              className="side-menu"
              mode="inline"
              inlineCollapsed={isTablet}
              items={menuItems}
              selectedKeys={[location.pathname]}
              onClick={({ key }) => (key === "logout" ? handleLogout() : navigate(key))}
              style={{ background: "transparent", borderInlineEnd: "none" }}
            />
          </nav>
        )}
        <main style={{ flex: 1, minWidth: 0 }}>
          <Outlet />
        </main>
      </Flex>

      {/* ---------- Phone bottom tab bar ---------- */}
      {isPhone && (
        <nav
          aria-label="Mobile navigation"
          style={{
            position: "sticky",
            bottom: 0,
            zIndex: 10,
            background: "#fff",
            borderTop: "1px solid #E4E7E4",
            padding: "6px 8px 10px",
            display: "flex",
            justifyContent: "space-around",
            alignItems: "center",
          }}
        >
          <NavLink to="/" end className={({ isActive }) => (isActive ? "tab-link active" : "tab-link")}>
            <HomeOutlined />
            Home
          </NavLink>
          <NavLink to="/notifications" className={({ isActive }) => (isActive ? "tab-link active" : "tab-link")}>
            <Badge count={unreadCount} size="small" offset={[2, 0]}>
              <BellOutlined style={{ color: "inherit" }} />
            </Badge>
            Alerts
          </NavLink>
          <Button
            type="primary"
            icon={<PlusOutlined style={{ fontSize: 22 }} />}
            aria-label="Ask a question"
            onClick={() => navigate("/posts/new")}
            style={{ width: 50, height: 50, borderRadius: 16, boxShadow: "0 6px 16px rgba(15,118,110,.3)" }}
          />
          <NavLink to="/my-posts" className={({ isActive }) => (isActive ? "tab-link active" : "tab-link")}>
            <FileTextOutlined />
            My posts
          </NavLink>
          {user ? (
            <NavLink to="/profile" className={({ isActive }) => (isActive ? "tab-link active" : "tab-link")}>
              <UserOutlined />
              Profile
            </NavLink>
          ) : (
            <a className="tab-link" onClick={goToLogin} role="button">
              <UserOutlined />
              Sign in
            </a>
          )}
        </nav>
      )}
    </Layout>
  );
}
