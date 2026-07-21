import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET() {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (!getPermissions(session.role, session.permissions).canManageUsers) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const sessions = await prisma.loginSession.findMany({
      where: { businessId: session.businessId },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: { lastSeenAt: "desc" },
      take: 100,
    })

    const data = sessions.map((s) => ({
      id: s.id,
      userName: s.user.name,
      userEmail: s.user.email,
      userRole: s.user.role,
      registerName: s.registerName,
      userAgent: s.userAgent,
      ipAddress: s.ipAddress,
      isActive: s.isActive,
      lastSeenAt: s.lastSeenAt.toISOString(),
      createdAt: s.createdAt.toISOString(),
    }))

    return NextResponse.json({ data })
  } catch (e) {
    console.error("Devices GET error", e)
    return NextResponse.json({ data: [] })
  }
}

export async function PUT(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageUsers) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const body = await request.json()
  const { sessionId, isActive } = body

  if (!sessionId) {
    return NextResponse.json({ error: "Session ID is required" }, { status: 400 })
  }

  await prisma.loginSession.update({
    where: { id: sessionId, businessId: session.businessId },
    data: { isActive: typeof isActive === "boolean" ? isActive : undefined },
  })

  return NextResponse.json({ success: true })
}
