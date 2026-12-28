import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../api/client";
import { useAuth } from "./AuthContext";

// Shares one number, "how many unread notifications do I have", with every component
// (header bell, left menu, phone tab bar, and the Notifications page in Step 2).
const NotificationsContext = createContext(null);

const POLL_MS = 30000; // ask the server again every 30 seconds

export function NotificationsProvider({ children }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  // useCallback keeps the same function between renders, so effects that use it
  // don't restart on every render.
  const refreshUnread = useCallback(() => {
    if (!user) return;
    api
      .get("/api/notifications/unread-count")
      .then((res) => setUnreadCount(res.data.unreadCount))
      .catch(() => {}); // keep the last number if the server is briefly unreachable
  }, [user]);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0); // logged out: no badge
      return;
    }
    refreshUnread(); // straight away after login / page load

    // There are no push messages from the server, so we "poll": ask again every 30 s...
    const timer = setInterval(refreshUnread, POLL_MS);
    // ...and also when you come back to this browser tab.
    window.addEventListener("focus", refreshUnread);

    // Cleanup: stop the timer and the listener on logout or when the app closes.
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refreshUnread);
    };
  }, [user, refreshUnread]);

  return (
    <NotificationsContext.Provider value={{ unreadCount, setUnreadCount, refreshUnread }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationsContext);
}
