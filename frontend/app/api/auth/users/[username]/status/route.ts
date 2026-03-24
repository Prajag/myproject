import { NextRequest, NextResponse } from "next/server";

import { backendAuthFetch, readBackendJson } from "@/lib/server/django-api";

function unauthorized() {
  return NextResponse.json({ detail: "Missing access token" }, { status: 401 });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ username: string }> }) {
  const accessToken = request.cookies.get("access_token")?.value;
  if (!accessToken) {
    return unauthorized();
  }

  const { username } = await context.params;
  const payload = await request.json();

  const upstream = await backendAuthFetch(request, `/api/v1/auth/users/${encodeURIComponent(username)}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}
