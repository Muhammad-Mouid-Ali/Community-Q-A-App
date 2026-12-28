import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import {
  Alert,
  App,
  Avatar,
  Button,
  Card,
  Empty,
  Flex,
  Input,
  Pagination,
  Popconfirm,
  Segmented,
  Spin,
  Table,
  Tag,
  Typography,
} from "antd";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  CrownOutlined,
  SafetyOutlined,
  SearchOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import api, { errorMessage, fileUrl } from "../api/client";
import { useScreen } from "../hooks/useScreen";
import { useAuth } from "../context/AuthContext";

const PAGE_SIZE = 10;

// Role badge: amber for admin roles, plain for users.
function RoleTag({ role }) {
  if (role === "USER") return <Tag style={{ marginInlineEnd: 0 }}>user</Tag>;
  return (
    <Tag icon={<CrownOutlined />} color="#FEF3C7" style={{ color: "#92400E", marginInlineEnd: 0 }}>
      {role.toLowerCase()}
    </Tag>
  );
}

// Avatar + username + email, used in the table and in the phone cards.
function UserCell({ user }) {
  return (
    <Flex align="center" gap={10} style={{ minWidth: 0 }}>
      <Avatar
        size={36}
        src={user.avatarUrl ? fileUrl(user.avatarUrl) : undefined}
        style={{ flexShrink: 0, background: "#E6F4F1", color: "#115E59", fontWeight: 600 }}
      >
        {user.username[0].toUpperCase()}
      </Avatar>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 600 }}>{user.username}</div>
        <Typography.Text type="secondary" ellipsis style={{ fontSize: 13, display: "block" }}>
          {user.email}
        </Typography.Text>
      </div>
    </Flex>
  );
}

