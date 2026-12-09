import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import { AUTH_SECRET } from "@/lib/auth-secret";

/** Pages that require a signed-in user. API routes enforce auth themselves (JSON 401s). */
const PROTECTED_PREFIXES = ["/dashboard", "/onboarding"];
const AUTH_PAGES = ["/login", "/register"];

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export default withAuth(
  function proxy(req) {
    const { pathname } = req.nextUrl;
    // Signed-in users visiting /login or /register go straight to their dashboard.
    if (req.nextauth.token && AUTH_PAGES.includes(pathname)) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    return NextResponse.next();
  },
  {
    secret: AUTH_SECRET,
    pages: { signIn: "/login" },
    callbacks: {
      authorized({ token, req }) {
        return isProtected(req.nextUrl.pathname) ? !!token : true;
      },
    },
  },
);

export const config = {
  matcher: ["/dashboard/:path*", "/onboarding/:path*", "/login", "/register"],
};
