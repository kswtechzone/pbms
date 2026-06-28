import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET() {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const staff = await prisma.staff.findMany({
    where: { businessId: session.businessId },
    include: {
      staffServices: { include: { service: { select: { id: true, name: true, price: true } } } },
      _count: { select: { bookings: true } },
    },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ data: staff })
}

async function generateEmployeeId(businessId: string): Promise<string> {
  const count = await prisma.staff.count({ where: { businessId } })
  return `EMP${String(count + 1).padStart(3, "0")}`
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageStaff) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { name, role, email, phone, schedule, serviceIds } = body

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const employeeId = await generateEmployeeId(session.businessId)

    const member = await prisma.staff.create({
      data: {
        businessId: session.businessId,
        employeeId,
        name,
        role,
        email,
        phone,
        schedule: schedule ?? null,
        staffServices: serviceIds?.length
          ? { create: serviceIds.map((serviceId: string) => ({ serviceId })) }
          : undefined,
      },
      include: { staffServices: { include: { service: { select: { id: true, name: true } } } } },
    })

    return NextResponse.json({ data: member }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to create staff" }, { status: 500 })
  }
}


