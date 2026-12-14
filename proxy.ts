import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  isRouteProtectionEnabled,
} from "@/lib/auth/session";

/**
 * Server-side route protection shell — PRD 16.2.
 *
 * Next.js 16 renamed `middleware.ts` to `proxy.ts`; keeping the old filename
 * makes the build fail. The behaviour is the same: check the httpOnly session
 * cookie before a protected route renders.
 *
 * While no Convex deployment is configured, protection is bypassed so the
 * standalone UI can be reviewed. Once NEXT_PUBLIC_CONVEX_URL is set, `/driver`
 * and `/admin` require `campusride.session`. The protected layouts re-check the
 * session, and Convex functions must authorize again — proxy is not
 * authorization by itself.
 */

const ROUTES = [
  { prefix: "/driver", login: "/driver/login" },
  { prefix: "/admin", login: "/admin/login" },
] as const;

export function proxy(request: NextRequest) {
  if (!isRouteProtectionEnabled()) {
    return NextResponse.next();
  }

  const { pathname, search } = request.nextUrl;

  if (pathname === "/driver/login" || pathname === "/admin/login") {
    return NextResponse.next();
  }

  const rule = ROUTES.find(
    (route) => pathname === route.prefix || pathname.startsWith(`${route.prefix}/`),
  );

  if (!rule) {
    return NextResponse.next();
  }

  if (request.cookies.get(SESSION_COOKIE)?.value) {
    return NextResponse.next();
  }

  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = rule.login;
  redirectUrl.search = "";
  redirectUrl.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(redirectUrl);
}

export const config = {
  matcher: ["/driver/:path*", "/admin/:path*"],
};
