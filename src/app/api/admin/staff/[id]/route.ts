import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageStaff) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params

  const existing = await prisma.staff.findFirst({
    where: { id, businessId: session.businessId },
  })
  if (!existing) {
    return NextResponse.json({ error: "Staff not found" }, { status: 404 })
  }

  try {
    const body = await request.json()
    const { name, role, email, phone, schedule, isActive, serviceIds } = body

    const member = await prisma.staff.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(role !== undefined && { role }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone }),
        ...(schedule !== undefined && { schedule }),
        ...(isActive !== undefined && { isActive }),
        ...(serviceIds !== undefined && {
          staffServices: {
            deleteMany: {},
            create: serviceIds.map((serviceId: string) => ({ serviceId })),
          },
        }),
      },
      include: { staffServices: { include: { service: { select: { id: true, name: true } } } } },
    })

    return NextResponse.json({ data: member })
  } catch {
    return NextResponse.json({ error: "Failed to update staff" }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageStaff) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params

  const existing = await prisma.staff.findFirst({
    where: { id, businessId: session.businessId },
  })
  if (!existing) {
    return NextResponse.json({ error: "Staff not found" }, { status: 404 })
  }

  await prisma.staff.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