// Promote / Demote button for one user, or nothing when no change is allowed.
// Mirrors the server: only the superadmin changes roles; never their own role or the superadmin's.
function RoleAction({ target, me, busy, onChange }) {
  if (me.role !== "SUPERADMIN" || target.id === me.id || target.role === "SUPERADMIN") {
    return <Typography.Text type="secondary">—</Typography.Text>;
  }
  const promote = target.role === "USER";
  return (
    <Popconfirm
      title={promote ? `Make ${target.username} an admin?` : `Remove admin rights from ${target.username}?`}
      description={
        promote ? "Admins can see all users and delete any comment." : "They become a normal user again."
      }
      okText={promote ? "Promote" : "Demote"}
      okButtonProps={{ danger: !promote }}
      onConfirm={() => onChange(target, promote ? "promote" : "demote")}
    >
      <Button
        size="small"
        icon={promote ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
        danger={!promote}
        loading={busy}
      >
        {promote ? "Make admin" : "Remove admin"}
      </Button>
    </Popconfirm>
  );
}

export default function AdminUsersPage() {
  const { isPhone } = useScreen();
  const { user: me } = useAuth();
  const { message } = App.useApp();
  const [busyId, setBusyId] = useState(null); // which row is saving right now
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") || "";
  const role = searchParams.get("role") || "all";
  const page = Number(searchParams.get("page")) || 1;

  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the spinner again each time a new request starts
    setLoading(true);
    setError(null);
    api
      .get("/api/users", {
        params: { page, limit: PAGE_SIZE, search: search || undefined, role: role === "all" ? undefined : role },
      })
      .then((res) => {
        setUsers(res.data.data);
        setTotal(res.data.total);
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [search, role, page]);

  // Change one URL value and go back to page 1 (same idea as Home's filters).
  function setParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    setSearchParams(next);
  }

  function changePage(p) {
    const next = new URLSearchParams(searchParams);
    if (p === 1) next.delete("page");
    else next.set("page", p);
    setSearchParams(next);
  }

  // PATCH /api/users/:id/promote or /demote, then update just that row.
  async function changeRole(target, action) {
    setBusyId(target.id);
    try {
      const res = await api.patch(`/api/users/${target.id}/${action}`);
      const updated = res.data.user;
      // If a role filter is on and the user no longer matches it, take them off this list.
      if (role !== "all" && updated.role.toLowerCase() !== role) {
        setUsers((prev) => prev.filter((u) => u.id !== updated.id));
        setTotal((t) => t - 1);
      } else {
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      }
      message.success(action === "promote" ? `${updated.username} is now an admin` : `${updated.username} is now a user`);
    } catch (err) {
      message.error(errorMessage(err)); // e.g. 409 if someone else changed it first
    } finally {
      setBusyId(null);
    }
  }

  const showActions = me.role === "SUPERADMIN";

  // Table columns: what to show in each column, and how.
  const columns = [
    { title: "User", key: "user", render: (_, u) => <UserCell user={u} /> },
    { title: "Role", dataIndex: "role", key: "role", width: 140, render: (r) => <RoleTag role={r} /> },
    {
      title: "Joined",
      dataIndex: "createdAt",
      key: "joined",
      width: 160,
      render: (d) => <Typography.Text type="secondary">{dayjs(d).format("D MMM YYYY")}</Typography.Text>,
    },
    // Only the superadmin gets the Actions column.
    ...(showActions
      ? [
          {
            title: "Actions",
            key: "actions",
            width: 170,
            render: (_, u) => <RoleAction target={u} me={me} busy={busyId === u.id} onChange={changeRole} />,
          },
        ]
      : []),
  ];

  return (
    <Flex vertical gap={16}>
      <div>
        <Typography.Title level={1} style={{ margin: 0, fontFamily: "Space Grotesk", fontSize: isPhone ? 22 : 28 }}>
          <SafetyOutlined style={{ color: "#0F766E" }} /> Admin · Users
        </Typography.Title>
        <Typography.Text type="secondary">
          <TeamOutlined /> {total} {total === 1 ? "user" : "users"}
          {search || role !== "all" ? " match these filters" : " in total"}
        </Typography.Text>
      </div>

      {/* Filters: search box + role switch. Both live in the URL. */}
      <Flex wrap gap={12} align="center">
        <Input.Search
          key={search /* resets the box when the URL changes, e.g. on Back */}
          defaultValue={search}
          placeholder="Search by username or email"
          allowClear
          enterButton={<SearchOutlined />}
          onSearch={(v) => setParam("search", v.trim())}
          style={{ width: isPhone ? "100%" : 320 }}
        />
        <Segmented
          value={role}
          onChange={(v) => setParam("role", v === "all" ? "" : v)}
          options={[
            { value: "all", label: "All" },
            { value: "user", label: "Users" },
            { value: "admin", label: "Admins" },
            { value: "superadmin", label: "Superadmin" },
          ]}
          block={isPhone}
          style={isPhone ? { width: "100%" } : undefined}
        />
      </Flex>

      {error ? (
        <Alert type="error" title={error} />
      ) : isPhone ? (
        // Phone: a table doesn't fit, so each user becomes a small card (as in the design).
        loading ? (
          <Flex justify="center" style={{ padding: 48 }}>
            <Spin size="large" />
          </Flex>
        ) : users.length === 0 ? (
          <Card>
            <Empty description="No users found" />
          </Card>
        ) : (
          <Flex vertical gap={10}>
            {users.map((u) => (
              <Card key={u.id} styles={{ body: { padding: 14 } }}>
                <Flex vertical gap={10}>
                  <UserCell user={u} />
                  <Flex justify="space-between" align="center">
                    <RoleTag role={u.role} />
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      Joined {dayjs(u.createdAt).format("D MMM YYYY")}
                    </Typography.Text>
                  </Flex>
                  {showActions && u.id !== me.id && u.role !== "SUPERADMIN" && (
                    <RoleAction target={u} me={me} busy={busyId === u.id} onChange={changeRole} />
                  )}
                </Flex>
              </Card>
            ))}
          </Flex>
        )
      ) : (
        <Card styles={{ body: { padding: 0 } }}>
          <Table
            rowKey="id"
            columns={columns}
            dataSource={users}
            loading={loading}
            pagination={false /* we use our own Pagination below, driven by the URL */}
            locale={{ emptyText: <Empty description="No users found" /> }}
          />
        </Card>
      )}

      {!error && (
        <Pagination
          align="center"
          current={page}
          pageSize={PAGE_SIZE}
          total={total}
          onChange={changePage}
          showSizeChanger={false}
          hideOnSinglePage
          simple={isPhone}
        />
      )}
    </Flex>
  );
}
