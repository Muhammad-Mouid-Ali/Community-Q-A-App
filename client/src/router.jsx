import { createBrowserRouter } from "react-router";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import AppLayout from "./components/AppLayout";
import AuthLayout from "./components/AuthLayout";
import RegisterPage from "./pages/RegisterPage";
import GuestRoute from "./components/GuestRoute";
import ProtectedRoute from "./components/ProtectedRoute";
import AskPage from "./pages/AskPage";
import PostPage from "./pages/PostPage";
import EditPostPage from "./pages/EditPostPage";
import NotificationsPage from "./pages/NotificationsPage";
import ProfilePage from "./pages/ProfilePage";
import MyPostsPage from "./pages/MyPostsPage";
import AdminRoute from "./components/AdminRoute";
import AdminUsersPage from "./pages/AdminUsersPage";

export const router = createBrowserRouter([
  // Sign in / Create account have their own full-screen layout (no header or menu).
  {
    element: <GuestRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: "/login", element: <LoginPage /> },
          { path: "/register", element: <RegisterPage /> },
        ],
      },
    ],
  },
  // Every other page uses the app layout: header, left menu, phone tab bar.
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      // :id is a URL parameter: /posts/7 gives id = "7". The exact "posts/new" below still wins for /posts/new.
      { path: "posts/:id", element: <PostPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "posts/new", element: <AskPage /> },
          { path: "posts/:id/edit", element: <EditPostPage /> },
          { path: "notifications", element: <NotificationsPage /> },
          { path: "profile", element: <ProfilePage /> },
          { path: "my-posts", element: <MyPostsPage /> },
          // Admin pages: logged in (ProtectedRoute) AND admin or superadmin (AdminRoute).
          {
            element: <AdminRoute />,
            children: [{ path: "admin/users", element: <AdminUsersPage /> }],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
