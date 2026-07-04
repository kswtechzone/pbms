import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageBookings) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params

  const existing = await prisma.booking.findFirst({
    where: { id, businessId: session.businessId },
  })
  if (!existing) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 })
  }

  try {
    const body = await request.json()
    const { status, paymentStatus, customerName, customerEmail, customerPhone, notes } = body

    const booking = await prisma.booking.update({
      where: { id },
      data: {
        ...(status !== undefined && { status }),
        ...(paymentStatus !== undefined && { paymentStatus }),
        ...(customerName !== undefined && { customerName }),
        ...(customerEmail !== undefined && { customerEmail }),
        ...(customerPhone !== undefined && { customerPhone }),
        ...(notes !== undefined && { notes }),
      },
      include: {
        service: { select: { id: true, name: true, price: true } },
        staff: { select: { id: true, name: true } },
      },
    })

    if (status === "completed" && paymentStatus === "paid") {
      await prisma.customer.upsert({
        where: {
          email_businessId: {
            email: customerName ?? existing.customerName,
            businessId: session.businessId,
          },
        },
        update: { totalVisits: { increment: 1 } },
        create: {
          businessId: session.businessId,
          name: customerName ?? existing.customerName,
          email: customerEmail ?? existing.customerEmail,
          phone: customerPhone ?? existing.customerPhone,
          totalVisits: 1,
        },
      })
    }

    return NextResponse.json({ data: booking })
  } catch {
    return NextResponse.json({ error: "Failed to update booking" }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageBookings) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params

  const existing = await prisma.booking.findFirst({
    where: { id, businessId: session.businessId },
  })
  if (!existing) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 })
  }

  await prisma.booking.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
