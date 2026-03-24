import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length < 2) {
    return null;
  }

  try {
    const encodedPayload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const paddedPayload = encodedPayload + "=".repeat((4 - (encodedPayload.length % 4)) % 4);
    return JSON.parse(atob(paddedPayload)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname === "/login" || pathname.startsWith("/api/auth/") || pathname === "/api/health") {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get("access_token")?.value;

  if (!accessToken) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const payload = decodeJwtPayload(accessToken);
  const role = typeof payload?.role === "string" ? payload.role : "";
  const mustChangePassword = payload?.must_change_password === true;

  if (mustChangePassword && pathname.startsWith("/admin")) {
    const dashboardUrl = new URL("/dashboard", request.url);
    dashboardUrl.searchParams.set("forcePasswordChange", "1");
    return NextResponse.redirect(dashboardUrl);
  }

  if (pathname.startsWith("/admin") && role !== "admin") {
    return NextResponse.redirect(new URL("/forbidden", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/users/:path*",
    "/analytics/:path*",
    "/op-yield/:path*",
    "/aqf-monitor/:path*",
    "/query-lot-detail/:path*",
    "/step-history/:path*",
    "/lot-future-activities/:path*",
    "/carrier-mapping/:path*",
    "/charts/:path*",
    "/lot-images/:path*",
    "/tables/:path*",
    "/opst-report/:path*",
    "/midas-tableau/:path*",
    "/viewer/:path*",
    "/psid-viewer/:path*",
    "/settings/:path*",
    "/profile/:path*",
    "/admin/:path*",
    "/work-orders/:path*",
    "/history/:path*",
    "/sfavi-killer-lot/:path*",
  ],
};
