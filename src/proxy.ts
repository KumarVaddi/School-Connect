import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/server/auth/jwt";

/**
 * Page-level guard (APIs authorise themselves in the route handler wrapper).
 *  - /platform/*  -> super_admin only
 *  - /school/*    -> school_admin / teacher
 *  - /login, /register -> redirect signed-in users to their home
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const home = session?.role === "super_admin" ? "/platform" : "/school";

  if (pathname === "/login" || pathname === "/register") {
    return session ? NextResponse.redirect(new URL(home, req.url)) : NextResponse.next();
  }
  if (!session) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (pathname.startsWith("/platform") && session.role !== "super_admin") return NextResponse.redirect(new URL(home, req.url));
  if (pathname.startsWith("/school") && session.role === "super_admin") return NextResponse.redirect(new URL(home, req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/platform/:path*", "/school/:path*", "/change-password", "/login", "/register"],
};
