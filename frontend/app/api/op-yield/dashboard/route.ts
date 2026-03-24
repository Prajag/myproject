import { NextRequest, NextResponse } from "next/server";

import { backendAuthFetch, readBackendJson } from "@/lib/server/django-api";

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams.toString();
  const upstreamPath = search ? `/api/v1/op-yield/dashboard?${search}` : "/api/v1/op-yield/dashboard";
  const upstream = await backendAuthFetch(request, upstreamPath);
  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}
