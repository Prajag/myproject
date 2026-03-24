import { NextRequest, NextResponse } from "next/server";

import { backendAuthFetch } from "@/lib/server/django-api";

const KIND_MAP: Record<string, string> = {
  missing: "/api/v1/aqf-monitor/export/missing",
  burn: "/api/v1/aqf-monitor/export/burn",
  monitor: "/api/v1/aqf-monitor/export/monitor",
  point: "/api/v1/aqf-monitor/export/point",
};

export async function GET(request: NextRequest, context: { params: Promise<{ kind: string }> }) {
  const { kind } = await context.params;
  const upstreamBase = KIND_MAP[kind];
  if (!upstreamBase) {
    return NextResponse.json({ detail: "Unknown AQF export kind." }, { status: 404 });
  }

  const search = request.nextUrl.searchParams.toString();
  const upstream = await backendAuthFetch(request, search ? `${upstreamBase}?${search}` : upstreamBase);
  const buffer = await upstream.arrayBuffer();
  const headers = new Headers();
  const contentType = upstream.headers.get("content-type");
  const contentDisposition = upstream.headers.get("content-disposition");
  if (contentType) headers.set("content-type", contentType);
  if (contentDisposition) headers.set("content-disposition", contentDisposition);
  return new NextResponse(buffer, { status: upstream.status, headers });
}
