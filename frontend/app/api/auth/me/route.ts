import { NextRequest, NextResponse } from "next/server";

import { backendAuthFetch, readBackendJson } from "@/lib/server/django-api";

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get("access_token")?.value;

  if (!accessToken) {
    return NextResponse.json({ detail: "Missing access token" }, { status: 401 });
  }

  const upstream = await backendAuthFetch(request, "/api/v1/auth/me");
  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}

