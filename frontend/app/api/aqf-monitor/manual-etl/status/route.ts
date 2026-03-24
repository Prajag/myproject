import { NextRequest, NextResponse } from "next/server";

import { backendAuthFetch, readBackendJson } from "@/lib/server/django-api";

export async function GET(request: NextRequest) {
  const upstream = await backendAuthFetch(request, "/api/v1/aqf-monitor/manual-etl/status");
  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}
