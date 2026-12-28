import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { App } from "antd";
import api, { SESSION_EXPIRED_EVENT, TOKEN_KEY } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { message } = App.useApp();
  const [user, setUser] = useState(null);
  const userRef = useRef(user); // for the event listener below
  useEffect(() => {
    userRef.current = user;
  }, [user]);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY)),
  );

  async function login(email, password) {
    const res = await api.post("/api/auth/login", { email, password });
    localStorage.setItem(TOKEN_KEY, res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  async function register(username, email, password) {
    await api.post("/api/auth/register", { username, email, password });
    return login(email, password);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }

  // e.g. after a role change
  const refreshUser = useCallback(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return Promise.resolve();
    return api
      .get("/api/auth/me")
      .then((res) => setUser(res.data.user))
      .catch(() => {}); // 401s are handled by the session-expired listener
  }, []);

  // restore the session on page load
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api
      .get("/api/auth/me")
      .then((res) => setUser(res.data.user))
      .catch((err) => {
        // only drop the token on a 401, not when the server is just down
        if (err.response?.status === 401) logout();
      })
      .finally(() => setLoading(false));
  }, []);

  // Token rejected somewhere: sign out. ProtectedRoute handles the redirect.
  useEffect(() => {
    function onExpired() {
      if (userRef.current) message.warning("Your session has expired. Please sign in again.");
      setUser(null);
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [message]);

  const value = {
    user,
    isLoggedIn: user !== null,
    loading,
    login,
    logout,
    register,
    setUser, // Profile page updates the header with this
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
