import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageUsers) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { name, email, role, pin, staffId } = body

    const user = await prisma.user.findFirst({
      where: { id, businessId: session.businessId },
    })
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email }),
        ...(role !== undefined && { role }),
        ...(pin !== undefined && { pin: pin || null }),
        ...(staffId !== undefined && { staffId: staffId || null }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        staffId: true,
        staff: { select: { id: true, employeeId: true, name: true, role: true } },
      },
    })

    return NextResponse.json({ data: updated })
  } catch {
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 })
  }
}
