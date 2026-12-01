import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlineOutlined";
import DoneAllOutlinedIcon from "@mui/icons-material/DoneAllOutlined";
import MarkEmailReadOutlinedIcon from "@mui/icons-material/MarkEmailReadOutlined";
import RefreshOutlinedIcon from "@mui/icons-material/RefreshOutlined";
import {
  deleteNotification,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "../api/notificationsApi";
import { getNotificationDestination } from "../utils/notificationNavigation";
import { notifyNotificationsUpdated } from "../utils/notificationsEvents";
import { useAuth } from "../../auth/hooks/useAuth";

const PAGE_SIZE = 20;
const buttonStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "6px",
  padding: "8px 11px",
  border: "1px solid #cbd5e1",
  borderRadius: "8px",
  background: "#ffffff",
  color: "#334155",
  fontSize: "12px",
  fontWeight: 700,
  cursor: "pointer",
};

function formatCreatedAt(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString();
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyAction, setBusyAction] = useState("");

  const fetchNotifications = useCallback(
    () =>
      Promise.all([
        getNotifications({ page, pageSize: PAGE_SIZE, unreadOnly }),
        getUnreadNotificationCount(),
      ]),
    [page, unreadOnly],
  );

  const applyNotifications = useCallback(([result, unread]) => {
    setNotifications(result.notifications);
    setPageCount(Math.max(1, Number(result.pagination?.pageCount) || 1));
    setUnreadCount(unread);
  }, []);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      applyNotifications(await fetchNotifications());
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Unable to load notifications.",
      );
    } finally {
      setLoading(false);
    }
  }, [applyNotifications, fetchNotifications]);

  useEffect(() => {
    let cancelled = false;
    fetchNotifications()
      .then((result) => {
        if (!cancelled) applyNotifications(result);
      })
      .catch((error) => {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load notifications.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [applyNotifications, fetchNotifications]);

  const runAction = async (actionId, operation) => {
    setBusyAction(String(actionId));
    setActionError("");
    try {
      await operation();
      notifyNotificationsUpdated();
      await loadNotifications();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to update notifications.",
      );
    } finally {
      setBusyAction("");
    }
  };

  const handleFilterChange = (nextUnreadOnly) => {
    setLoading(true);
    setUnreadOnly(nextUnreadOnly);
    setPage(1);
  };

  const handlePageChange = (nextPage) => {
    setLoading(true);
    setPage(nextPage);
  };

  const openNotification = async (notification) => {
    setBusyAction(String(notification.id));
    setActionError("");
    try {
      if (!notification.isRead) {
        await markNotificationRead(notification.id);
        notifyNotificationsUpdated();
        setNotifications((items) =>
          items.map((item) =>
            item.id === notification.id ? { ...item, isRead: true } : item,
          ),
        );
        setUnreadCount((count) => Math.max(0, count - 1));
      }
      const destination = getNotificationDestination(
        notification,
        session?.user?.role,
      );
      if (destination) navigate(destination);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to open this notification.",
      );
    } finally {
      setBusyAction("");
    }
  };

  return (
    <section
      style={{
        maxWidth: "960px",
        margin: "24px auto",
        padding: "0 16px 32px",
        color: "#0f172a",
      }}
    >
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        <div>
          <h1 style={{ margin: "0 0 5px", fontSize: "24px" }}>
            Notifications
          </h1>
          <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>
            {unreadCount} unread notification{unreadCount === 1 ? "" : "s"}
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          <div
            role="group"
            aria-label="Filter notifications"
            style={{ display: "flex", gap: "6px" }}
          >
            {[
              { label: "All", value: false },
              { label: "Unread", value: true },
            ].map((filter) => (
              <button
                key={filter.label}
                type="button"
                onClick={() => handleFilterChange(filter.value)}
                aria-pressed={unreadOnly === filter.value}
                style={{
                  ...buttonStyle,
                  borderColor:
                    unreadOnly === filter.value ? "#be123c" : "#cbd5e1",
                  color: unreadOnly === filter.value ? "#be123c" : "#334155",
                }}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              runAction("read-all", () => markAllNotificationsRead())
            }
            disabled={busyAction !== "" || unreadCount === 0}
            style={buttonStyle}
          >
            <DoneAllOutlinedIcon style={{ fontSize: "16px" }} />
            Mark all read
          </button>
          <button
            type="button"
            onClick={loadNotifications}
            disabled={loading}
            aria-label="Refresh notifications"
            style={buttonStyle}
          >
            <RefreshOutlinedIcon style={{ fontSize: "16px" }} />
            Refresh
          </button>
        </div>
      </header>

      {actionError && (
        <p
          role="alert"
          style={{
            padding: "10px 12px",
            borderRadius: "8px",
            background: "#fef2f2",
            color: "#b91c1c",
            fontSize: "13px",
          }}
        >
          {actionError}
        </p>
      )}

      <div
        style={{
          overflow: "hidden",
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "12px",
        }}
      >
        {loading ? (
          <p role="status" style={{ padding: "24px", color: "#64748b" }}>
            Loading notifications…
          </p>
        ) : loadError ? (
          <div style={{ padding: "24px" }}>
            <p role="alert" style={{ marginTop: 0, color: "#b91c1c" }}>
              Unable to load notifications: {loadError}
            </p>
            <button type="button" onClick={loadNotifications} style={buttonStyle}>
              Try again
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <p role="status" style={{ padding: "24px", color: "#64748b" }}>
            {unreadOnly
              ? "You have no unread notifications."
              : "You have no notifications yet."}
          </p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {notifications.map((notification) => {
              const isBusy = busyAction === String(notification.id);
              return (
                <li
                  key={notification.id}
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: "14px",
                    padding: "16px",
                    borderBottom: "1px solid #e2e8f0",
                    background: notification.isRead ? "#ffffff" : "#fffafb",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => openNotification(notification)}
                    disabled={busyAction !== ""}
                    style={{
                      flex: "1 1 300px",
                      padding: 0,
                      border: 0,
                      background: "transparent",
                      textAlign: "left",
                      color: "inherit",
                      cursor: isBusy ? "wait" : "pointer",
                    }}
                  >
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        marginBottom: "5px",
                      }}
                    >
                      {!notification.isRead && (
                        <span
                          aria-label="Unread"
                          style={{
                            width: "8px",
                            height: "8px",
                            flexShrink: 0,
                            borderRadius: "50%",
                            background: "#e11d48",
                          }}
                        />
                      )}
                      <strong style={{ fontSize: "14px" }}>
                        {notification.title}
                      </strong>
                      {notification.type && (
                        <span
                          style={{
                            padding: "3px 7px",
                            borderRadius: "999px",
                            background: "#f1f5f9",
                            color: "#475569",
                            fontSize: "9px",
                            fontWeight: 800,
                          }}
                        >
                          {notification.type}
                        </span>
                      )}
                    </span>
                    <span
                      style={{
                        display: "block",
                        color: "#475569",
                        fontSize: "13px",
                        lineHeight: 1.5,
                      }}
                    >
                      {notification.message}
                    </span>
                    <time
                      dateTime={notification.createdAt}
                      style={{
                        display: "block",
                        marginTop: "7px",
                        color: "#94a3b8",
                        fontSize: "11px",
                      }}
                    >
                      {formatCreatedAt(notification.createdAt)}
                    </time>
                  </button>
                  <div style={{ display: "flex", gap: "7px" }}>
                    {!notification.isRead && (
                      <button
                        type="button"
                        aria-label={`Mark ${notification.title} as read`}
                        title="Mark as read"
                        disabled={busyAction !== ""}
                        onClick={() =>
                          runAction(notification.id, () =>
                            markNotificationRead(notification.id),
                          )
                        }
                        style={buttonStyle}
                      >
                        <MarkEmailReadOutlinedIcon
                          style={{ fontSize: "16px" }}
                        />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Delete ${notification.title}`}
                      title="Delete notification"
                      disabled={busyAction !== ""}
                      onClick={() =>
                        runAction(notification.id, () =>
                          deleteNotification(notification.id),
                        )
                      }
                      style={{ ...buttonStyle, color: "#b91c1c" }}
                    >
                      <DeleteOutlineIcon style={{ fontSize: "16px" }} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {!loading && !loadError && pageCount > 1 && (
        <nav
          aria-label="Notification pages"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "12px",
            marginTop: "16px",
          }}
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => handlePageChange(page - 1)}
            style={buttonStyle}
          >
            Previous
          </button>
          <span style={{ color: "#64748b", fontSize: "12px" }}>
            Page {page} of {pageCount}
          </span>
          <button
            type="button"
            disabled={page >= pageCount}
            onClick={() => handlePageChange(page + 1)}
            style={buttonStyle}
          >
            Next
          </button>
        </nav>
      )}
    </section>
  );
}
