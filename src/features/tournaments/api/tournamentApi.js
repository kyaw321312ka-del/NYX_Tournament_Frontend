import { apiRequest } from "../../../core/api/apiClient";

export async function getTournamentCategories({ authenticated = false } = {}) {
  const response = await apiRequest("/auth/categories", { authenticated });

  if (
    response?.success !== true ||
    !Array.isArray(response.data) ||
    response.data.some(
      (category) =>
        category.id == null ||
        typeof category.categoryCode !== "string" ||
        typeof category.name !== "string" ||
        typeof category.pairingType !== "string",
    )
  ) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server returned an invalid category list.",
    );
  }

  return response.data;
}

export async function getDrawConfigurationOptions() {
  const response = await apiRequest("/draw-configurations/options");
  const options = response?.data;
  const hasStringOptions = (values) =>
    Array.isArray(values) &&
    values.length > 0 &&
    values.every((value) => typeof value === "string" && value.trim());

  if (
    response?.success !== true ||
    !hasStringOptions(options?.drawFormats) ||
    !hasStringOptions(options?.seedingMethods) ||
    !options?.defaults ||
    !options.drawFormats.includes(options.defaults.drawFormat) ||
    !options.seedingMethods.includes(options.defaults.seedingMethod) ||
    typeof options.defaults.thirdPlaceMatch !== "boolean"
  ) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server returned invalid draw configuration options.",
    );
  }

  return options;
}

export async function getTournaments({
  page = 1,
  pageSize = 20,
  authenticated = false,
} = {}) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  const response = await apiRequest(`/tournaments?${query}`, {
    authenticated,
  });

  if (response?.success !== true || !Array.isArray(response.data)) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server returned an invalid tournament list.",
    );
  }

  return {
    tournaments: response.data,
    pagination: response.pagination,
  };
}

export async function getAdminTournaments({ page = 1, pageSize = 20 } = {}) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  const response = await apiRequest(`/admin/tournaments?${query}`);

  if (response?.success !== true || !Array.isArray(response.data)) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server returned an invalid admin tournament list.",
    );
  }

  return {
    tournaments: response.data,
    pagination: response.pagination,
  };
}

export async function getTournament(id, { authenticated = false } = {}) {
  const response = await apiRequest(
    `/tournaments/${encodeURIComponent(id)}`,
    { authenticated },
  );

  if (
    response?.success !== true ||
    !response.data ||
    String(response.data.id) !== String(id)
  ) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server returned invalid tournament details.",
    );
  }

  return response.data;
}

export async function getAdminTournament(id) {
  const response = await apiRequest(
    `/admin/tournaments/${encodeURIComponent(id)}`,
  );

  if (
    response?.success !== true ||
    !response.data ||
    String(response.data.id) !== String(id)
  ) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server returned invalid admin tournament details.",
    );
  }

  return response.data;
}

export async function publishTournament(id) {
  const response = await apiRequest(
    `/tournaments/${encodeURIComponent(id)}/publish`,
    { method: "POST" },
  );

  if (response?.success !== true) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server did not confirm tournament publication.",
    );
  }

  return response;
}

export async function unpublishTournament(id) {
  const response = await apiRequest(
    `/tournaments/${encodeURIComponent(id)}/unpublish`,
    { method: "POST" },
  );

  if (response?.success !== true) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server did not confirm tournament unpublishing.",
    );
  }

  return response;
}

export async function createTournament(tournament, banner = null) {
  let body;
  if (banner) {
    body = new FormData();
    body.append("tournament", JSON.stringify(tournament));
    body.append("banner", banner, banner.name);
  } else {
    body = JSON.stringify(tournament);
  }

  const response = await apiRequest("/tournaments", {
    method: "POST",
    body,
  });

  if (response?.success !== true || response.data?.id == null) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server did not return the created tournament ID.",
    );
  }

  return response.data;
}

export async function updateTournament(id, tournament, banner) {
  const formData = new FormData();
  formData.append("tournament", JSON.stringify(tournament));
  if (banner) {
    formData.append("banner", banner, banner.name);
  }

  const response = await apiRequest(
    `/tournaments/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      body: formData,
    },
  );

  if (response?.success !== true || !response.data) {
    throw new Error(
      (typeof response?.message === "string" && response.message) ||
        "The server did not confirm tournament updates.",
    );
  }

  return response.data;
}
