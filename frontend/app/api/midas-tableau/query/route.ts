import { NextRequest, NextResponse } from "next/server";
import { backendAuthFetch, readBackendJson } from "@/lib/server/django-api";

export async function POST(request: NextRequest) {
  const payload = await request.json();
  const upstream = await backendAuthFetch(request, "/api/v1/midas-tableau/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await readBackendJson(upstream);
  return NextResponse.json(body, { status: upstream.status });
}
