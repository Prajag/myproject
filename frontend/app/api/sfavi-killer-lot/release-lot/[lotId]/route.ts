import { NextRequest, NextResponse } from "next/server";

import { backendAuthFetch, readBackendJson } from "@/lib/server/django-api";

function unauthorized() {
  return NextResponse.json({ detail: "Missing access token" }, { status: 401 });
}

export async function GET(request: NextRequest, context: { params: Promise<{ lotId: string }> }) {
  const accessToken = request.cookies.get("access_token")?.value;
  if (!accessToken) {
    return unauthorized();
  }

  const { lotId } = await context.params;
  const queryString = request.nextUrl.searchParams.toString();
  const upstreamPath = queryString
    ? `/api/v1/sfavi-killer-lot/release-lot/${encodeURIComponent(lotId)}?${queryString}`
    : `/api/v1/sfavi-killer-lot/release-lot/${encodeURIComponent(lotId)}`;
  const upstream = await backendAuthFetch(request, upstreamPath);
  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}
