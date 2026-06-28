import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      businessId,
      customerName,
      customerEmail,
      customerPhone,
      serviceId,
      staffId,
      appointmentTime,
    } = body

    if (!businessId || !customerName || !serviceId || !appointmentTime) {
      return NextResponse.json(
        { error: "Business ID, customer name, service, and appointment time are required" },
        { status: 400 },
      )
    }

    const lookupId = await prisma.business.findUnique({ where: { id: businessId } })
      ? businessId
      : (await prisma.business.findUnique({ where: { slug: businessId } }))?.id

    if (!lookupId) {
      return NextResponse.json({ error: "Business not found" }, { status: 404 })
    }

    const service = await prisma.service.findFirst({
      where: { id: serviceId, businessId: lookupId, isActive: true },
    })
    if (!service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 })
    }

    if (staffId) {
      const staff = await prisma.staff.findFirst({
        where: { id: staffId, businessId: lookupId, isActive: true },
      })
      if (!staff) {
        return NextResponse.json({ error: "Staff not found" }, { status: 404 })
      }
    }

    const booking = await prisma.booking.create({
      data: {
        businessId: lookupId,
        customerName,
        customerEmail,
        customerPhone,
        serviceId,
        staffId: staffId || null,
        appointmentTime: new Date(appointmentTime),
        durationMinutes: service.durationMinutes,
        amount: service.price,
        status: "pending",
        paymentStatus: "unpaid",
        source: "embed",
      },
    })

    return NextResponse.json({ data: booking }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to create booking" }, { status: 500 })
  }
}
