import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import api from "../api/client";
import { useAuth } from "./AuthContext";

// Unread notification count, shared by the bell, menus and the Notifications page.
const NotificationsContext = createContext(null);

const POLL_MS = 30000;

export function NotificationsProvider({ children }) {
  const { user, refreshUser } = useAuth();
  const userId = user?.id; // restart polling only when the user changes
  const [unreadCount, setUnreadCount] = useState(0);
  const lastCount = useRef(0);

  const refreshUnread = useCallback(() => {
    if (!userId) return;
    api
      .get("/api/notifications/unread-count")
      .then((res) => {
        const count = res.data.unreadCount;
        // could be a role change notification, so refresh the user too
        if (count > lastCount.current) refreshUser();
        lastCount.current = count;
        setUnreadCount(count);
      })
      .catch(() => {}); // keep the old count if the request fails
  }, [userId, refreshUser]);

  useEffect(() => {
    if (!userId) {
      lastCount.current = 0;
      return;
    }
    refreshUnread();

    // no websockets, so poll, and also check when the tab gets focus again
    const timer = setInterval(refreshUnread, POLL_MS);
    window.addEventListener("focus", refreshUnread);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refreshUnread);
    };
  }, [userId, refreshUnread]);

  return (
    // always 0 when logged out
    <NotificationsContext.Provider value={{ unreadCount: userId ? unreadCount : 0, setUnreadCount, refreshUnread }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationsContext);
}
