import { NextResponse } from "next/server";

import { backendFetch, readBackendJson } from "@/lib/server/django-api";

export async function GET() {
  const upstream = await backendFetch("/api/v1/platform/health");
  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}
