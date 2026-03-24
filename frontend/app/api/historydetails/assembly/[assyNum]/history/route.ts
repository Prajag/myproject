import { NextRequest, NextResponse } from "next/server";

import { backendAuthFetch, readBackendJson } from "@/lib/server/django-api";

function unauthorized() {
  return NextResponse.json({ detail: "Missing access token" }, { status: 401 });
}

export async function GET(request: NextRequest, context: { params: Promise<{ assyNum: string }> }) {
  const accessToken = request.cookies.get("access_token")?.value;
  if (!accessToken) {
    return unauthorized();
  }

  const { assyNum } = await context.params;
  const upstream = await backendAuthFetch(request, `/api/v1/historydetails/assembly/${encodeURIComponent(assyNum)}/history`);
  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}
