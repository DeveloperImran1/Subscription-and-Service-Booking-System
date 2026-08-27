import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  getDefaultDashboardRoute,
  getRouteOwner,
  isAuthRoute,
  UserRole,
} from "./lib/auth/auth-utils";

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const accessToken =
    request.cookies.get("accessToken")?.value ||
    request.cookies.get("auth_token")?.value ||
    null;

  let userRole: UserRole | null =
    (request.cookies.get("userRole")?.value as UserRole) || null;

  if (accessToken && !userRole) {
    try {
      const payloadBase64 = accessToken.split(".")[1];
      if (payloadBase64) {
        const decoded = JSON.parse(
          Buffer.from(payloadBase64, "base64").toString("utf-8")
        );
        if (decoded?.role) {
          userRole = decoded.role as UserRole;
        }
      }
    } catch {}
  }

  const routerOwner = getRouteOwner(pathname);
  const isAuth = isAuthRoute(pathname);

  // 1. Authenticated user trying to access login/register -> redirect to dashboard
  if (accessToken && isAuth) {
    return NextResponse.redirect(
      new URL(getDefaultDashboardRoute(userRole), request.url)
    );
  }

  // 2. Unauthenticated user trying to access protected route -> redirect to login
  if (!accessToken && routerOwner !== null) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 3. Authenticated user accessing specific role route -> verify role
  if (
    routerOwner === "ADMIN" ||
    routerOwner === "STAFF" ||
    routerOwner === "CUSTOMER"
  ) {
    if (userRole && userRole !== routerOwner) {
      return NextResponse.redirect(
        new URL(getDefaultDashboardRoute(userRole), request.url)
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
