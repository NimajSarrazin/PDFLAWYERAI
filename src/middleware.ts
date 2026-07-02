import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/utils/supabase/middleware";
import {
  getMaintenanceBypassSecret,
  isMaintenanceAllowedPath,
  isMaintenanceModeEnabled,
} from "@/lib/maintenance";

function withPathname(request: NextRequest, response: NextResponse): NextResponse {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);

  if (response.headers.get("location")) {
    return response;
  }

  const next = NextResponse.next({
    request: { headers: requestHeaders },
  });

  response.cookies.getAll().forEach((cookie) => {
    next.cookies.set(cookie.name, cookie.value);
  });

  return next;
}

function maintenanceRedirect(request: NextRequest): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = "/maintenance";
  url.search = "";
  return NextResponse.redirect(url);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const bypassSecret = getMaintenanceBypassSecret();
  const bypassParam = request.nextUrl.searchParams.get("bypass");
  const bypassCookie = request.cookies.get("maintenance_bypass")?.value;

  if (
    bypassSecret &&
    bypassParam === bypassSecret &&
    !isMaintenanceAllowedPath(pathname)
  ) {
    const response = NextResponse.redirect(new URL("/", request.url));
    response.cookies.set("maintenance_bypass", bypassSecret, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });
    return response;
  }

  if (isMaintenanceModeEnabled()) {
    const hasBypass = Boolean(bypassSecret && bypassCookie === bypassSecret);

    if (!hasBypass && !isMaintenanceAllowedPath(pathname)) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { error: "Service temporarily unavailable", code: "MAINTENANCE" },
          { status: 503 }
        );
      }
      return maintenanceRedirect(request);
    }
  }

  const sessionResponse = await updateSession(request);
  return withPathname(request, sessionResponse);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
