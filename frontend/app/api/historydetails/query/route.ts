import { NextRequest, NextResponse } from "next/server";

import { backendAuthFetch, readBackendJson } from "@/lib/server/django-api";

function unauthorized() {
  return NextResponse.json({ detail: "Missing access token" }, { status: 401 });
}

export async function POST(request: NextRequest) {
  const accessToken = request.cookies.get("access_token")?.value;
  if (!accessToken) {
    return unauthorized();
  }

  const payload = await request.json();
  const upstream = await backendAuthFetch(request, "/api/v1/historydetails/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}
