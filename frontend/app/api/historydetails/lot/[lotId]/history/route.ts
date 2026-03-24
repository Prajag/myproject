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
  const upstream = await backendAuthFetch(request, `/api/v1/historydetails/lot/${encodeURIComponent(lotId)}/history`);
  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}
