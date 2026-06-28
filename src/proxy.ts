import { NextRequest, NextResponse } from "next/server"
import { verifyToken, verifySuperAdminToken } from "@/lib/auth"

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Business admin protection
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    const token = request.cookies.get("kswms_token")?.value
    if (!token) {
      return NextResponse.redirect(new URL("/admin/login", request.url))
    }
    try {
      verifyToken(token)
    } catch {
      return NextResponse.redirect(new URL("/admin/login", request.url))
    }
  }

  if (pathname === "/admin" || pathname === "/admin/") {
    return NextResponse.redirect(new URL("/admin/dashboard", request.url))
  }

  // Superadmin protection
  if (pathname.startsWith("/superadmin") && !pathname.startsWith("/superadmin/login")) {
    const token = request.cookies.get("kswms_sa_token")?.value
    if (!token) {
      return NextResponse.redirect(new URL("/superadmin/login", request.url))
    }
    try {
      verifySuperAdminToken(token)
    } catch {
      return NextResponse.redirect(new URL("/superadmin/login", request.url))
    }
  }

  if (pathname === "/superadmin" || pathname === "/superadmin/") {
    return NextResponse.redirect(new URL("/superadmin/dashboard", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/admin/:path*", "/superadmin/:path*"],
}
