import { NextRequest, NextResponse } from "next/server";

import { backendAuthFetch, readBackendJson } from "@/lib/server/django-api";

function unauthorized() {
  return NextResponse.json({ detail: "Missing access token" }, { status: 401 });
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ username: string }> }) {
  const accessToken = request.cookies.get("access_token")?.value;
  if (!accessToken) {
    return unauthorized();
  }

  const { username } = await context.params;
  const upstream = await backendAuthFetch(request, `/api/v1/auth/users/${encodeURIComponent(username)}`, {
    method: "DELETE",
  });

  if (upstream.status === 204) {
    return new NextResponse(null, { status: 204 });
  }

  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}
