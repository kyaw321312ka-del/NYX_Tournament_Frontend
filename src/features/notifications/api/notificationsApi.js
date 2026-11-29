import { apiRequest } from "../../../core/api/apiClient";

function getErrorMessage(response, fallback) {
  return (
    (typeof response?.message === "string" && response.message) ||
    fallback
  );
}

export async function getNotifications({
  page = 1,
  pageSize = 20,
  unreadOnly = false,
} = {}) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  if (unreadOnly) query.set("unreadOnly", "true");

  const response = await apiRequest(`/notifications?${query}`);
  if (response?.success !== true || !Array.isArray(response.data)) {
    throw new Error(
      getErrorMessage(response, "The server returned an invalid notifications list."),
    );
  }

  return {
    notifications: response.data,
    pagination: response.pagination || {
      page,
      pageSize,
      total: response.data.length,
      pageCount: 1,
    },
  };
}

export async function getUnreadNotificationCount() {
  const response = await apiRequest("/notifications/unread-count");
  const unreadCount = response?.data?.unreadCount;
  if (
    response?.success !== true ||
    !Number.isInteger(unreadCount) ||
    unreadCount < 0
  ) {
    throw new Error(
      getErrorMessage(response, "The server returned an invalid unread notification count."),
    );
  }
  return unreadCount;
}

export async function markNotificationRead(notificationId) {
  const response = await apiRequest(
    `/notifications/${encodeURIComponent(notificationId)}/read`,
    { method: "PATCH" },
  );
  if (response?.success !== true || !response.data) {
    throw new Error(
      getErrorMessage(response, "The server did not mark the notification as read."),
    );
  }
  return response.data;
}

export async function markAllNotificationsRead() {
  const response = await apiRequest("/notifications/read-all", {
    method: "PATCH",
  });
  if (
    response?.success !== true ||
    !Number.isInteger(response.data?.updatedCount)
  ) {
    throw new Error(
      getErrorMessage(response, "The server did not mark notifications as read."),
    );
  }
  return response.data.updatedCount;
}

export async function deleteNotification(notificationId) {
  await apiRequest(`/notifications/${encodeURIComponent(notificationId)}`, {
    method: "DELETE",
  });
}
