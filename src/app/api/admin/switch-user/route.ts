import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession, signToken } from "@/lib/auth"

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { userId, pin } = await request.json()
    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 })
    }

    const targetUser = await prisma.user.findFirst({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, businessId: true, pin: true, permissions: true },
    })
    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    if (session.businessId !== targetUser.businessId) {
      return NextResponse.json({ error: "User not found in your business" }, { status: 404 })
    }

    if (targetUser.pin) {
      if (!pin) {
        return NextResponse.json({ error: "PIN is required" }, { status: 401 })
      }
      if (pin !== targetUser.pin) {
        return NextResponse.json({ error: "Invalid PIN" }, { status: 401 })
      }
    }

    const token = signToken({
      userId: targetUser.id,
      businessId: targetUser.businessId,
      role: targetUser.role,
      permissions: targetUser.permissions as Record<string, boolean> | null | undefined,
      userSelected: true,
    })

    const response = NextResponse.json({
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
      },
    })

    response.cookies.set("kswms_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    })

    return response
  } catch {
    return NextResponse.json({ error: "Failed to switch user" }, { status: 500 })
  }
}
