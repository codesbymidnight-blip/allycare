import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = ["/student", "/lab", "/institution", "/ops", "/qa"] as const;
const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME ?? "ap_care_session";

export interface RouteProtectionDecision {
  readonly action: "allow" | "redirect";
  readonly destination?: string;
}

/**
 * Pure helper sanitising `next` return path to prevent open redirects (`//evil.invalid`).
 */
export function sanitizeNextPath(pathname: string): string {
  if (!pathname.startsWith("/") || pathname.startsWith("//") || pathname.includes("\\")) {
    return "/";
  }
  return pathname;
}

/**
 * R-04 Closure: Evaluates server-side session presence for protected workspace shells.
 * Full RBAC/ABAC/MFA enforcement remains server-side on every `/api/v1/*` endpoint.
 */
export function evaluateRouteProtection(
  pathname: string,
  hasSessionCookie: boolean
): RouteProtectionDecision {
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (!isProtected || hasSessionCookie) {
    return { action: "allow" };
  }
  const safeNext = sanitizeNextPath(pathname);
  return {
    action: "redirect",
    destination: `/auth/sign-in?next=${encodeURIComponent(safeNext)}`
  };
}

export function middleware(request: NextRequest) {
  const hasSessionCookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  const decision = evaluateRouteProtection(request.nextUrl.pathname, hasSessionCookie);
  if (decision.action === "redirect" && decision.destination) {
    return NextResponse.redirect(new URL(decision.destination, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/student/:path*",
    "/lab/:path*",
    "/institution/:path*",
    "/ops/:path*",
    "/qa/:path*"
  ]
};
