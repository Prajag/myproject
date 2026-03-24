import { NextRequest, NextResponse } from "next/server";

import { backendAuthFetch, readBackendJson } from "@/lib/server/django-api";

export async function POST(request: NextRequest) {
  const upstream = await backendAuthFetch(request, "/api/v1/aqf-monitor/manual-etl/run", { method: "POST" });
  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}
