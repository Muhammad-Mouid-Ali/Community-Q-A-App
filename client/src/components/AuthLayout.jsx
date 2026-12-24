import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { Flex, Segmented, Typography } from "antd";
import { ArrowUpOutlined, BellOutlined, LoginOutlined, MessageOutlined, UserOutlined } from "@ant-design/icons";
import { useScreen } from "../hooks/useScreen";
import Logo from "./Logo";

const features = [
  { icon: <MessageOutlined />, title: "Ask and discuss", text: "Post a question in Markdown, with code and a cover photo." },
  { icon: <ArrowUpOutlined />, title: "Vote up the best", text: "Helpful posts and comments rise to the top." },
  { icon: <BellOutlined />, title: "Never miss a reply", text: "Get notified when someone comments or replies." },
];

// Shared frame for /login and /register: teal brand panel + white form side.
// Laptop: side by side. Tablet: brand panel on top, without the feature list. Phone: no brand panel.
export default function AuthLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isPhone, isTablet } = useScreen();

  return (
    <Flex wrap style={{ minHeight: "100vh", background: "#fff" }}>
      {!isPhone && (
        <section
          className="auth-brand"
          style={{
            flex: isTablet ? "1 1 100%" : "1 1 420px",
            padding: isTablet ? 32 : 48,
            color: "#fff",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: isTablet ? 20 : 36,
          }}
        >
          <NavLink to="/" aria-label="AskHive home">
            <Logo size={40} variant="light" />
          </NavLink>
          <Flex vertical gap={18} style={{ maxWidth: 460 }}>
            <Typography.Title
              level={1}
              style={{ margin: 0, color: "#fff", fontFamily: "Space Grotesk", fontSize: isTablet ? 32 : 42, lineHeight: 1.1 }}
            >
              Where the community answers each other.
            </Typography.Title>
            <Typography.Text style={{ color: "#D7EFEA", fontSize: 17, lineHeight: 1.6 }}>
              Ask questions, share what you know and build a knowledge base together.
            </Typography.Text>
          </Flex>
          {!isTablet && (
            <Flex vertical gap={18} style={{ maxWidth: 420 }}>
              {features.map((f) => (
                <Flex key={f.title} gap={14} align="flex-start">
                  <span
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: "#14958B",
                      fontSize: 18,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {f.icon}
                  </span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>{f.title}</div>
                    <div style={{ fontSize: 14, lineHeight: 1.5, color: "#D7EFEA" }}>{f.text}</div>
                  </div>
                </Flex>
              ))}
            </Flex>
          )}
        </section>
      )}

      <Flex
        justify="center"
        align="center"
        style={{ flex: "1 1 360px", padding: isPhone ? "32px 16px" : "48px 24px" }}
      >
        <Flex vertical gap={22} style={{ width: "100%", maxWidth: 400 }}>
          {isPhone && (
            <NavLink to="/" aria-label="AskHive home" style={{ alignSelf: "center" }}>
              <Logo size={40} />
            </NavLink>
          )}
          {/* Tabs switch between the two pages and keep "where to go back to" (state.from). */}
          <Segmented
            block
            size="large"
            value={location.pathname === "/register" ? "/register" : "/login"}
            onChange={(path) => navigate(path, { state: location.state, replace: true })}
            options={[
              { value: "/login", label: "Sign in", icon: <LoginOutlined /> },
              { value: "/register", label: "Create account", icon: <UserOutlined /> },
            ]}
          />
          <Outlet />
        </Flex>
      </Flex>
    </Flex>
  );
}
