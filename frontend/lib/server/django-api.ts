import type { NextRequest } from "next/server";

const DJANGO_API_BASE_URL = process.env.DJANGO_API_BASE_URL ?? process.env.FASTAPI_BASE_URL ?? "http://127.0.0.1:8000";

export function getBackendBaseUrl() {
  return DJANGO_API_BASE_URL.replace(/\/$/, "");
}

export function joinBackendUrl(path: string) {
  return `${getBackendBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function backendFetch(path: string, init: RequestInit = {}) {
  return fetch(joinBackendUrl(path), {
    cache: "no-store",
    ...init,
  });
}

export async function backendAuthFetch(request: NextRequest, path: string, init: RequestInit = {}) {
  const accessToken = request.cookies.get("access_token")?.value;
  const headers = new Headers(init.headers);

  if (accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  return backendFetch(path, {
    ...init,
    headers,
  });
}

export async function readBackendJson(response: Response) {
  if (response.status === 204) {
    return null;
  }

  return response.json().catch(() => ({ detail: "Upstream response was not JSON" }));
}
