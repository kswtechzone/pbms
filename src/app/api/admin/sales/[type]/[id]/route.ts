import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ type: string; id: string }> },
) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageBookings) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { type, id } = await params

  if (type !== "booking" && type !== "product-sale") {
    return NextResponse.json({ error: "Invalid sale type" }, { status: 400 })
  }

  try {
    const body = await request.json()

    if (type === "booking") {
      const existing = await prisma.booking.findFirst({
        where: { id, businessId: session.businessId },
      })
      if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

      const { customerName, customerEmail, customerPhone, status, paymentStatus, amount, notes, discountAmount, couponCode } = body

      const updated = await prisma.booking.update({
        where: { id },
        data: {
          ...(customerName !== undefined && { customerName }),
          ...(customerEmail !== undefined && { customerEmail: customerEmail || null }),
          ...(customerPhone !== undefined && { customerPhone: customerPhone || null }),
          ...(status !== undefined && { status }),
          ...(paymentStatus !== undefined && { paymentStatus }),
          ...(amount !== undefined && { amount: parseFloat(amount) }),
          ...(notes !== undefined && { notes: notes || null }),
          ...(discountAmount !== undefined && { discountAmount: parseFloat(discountAmount) }),
          ...(couponCode !== undefined && { couponCode: couponCode || null }),
        },
      })

      return NextResponse.json({ data: updated })
    }

    if (type === "product-sale") {
      const existing = await prisma.productSale.findFirst({
        where: { id, businessId: session.businessId },
      })
      if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

      const { customerName, customerEmail, customerPhone, status, paymentStatus, quantity, unitPrice, notes, discountAmount, couponCode } = body

      const updated = await prisma.productSale.update({
        where: { id },
        data: {
          ...(customerName !== undefined && { customerName }),
          ...(customerEmail !== undefined && { customerEmail: customerEmail || null }),
          ...(customerPhone !== undefined && { customerPhone: customerPhone || null }),
          ...(paymentStatus !== undefined && { paymentStatus }),
          ...(quantity !== undefined && { quantity: parseInt(quantity) }),
          ...(unitPrice !== undefined && { unitPrice: parseFloat(unitPrice) }),
          ...(notes !== undefined && { notes: notes || null }),
          ...(discountAmount !== undefined && { discountAmount: parseFloat(discountAmount) }),
          ...(couponCode !== undefined && { couponCode: couponCode || null }),
        },
      })

      if (quantity !== undefined && status !== undefined) {
        await prisma.productSale.update({
          where: { id },
          data: { paymentStatus: status },
        })
      }

      return NextResponse.json({ data: updated })
    }
  } catch {
    return NextResponse.json({ error: "Failed to update sale" }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ type: string; id: string }> },
) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageBookings) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { type, id } = await params

  if (type === "booking") {
    const existing = await prisma.booking.findFirst({
      where: { id, businessId: session.businessId },
    })
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })
    await prisma.booking.delete({ where: { id } })
  } else if (type === "product-sale") {
    const existing = await prisma.productSale.findFirst({
      where: { id, businessId: session.businessId },
    })
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

    if (existing.productId) {
      await prisma.product.update({
        where: { id: existing.productId },
        data: { quantity: { increment: existing.quantity } },
      })
    }

    await prisma.productSale.delete({ where: { id } })
  } else {
    return NextResponse.json({ error: "Invalid sale type" }, { status: 400 })
  }

  return NextResponse.json({ message: "Deleted" })
}
