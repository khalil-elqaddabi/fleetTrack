const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function apiRequest(endpoint, options = {}) {
  const { token, headers = {}, ...fetchOptions } = options;
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...fetchOptions,
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
        ...headers,
      },
    });
  } catch (cause) {
    if (cause?.name === "AbortError") throw cause;
    const error = new Error(cause?.message || "Network request failed");
    Object.assign(error, { status: null, data: null, fieldErrors: null, retryAfter: null, requestId: null, cause });
    throw error;
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.message || data?.error || `HTTP Error ${response.status}`);
    error.status = response.status;
    error.data = data;
    error.fieldErrors = data?.errors || data?.fieldErrors || data?.details || null;
    error.retryAfter = response.headers.get("Retry-After");
    error.requestId = response.headers.get("x-request-id") || response.headers.get("request-id");
    throw error;
  }
  return data;
}
