import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { resolveBusinessFromHeaders } from "@/lib/business"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const lookupId = await resolveBusinessFromHeaders(
      request.headers.get("X-Business-ID") || body.business_id,
      request.headers.get("X-API-Key"),
      request.headers.get("host"),
    )
    if (!lookupId) {
      return NextResponse.json({ error: "Business not found. Provide X-Business-ID header, X-API-Key header, or business_id in body." }, { status: 404 })
    }
    const {
      customerName,
      customerEmail,
      customerPhone,
      serviceId,
      staffId,
      appointmentTime,
      notes,
    } = body

    if (!customerName || !serviceId || !appointmentTime) {
      return NextResponse.json(
        { error: "customerName, serviceId, and appointmentTime are required" },
        { status: 400 },
      )
    }

    const service = await prisma.service.findFirst({
      where: { id: serviceId, businessId: lookupId, isActive: true },
    })
    if (!service) {
      return NextResponse.json({ error: "Service not found or inactive" }, { status: 404 })
    }

    if (staffId) {
      const staff = await prisma.staff.findFirst({
        where: { id: staffId, businessId: lookupId, isActive: true },
      })
      if (!staff) {
        return NextResponse.json({ error: "Staff not found or inactive" }, { status: 404 })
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
        source: "api",
        notes: notes || null,
      },
      select: {
        id: true,
        customerName: true,
        service: { select: { id: true, name: true, price: true } },
        staff: { select: { id: true, name: true } },
        appointmentTime: true,
        status: true,
        paymentStatus: true,
        amount: true,
      },
    })

    return NextResponse.json({ data: booking }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to create booking" }, { status: 500 })
  }
}
