import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params

  const existing = await prisma.service.findFirst({
    where: { id, businessId: session.businessId },
  })
  if (!existing) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 })
  }

  try {
    const body = await request.json()
    const { name, description, price, durationMinutes, category, isActive, staffIds } = body

    const service = await prisma.service.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(price !== undefined && { price: parseFloat(price) }),
        ...(durationMinutes !== undefined && { durationMinutes: parseInt(durationMinutes) }),
        ...(category !== undefined && { category }),
        ...(isActive !== undefined && { isActive }),
        ...(staffIds !== undefined && {
          staffServices: {
            deleteMany: {},
            create: staffIds.map((staffId: string) => ({ staffId })),
          },
        }),
      },
      include: { staffServices: { include: { staff: { select: { id: true, name: true } } } } },
    })

    return NextResponse.json({ data: service })
  } catch {
    return NextResponse.json({ error: "Failed to update service" }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params

  const existing = await prisma.service.findFirst({
    where: { id, businessId: session.businessId },
  })
  if (!existing) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 })
  }

  await prisma.service.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
