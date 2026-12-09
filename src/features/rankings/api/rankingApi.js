import { apiRequest } from "../../../core/api/apiClient";

export async function getOverallLeaderboard({ authenticated = false } = {}) {
  const response = await apiRequest("/ranking-point-leaderboard", {
    authenticated,
  });
  const data = response?.data;
  if (
    response?.success !== true ||
    data?.scope !== "overall" ||
    !Array.isArray(data.entries) ||
    data.entries.some(
      (entry) =>
        entry?.player?.id == null ||
        typeof entry?.player?.name !== "string" ||
        !Number.isInteger(Number(entry?.position)) ||
        !Number.isFinite(Number(entry?.points)) ||
        !Number.isInteger(Number(entry?.awardCount)),
    )
  ) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server returned an invalid overall leaderboard.",
    );
  }

  return data;
}

export async function getCategoryLeaderboard(
  categoryId,
  { authenticated = false } = {},
) {
  if (categoryId == null || String(categoryId).trim() === "") {
    throw new Error("A tournament category is required to load its leaderboard.");
  }

  const response = await apiRequest(
    `/tournament-categories/${encodeURIComponent(categoryId)}/leaderboard`,
    { authenticated },
  );
  const data = response?.data;
  if (
    response?.success !== true ||
    !data ||
    typeof data.available !== "boolean" ||
    !Array.isArray(data.entries) ||
    data.entries.some(
      (entry) =>
        entry?.registrationId == null ||
        entry?.player?.id == null ||
        typeof entry?.player?.name !== "string" ||
        entry?.position == null ||
        typeof entry?.label !== "string" ||
        !Number.isFinite(Number(entry?.points)),
    )
  ) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server returned an invalid category leaderboard.",
    );
  }

  return data;
}
