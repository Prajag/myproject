export type ApiClientOptions = RequestInit & {
  json?: unknown;
};

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(baseUrl: string) {
  if (!refreshPromise) {
    refreshPromise = fetch(`${baseUrl}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

function shouldTryRefresh(path: string) {
  return !path.startsWith("/api/auth/login") && !path.startsWith("/api/auth/logout") && !path.startsWith("/api/auth/refresh");
}

export async function apiClient<T>(path: string, options: ApiClientOptions = {}, allowRetry = true): Promise<T> {
  const baseUrl = process.env.NEXT_PUBLIC_BFF_BASE_URL ?? "";
  const { json, headers, ...rest } = options;

  const requestHeaders = new Headers(headers);
  if (json !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...rest,
    headers: requestHeaders,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    credentials: "include",
  });

  if (response.status === 401 && allowRetry && shouldTryRefresh(path)) {
    const refreshed = await refreshAccessToken(baseUrl);
    if (refreshed) {
      return apiClient<T>(path, options, false);
    }
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ detail: "Request failed" }));
    const detail = typeof errorBody.detail === "string" ? errorBody.detail : "Request failed";
    throw new Error(detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
