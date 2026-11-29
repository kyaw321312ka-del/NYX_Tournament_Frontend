import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import { getUnreadNotificationCount } from "../api/notificationsApi";
import { useAuth } from "../../auth/hooks/useAuth";

export default function NotificationBell({ dark = false }) {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [unreadCount, setUnreadCount] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const notificationsPath =
    session?.user?.role?.toLowerCase() === "admin"
      ? "/admin/notifications"
      : "/notifications";

  useEffect(() => {
    let cancelled = false;

    async function refreshUnreadCount() {
      try {
        const count = await getUnreadNotificationCount();
        if (!cancelled) {
          setUnreadCount(count);
          setLoadError(false);
        }
      } catch {
        if (!cancelled) setLoadError(true);
      }
    }

    refreshUnreadCount();
    const intervalId = window.setInterval(refreshUnreadCount, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, []);

  const label = loadError
    ? "Notifications; unread count unavailable"
    : `Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => navigate(notificationsPath)}
      style={{
        position: "relative",
        width: "36px",
        height: "36px",
        display: "grid",
        placeItems: "center",
        borderRadius: "9px",
        border: dark
          ? "1px solid rgba(255,255,255,0.12)"
          : "1px solid #e2e8f0",
        background: dark ? "rgba(255,255,255,0.05)" : "#ffffff",
        color: dark ? "#ffffff" : "#334155",
        cursor: "pointer",
        flexShrink: 0,
      }}
    >
      <NotificationsNoneOutlinedIcon style={{ fontSize: "20px" }} />
      {unreadCount > 0 && (
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            top: "-5px",
            right: "-5px",
            minWidth: "17px",
            height: "17px",
            padding: "0 3px",
            borderRadius: "999px",
            display: "grid",
            placeItems: "center",
            background: "#ef3340",
            color: "#ffffff",
            border: `2px solid ${dark ? "#0f172a" : "#ffffff"}`,
            fontSize: "9px",
            fontWeight: 800,
            boxSizing: "content-box",
          }}
        >
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );
}
