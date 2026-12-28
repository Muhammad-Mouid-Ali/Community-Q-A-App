import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import api from "../api/client";
import { useAuth } from "./AuthContext";

// Shares one number, "how many unread notifications do I have", with every component
// (header bell, left menu, phone tab bar, and the Notifications page in Step 2).
const NotificationsContext = createContext(null);

const POLL_MS = 30000; // ask the server again every 30 seconds

export function NotificationsProvider({ children }) {
  const { user, refreshUser } = useAuth();
  const userId = user?.id; // only restart polling when a different person logs in
  const [unreadCount, setUnreadCount] = useState(0);
  const lastCount = useRef(0);

  // useCallback keeps the same function between renders, so effects that use it
  // don't restart on every render.
  const refreshUnread = useCallback(() => {
    if (!userId) return;
    api
      .get("/api/notifications/unread-count")
      .then((res) => {
        const count = res.data.unreadCount;
        // Something new arrived. It might be a role change, so reload who we are:
        // a new admin gets the Admin menu without refreshing the page.
        if (count > lastCount.current) refreshUser();
        lastCount.current = count;
        setUnreadCount(count);
      })
      .catch(() => {}); // keep the last number if the server is briefly unreachable
  }, [userId, refreshUser]);

  useEffect(() => {
    if (!userId) {
      lastCount.current = 0; // logged out (the badge shows 0, see the value below)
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
  }, [userId, refreshUnread]);

  return (
    // Logged out: always 0, so no badge, whatever the last count was.
    <NotificationsContext.Provider value={{ unreadCount: userId ? unreadCount : 0, setUnreadCount, refreshUnread }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationsContext);
}
