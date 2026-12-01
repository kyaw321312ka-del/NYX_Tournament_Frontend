import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationRead,
} from "../api/notificationsApi";
import { getNotificationDestination } from "../utils/notificationNavigation";
import {
  NOTIFICATIONS_UPDATED_EVENT,
  notifyNotificationsUpdated,
} from "../utils/notificationsEvents";
import { useAuth } from "../../auth/hooks/useAuth";

function formatCreatedAt(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString();
}

export default function NotificationBell({ dark = false }) {
  const navigate = useNavigate();
  const { session } = useAuth();
  const containerRef = useRef(null);
  const [unreadCount, setUnreadCount] = useState(null);
  const [countError, setCountError] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [latestNotifications, setLatestNotifications] = useState([]);
  const [isLoadingLatest, setIsLoadingLatest] = useState(false);
  const [latestError, setLatestError] = useState("");
  const [openingId, setOpeningId] = useState(null);
  const role = session?.user?.role?.toLowerCase();
  const notificationsPath =
    role === "admin" ? "/admin/notifications" : "/notifications";

  useEffect(() => {
    let cancelled = false;
    if (!session?.token) return undefined;

    async function refreshUnreadCount() {
      try {
        const count = await getUnreadNotificationCount();
        if (!cancelled) {
          setUnreadCount(count);
          setCountError("");
        }
      } catch (error) {
        if (!cancelled) {
          setCountError(
            error instanceof Error
              ? error.message
              : "Unable to load unread notification count.",
          );
        }
      }
    }

    refreshUnreadCount();
    const intervalId = window.setInterval(refreshUnreadCount, 60_000);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, refreshUnreadCount);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener(
        NOTIFICATIONS_UPDATED_EVENT,
        refreshUnreadCount,
      );
    };
  }, [session?.token]);

  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;

    async function loadLatest() {
      setIsLoadingLatest(true);
      setLatestError("");
      try {
        const result = await getNotifications({ page: 1, pageSize: 5 });
        if (!cancelled) setLatestNotifications(result.notifications);
      } catch (error) {
        if (!cancelled) {
          setLatestError(
            error instanceof Error
              ? error.message
              : "Unable to load recent notifications.",
          );
        }
      } finally {
        if (!cancelled) setIsLoadingLatest(false);
      }
    }

    loadLatest();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function handleOutsideClick(event) {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    }
    function handleEscape(event) {
      if (event.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const handleNotificationClick = async (notification) => {
    setOpeningId(String(notification.id));
    setLatestError("");
    try {
      if (!notification.isRead) {
        await markNotificationRead(notification.id);
        notifyNotificationsUpdated();
        setLatestNotifications((items) =>
          items.map((item) =>
            item.id === notification.id ? { ...item, isRead: true } : item,
          ),
        );
        setUnreadCount((count) =>
          typeof count === "number" ? Math.max(0, count - 1) : count,
        );
      }
      const destination = getNotificationDestination(notification, role);
      setIsOpen(false);
      if (destination) navigate(destination);
    } catch (error) {
      setLatestError(
        error instanceof Error
          ? error.message
          : "Unable to open this notification.",
      );
    } finally {
      setOpeningId(null);
    }
  };

  if (!session?.token) return null;

  const label = countError
    ? "Notifications; unread count unavailable"
    : `Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`;

  return (
    <div ref={containerRef} style={{ position: "relative", flexShrink: 0 }}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title={label}
        onClick={() => setIsOpen((open) => !open)}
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

      {isOpen && (
        <section
          role="dialog"
          aria-label="Recent notifications"
          style={{
            position: "absolute",
            zIndex: 1500,
            top: "calc(100% + 10px)",
            right: 0,
            width: "min(360px, calc(100vw - 24px))",
            overflow: "hidden",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            background: "#ffffff",
            color: "#0f172a",
            boxShadow: "0 14px 36px rgba(15, 23, 42, 0.18)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              padding: "13px 14px",
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            <strong style={{ fontSize: "13px" }}>Notifications</strong>
            <span style={{ color: "#64748b", fontSize: "11px" }}>
              {typeof unreadCount === "number" ? `${unreadCount} unread` : ""}
            </span>
          </div>
          {countError && (
            <p role="alert" style={{ margin: 0, padding: "10px 14px", color: "#b91c1c", fontSize: "11px" }}>
              {countError}
            </p>
          )}
          {latestError && (
            <p role="alert" style={{ margin: 0, padding: "10px 14px", color: "#b91c1c", fontSize: "11px" }}>
              {latestError}
            </p>
          )}
          {isLoadingLatest ? (
            <p role="status" style={{ margin: 0, padding: "18px 14px", color: "#64748b", fontSize: "12px" }}>
              Loading recent notifications…
            </p>
          ) : latestNotifications.length === 0 && !latestError ? (
            <p role="status" style={{ margin: 0, padding: "18px 14px", color: "#64748b", fontSize: "12px" }}>
              No notifications yet.
            </p>
          ) : (
            <ul style={{ maxHeight: "360px", overflowY: "auto", listStyle: "none", padding: 0, margin: 0 }}>
              {latestNotifications.map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => handleNotificationClick(notification)}
                    disabled={openingId !== null}
                    style={{
                      width: "100%",
                      padding: "11px 14px",
                      border: 0,
                      borderBottom: "1px solid #f1f5f9",
                      background: notification.isRead ? "#fff" : "#fffafb",
                      color: "#0f172a",
                      textAlign: "left",
                      cursor: openingId === String(notification.id) ? "wait" : "pointer",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                      {!notification.isRead && (
                        <span
                          aria-label="Unread"
                          style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#e11d48", flexShrink: 0 }}
                        />
                      )}
                      <strong style={{ overflow: "hidden", fontSize: "12px", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {notification.title}
                      </strong>
                    </span>
                    <span style={{ display: "block", marginTop: "4px", color: "#475569", fontSize: "11px", lineHeight: 1.4 }}>
                      {notification.message}
                    </span>
                    <time
                      dateTime={notification.createdAt}
                      style={{ display: "block", marginTop: "5px", color: "#94a3b8", fontSize: "10px" }}
                    >
                      {formatCreatedAt(notification.createdAt)}
                    </time>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              navigate(notificationsPath);
            }}
            style={{
              width: "100%",
              padding: "11px",
              border: 0,
              background: "#f8fafc",
              color: "#9f1239",
              fontSize: "12px",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            View all notifications
          </button>
        </section>
      )}
    </div>
  );
}
