import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageBookings) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id: posSessionId } = await params
  const body = await request.json()
  const { customerName, customerEmail, customerPhone, status, paymentStatus, notes, discountAmount } = body

  try {
    const [bookings, productSales] = await Promise.all([
      prisma.booking.findMany({ where: { posSessionId, businessId: session.businessId } }),
      prisma.productSale.findMany({ where: { posSessionId, businessId: session.businessId } }),
    ])

    if (bookings.length === 0 && productSales.length === 0) {
      return NextResponse.json({ error: "No records found for this session" }, { status: 404 })
    }

    const bookingIds = bookings.map((b) => b.id)
    const productSaleIds = productSales.map((s) => s.id)

    const updateData: Record<string, unknown> = {}
    if (customerName !== undefined) updateData.customerName = customerName
    if (customerEmail !== undefined) updateData.customerEmail = customerEmail || null
    if (customerPhone !== undefined) updateData.customerPhone = customerPhone || null
    if (status !== undefined) updateData.status = status
    if (paymentStatus !== undefined) updateData.paymentStatus = paymentStatus
    if (notes !== undefined) updateData.notes = notes || null

    if (bookingIds.length > 0) {
      const bookingUpdate: Record<string, unknown> = { ...updateData }
      if (discountAmount !== undefined) bookingUpdate.discountAmount = parseFloat(discountAmount)
      await prisma.booking.updateMany({ where: { id: { in: bookingIds } }, data: bookingUpdate })
    }

    if (productSaleIds.length > 0) {
      const saleUpdate: Record<string, unknown> = { ...updateData }
      if (discountAmount !== undefined) saleUpdate.discountAmount = parseFloat(discountAmount)
      await prisma.productSale.updateMany({ where: { id: { in: productSaleIds } }, data: saleUpdate })
    }

    return NextResponse.json({ message: "Session updated" })
  } catch {
    return NextResponse.json({ error: "Failed to update session" }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageBookings) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id: posSessionId } = await params

  try {
    const productSales = await prisma.productSale.findMany({
      where: { posSessionId, businessId: session.businessId },
    })

    for (const sale of productSales) {
      if (sale.productId) {
        await prisma.product.update({
          where: { id: sale.productId },
          data: { quantity: { increment: sale.quantity } },
        })
      }
    }

    await prisma.booking.deleteMany({ where: { posSessionId, businessId: session.businessId } })
    await prisma.productSale.deleteMany({ where: { posSessionId, businessId: session.businessId } })

    return NextResponse.json({ message: "Session deleted" })
  } catch {
    return NextResponse.json({ error: "Failed to delete session" }, { status: 500 })
  }
}
