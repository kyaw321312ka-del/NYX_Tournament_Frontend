import {
  clearSession,
  getAccessToken,
  SESSION_EXPIRED_EVENT,
} from "../../features/auth/utils/session";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");
const NETWORK_ERROR_MESSAGE =
  "We couldn't reach the NYX service. Check your internet connection and try again.";
const TIMEOUT_ERROR_MESSAGE =
  "The NYX service took too long to respond. Please try again.";
const INVALID_RESPONSE_MESSAGE =
  "The NYX service returned an unexpected response. Please try again in a moment.";

function createApiError(message, { code = "REQUEST_FAILED", status, cause } = {}) {
  const error = new Error(message);
  error.name = "ApiError";
  error.code = code;
  if (status !== undefined) error.status = status;
  if (cause !== undefined) error.cause = cause;
  return error;
}

function toRequestError(error) {
  if (error?.name === "AbortError") {
    return createApiError(TIMEOUT_ERROR_MESSAGE, {
      code: "REQUEST_TIMEOUT",
      cause: error,
    });
  }
  return createApiError(NETWORK_ERROR_MESSAGE, {
    code: "NETWORK_ERROR",
    cause: error,
  });
}

function getHttpErrorMessage(status) {
  if (status >= 500) {
    return "The NYX service is having trouble right now. Please try again in a moment.";
  }
  if (status === 404) {
    return "We couldn't find the information you were looking for.";
  }
  if (status === 429) {
    return "There have been too many requests. Please wait a moment and try again.";
  }
  return "Something went wrong while loading this information. Please try again.";
}

export function resolveApiAssetUrl(assetPath) {
  if (!assetPath) {
    return "";
  }
  if (/^https?:\/\//i.test(assetPath) || !API_BASE_URL) {
    return assetPath;
  }
  return new URL(assetPath, `${API_BASE_URL}/`).toString();
}

export async function apiAssetRequest(assetPath) {
  if (!API_BASE_URL) {
    throw new Error("Set VITE_API_BASE_URL in the build environment.");
  }
  if (!assetPath) {
    throw new Error("An asset path is required.");
  }

  const headers = new Headers();
  const token = getAccessToken();
  if (!token) {
    throw new Error("Sign in to load this protected asset.");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const assetUrl = new URL(
    resolveApiAssetUrl(assetPath),
    window.location.origin,
  );
  const apiOrigin = new URL(API_BASE_URL, window.location.origin).origin;
  if (assetUrl.origin !== apiOrigin) {
    throw new Error("Protected asset URL must use the API host.");
  }

  let response;
  try {
    response = await fetch(assetUrl, { headers });
  } catch (error) {
    throw toRequestError(error);
  }
  if (response.status === 401) {
    clearSession();
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }
  if (!response.ok) {
    throw new Error(`Unable to load protected asset (${response.status}).`);
  }

  return response.blob();
}

export async function apiRequest(
  path,
  { authenticated = true, headers: requestHeaders, ...options } = {},
) {
  if (!API_BASE_URL) {
    throw createApiError(
      "The NYX service isn't available right now. Please try again shortly.",
      { code: "CONFIGURATION_ERROR" },
    );
  }

  const headers = new Headers(requestHeaders);
  const isFormData = options.body instanceof FormData;
  if (options.body && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const token = authenticated ? getAccessToken() : null;
  if (authenticated && !token) {
    throw new Error("Admin authentication is required. Sign in again.");
  }
  if (authenticated && token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/${path.replace(/^\/+/, "")}`, {
      ...options,
      headers,
    });
  } catch (error) {
    throw toRequestError(error);
  }

  if (response.status === 401) {
    clearSession();
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }

  let responseText;
  try {
    responseText = await response.text();
  } catch (error) {
    throw toRequestError(error);
  }

  let data = null;
  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch (error) {
      if (!response.ok) {
        throw createApiError(getHttpErrorMessage(response.status), {
          code: "HTTP_ERROR",
          status: response.status,
          cause: error,
        });
      }
      throw createApiError(INVALID_RESPONSE_MESSAGE, {
        code: "INVALID_RESPONSE",
        status: response.status,
        cause: error,
      });
    }
  }

  if (!response.ok) {
    const serverMessage =
      (typeof data?.message === "string" && data.message) ||
      (typeof data?.error === "string" && data.error);
    const isTechnicalNetworkMessage =
      typeof serverMessage === "string" &&
      /failed to fetch|networkerror|load failed|fetch failed/i.test(
        serverMessage,
      );
    const message =
      !isTechnicalNetworkMessage && serverMessage
        ? serverMessage
        : getHttpErrorMessage(response.status);
    throw createApiError(message, {
      code: "HTTP_ERROR",
      status: response.status,
    });
  }

  return data;
}
