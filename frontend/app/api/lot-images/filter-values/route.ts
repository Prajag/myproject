import { NextRequest, NextResponse } from "next/server";

import { backendAuthFetch, readBackendJson } from "@/lib/server/django-api";

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams.toString();
  const upstream = await backendAuthFetch(request, search ? `/api/v1/lot-images/filter-values?${search}` : "/api/v1/lot-images/filter-values");
  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}
