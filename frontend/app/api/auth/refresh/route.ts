import { NextRequest, NextResponse } from "next/server";

import { backendFetch, readBackendJson } from "@/lib/server/django-api";

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get("refresh_token")?.value;
  if (!refreshToken) {
    return NextResponse.json({ detail: "Missing refresh token" }, { status: 401 });
  }

  const upstream = await backendFetch("/api/token/refresh/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: refreshToken }),
  });

  const body = (await readBackendJson(upstream)) as Record<string, unknown> | null;

  if (!upstream.ok) {
    const failed = NextResponse.json(body ?? { detail: "Refresh failed" }, { status: upstream.status });
    failed.cookies.delete("access_token");
    failed.cookies.delete("refresh_token");
    return failed;
  }

  const response = NextResponse.json(body ?? { detail: "Refreshed" }, { status: 200 });
  const secure = process.env.NODE_ENV === "production";

  response.cookies.set("access_token", typeof body?.access === "string" ? body.access : "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });

  return response;
}
