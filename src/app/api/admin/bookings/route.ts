import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const date = searchParams.get("date")
  const staffId = searchParams.get("staffId")
  const status = searchParams.get("status")
  const search = searchParams.get("search")

  const where: Record<string, unknown> = { businessId: session.businessId }
  if (date) {
    const [year, month, day] = date.split("-").map(Number)
    const start = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0))
    const end = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999))
    where.appointmentTime = { gte: start, lte: end }
  }
  if (staffId) where.staffId = staffId
  if (status) where.status = status
  if (search) where.customerName = { contains: search, mode: "insensitive" }

  const bookings = await prisma.booking.findMany({
    where,
    include: {
      service: { select: { id: true, name: true, price: true, durationMinutes: true } },
      staff: { select: { id: true, name: true } },
    },
    orderBy: { appointmentTime: "asc" },
  })

  return NextResponse.json({ data: bookings })
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageBookings) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const {
      customerName,
      customerEmail,
      customerPhone,
      serviceId,
      staffId,
      appointmentTime,
      status,
      paymentStatus,
      amount,
      notes,
    } = body

    if (!customerName || !serviceId || !appointmentTime) {
      return NextResponse.json(
        { error: "Customer name, service, and appointment time are required" },
        { status: 400 },
      )
    }

    const service = await prisma.service.findFirst({
      where: { id: serviceId, businessId: session.businessId },
    })
    if (!service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 })
    }

    const booking = await prisma.booking.create({
      data: {
        businessId: session.businessId,
        customerName,
        customerEmail,
        customerPhone,
        serviceId,
        staffId: staffId || null,
        appointmentTime: new Date(appointmentTime),
        durationMinutes: service.durationMinutes,
        amount: amount ?? service.price,
        status: status ?? "pending",
        paymentStatus: paymentStatus ?? "unpaid",
        notes,
        source: "admin",
      },
      include: {
        service: { select: { id: true, name: true, price: true } },
        staff: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json({ data: booking }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to create booking" }, { status: 500 })
  }
}
