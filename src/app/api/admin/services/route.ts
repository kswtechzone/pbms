import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET() {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const services = await prisma.service.findMany({
    where: { businessId: session.businessId },
    include: { staffServices: { include: { staff: { select: { id: true, name: true } } } } },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ data: services })
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { name, description, price, durationMinutes, category, isActive, staffIds } = body

    if (!name || price === undefined || !durationMinutes) {
      return NextResponse.json({ error: "Name, price, and duration are required" }, { status: 400 })
    }

    const service = await prisma.service.create({
      data: {
        businessId: session.businessId,
        name,
        description,
        price: parseFloat(price),
        durationMinutes: parseInt(durationMinutes),
        category,
        isActive: isActive ?? true,
        staffServices: staffIds?.length
          ? { create: staffIds.map((staffId: string) => ({ staffId })) }
          : undefined,
      },
      include: { staffServices: { include: { staff: { select: { id: true, name: true } } } } },
    })

    return NextResponse.json({ data: service }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to create service" }, { status: 500 })
  }
}
