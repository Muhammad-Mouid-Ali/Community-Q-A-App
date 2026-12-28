import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { App } from "antd";
import api, { SESSION_EXPIRED_EVENT, TOKEN_KEY } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { message } = App.useApp();
  const [user, setUser] = useState(null);
  const userRef = useRef(user); // the latest user, readable inside event listeners
  useEffect(() => {
    userRef.current = user; // refs are updated after rendering, not during it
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

  // Reloads the logged-in user from the server, e.g. after an admin changed your role.
  const refreshUser = useCallback(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return Promise.resolve();
    return api
      .get("/api/auth/me")
      .then((res) => setUser(res.data.user))
      .catch(() => {}); // a 401 is handled by the session-expired listener below
  }, []);

  // On page load: restore the session from the saved token.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api
      .get("/api/auth/me")
      .then((res) => setUser(res.data.user))
      .catch((err) => {
        // Only a 401 means the token is bad. If the server is just unreachable,
        // keep the token: a reload once the server is back signs you in again.
        if (err.response?.status === 401) logout();
      })
      .finally(() => setLoading(false));
  }, []);

  // Any request that comes back 401 with our token: sign out and say why.
  // Protected pages then send you to the login page by themselves (ProtectedRoute).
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
    setUser, // lets the Profile page show a new username or avatar everywhere at once
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
