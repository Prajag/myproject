import { NextRequest, NextResponse } from "next/server";

import { backendFetch, readBackendJson } from "@/lib/server/django-api";

export async function POST(request: NextRequest) {
  const payload = await request.json();

  const upstream = await backendFetch("/api/token/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const body = (await readBackendJson(upstream)) as Record<string, unknown> | null;

  if (!upstream.ok) {
    return NextResponse.json(body ?? { detail: "Login failed" }, { status: upstream.status });
  }

  const response = NextResponse.json(
    {
      token_type: "Bearer",
      user: body?.user ?? null,
    },
    { status: 200 },
  );

  const secure = process.env.NODE_ENV === "production";

  response.cookies.set("access_token", typeof body?.access === "string" ? body.access : "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });

  response.cookies.set("refresh_token", typeof body?.refresh === "string" ? body.refresh : "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return response;
}
