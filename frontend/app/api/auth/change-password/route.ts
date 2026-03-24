import { NextRequest, NextResponse } from "next/server";

const FASTAPI_BASE_URL = process.env.FASTAPI_BASE_URL ?? "http://127.0.0.1:8000";

export async function POST(request: NextRequest) {
  const accessToken = request.cookies.get("access_token")?.value;
  if (!accessToken) {
    return NextResponse.json({ detail: "Missing access token" }, { status: 401 });
  }

  const payload = await request.json();
  const upstream = await fetch(`${FASTAPI_BASE_URL}/api/v1/auth/change-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  const body = await upstream.json().catch(() => ({ detail: "Upstream response was not JSON" }));
  const response = NextResponse.json(body, { status: upstream.status });

  if (upstream.ok && typeof body.access_token === "string" && body.access_token.length > 0) {
    const secure = process.env.NODE_ENV === "production";
    response.cookies.set("access_token", body.access_token, {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 30,
    });
  }

  return response;
}
