import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canAccessPos) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  // Auto-create single register if none exists
  const existing = await prisma.register.findFirst({
    where: { businessId: session.businessId },
  })
  if (!existing) {
    await prisma.register.create({
      data: { businessId: session.businessId, name: "Main Register" },
    })
  }

  const register = await prisma.register.findFirst({
    where: { businessId: session.businessId },
    include: {
      sessions: {
        where: { status: "open" },
        orderBy: { openedAt: "desc" },
        take: 1,
      },
    },
  })

  if (!register) {
    return NextResponse.json({ data: null }, { status: 404 })
  }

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

export async function PUT(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canAccessPos) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const body = await request.json()
  const register = await prisma.register.findFirst({
    where: { businessId: session.businessId },
  })
  if (!register) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const updated = await prisma.register.update({
    where: { id: register.id },
    data: {
      ...(body.name !== undefined && { name: body.name.trim() }),
      ...(body.isActive !== undefined && { isActive: body.isActive }),
    },
  })

  return NextResponse.json({ data: updated })
}
