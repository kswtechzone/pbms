import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canAccessPos) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const register = await prisma.register.findFirst({
    where: { id, businessId: session.businessId },
    include: {
      sessions: {
        where: { status: "open" },
        take: 1,
      },
    },
  })

  if (!register) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const activeSession = register.sessions[0] || null

  return NextResponse.json({
    data: {
      id: register.id,
      name: register.name,
      isActive: register.isActive,
      activeSession: activeSession
        ? { id: activeSession.id, openingFloat: activeSession.openingFloat, openedAt: activeSession.openedAt.toISOString() }
        : null,
      createdAt: register.createdAt.toISOString(),
    },
  })
}
