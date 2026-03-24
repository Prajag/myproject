import { NextRequest, NextResponse } from "next/server";

import { backendAuthFetch } from "@/lib/server/django-api";

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams.toString();
  const upstreamPath = search ? `/api/v1/op-yield/export?${search}` : "/api/v1/op-yield/export";
  const upstream = await backendAuthFetch(request, upstreamPath);
  const body = await upstream.arrayBuffer();
  const headers = new Headers();
  const contentType = upstream.headers.get("content-type");
  const contentDisposition = upstream.headers.get("content-disposition");

  if (contentType) {
    headers.set("content-type", contentType);
  }
  if (contentDisposition) {
    headers.set("content-disposition", contentDisposition);
  }

  return new NextResponse(body, {
    status: upstream.status,
    headers,
  });
}
