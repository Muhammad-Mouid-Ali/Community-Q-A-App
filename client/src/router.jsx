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
      {
        element: <ProtectedRoute />,
        children: [{ path: "posts/new", element: <AskPage /> }],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
