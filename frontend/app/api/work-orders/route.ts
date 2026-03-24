import { NextRequest, NextResponse } from "next/server";

import { backendAuthFetch, readBackendJson } from "@/lib/server/django-api";

function unauthorized() {
  return NextResponse.json({ detail: "Missing access token" }, { status: 401 });
}

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get("access_token")?.value;
  if (!accessToken) {
    return unauthorized();
  }

  const queryString = request.nextUrl.searchParams.toString();
  const upstreamPath = queryString ? `/api/v1/work-orders?${queryString}` : "/api/v1/work-orders";
  const upstream = await backendAuthFetch(request, upstreamPath);
  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}

export async function POST(request: NextRequest) {
  const accessToken = request.cookies.get("access_token")?.value;
  if (!accessToken) {
    return unauthorized();
  }

  const payload = await request.json();
  const upstream = await backendAuthFetch(request, "/api/v1/work-orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}