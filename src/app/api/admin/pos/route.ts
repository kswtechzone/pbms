import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canAccessPos) {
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
      paymentMethod,
      amount,
      appointmentTime,
    } = body

    if (!customerName || !serviceId || !amount) {
      return NextResponse.json(
        { error: "Customer name, service, and amount are required" },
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
        appointmentTime: body.appointmentTime ? new Date(body.appointmentTime) : new Date(),
        durationMinutes: service.durationMinutes,
        amount: parseFloat(amount),
        status: "completed",
        paymentStatus: "paid",
        notes: `POS sale - ${paymentMethod || "cash"}`,
        source: "pos",
      },
      include: {
        service: { select: { id: true, name: true, price: true } },
        staff: { select: { id: true, name: true } },
      },
    })

    await prisma.customer.upsert({
      where: {
        email_businessId: {
          email: customerEmail || customerName,
          businessId: session.businessId,
        },
      },
      update: { totalVisits: { increment: 1 } },
      create: {
        businessId: session.businessId,
        name: customerName,
        email: customerEmail || null,
        phone: customerPhone || null,
        totalVisits: 1,
      },
    })

    return NextResponse.json({ data: booking }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to process POS sale" }, { status: 500 })
  }
}
