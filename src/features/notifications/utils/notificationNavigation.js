export function getNotificationDestination(notification, role) {
  const isAdmin = String(role || "").toLowerCase() === "admin";
  const type = String(
    notification?.relatedEntityType || notification?.type || "",
  )
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
  const entityId = notification?.relatedEntityId;
  const hasEntityId =
    entityId != null && String(entityId).trim() !== "";

  if (type === "TOURNAMENT" && hasEntityId) {
    return isAdmin
      ? `/admin/tournament/${encodeURIComponent(entityId)}`
      : `/tournament-details/${encodeURIComponent(entityId)}`;
  }

  if (
    ["PAYMENT", "TOURNAMENT_PAYMENT", "REGISTRATION", "TOURNAMENT_REGISTRATION"].includes(
      type,
    )
  ) {
    return isAdmin ? "/admin/enrollments" : "/profile#payment-history";
  }

  if (["MATCH", "TOURNAMENT_MATCH"].includes(type)) {
    return isAdmin ? "/admin/matches" : "/matches";
  }

  return null;
}
