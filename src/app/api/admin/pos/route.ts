import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"
import crypto from "crypto"
import { broadcastToBusiness } from "@/app/api/admin/bills/events/route"

interface CartServiceItem {
  type: "service"
  serviceId: string
  staffId?: string | null
  amount: number
}

interface CartProductItem {
  type: "product"
  productId: string
  quantity: number
  unitPrice: number
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canAccessPos) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const {
      customerName,
      customerEmail,
      customerPhone,
      customerId,
      paymentMethod,
      appointmentTime,
      couponCode,
      discountAmount: clientDiscount,
      items,
      registerId,
      registerName,
      parkedBillId,
    } = body

    if (!customerName || !items || items.length === 0) {
      return NextResponse.json({ error: "Customer name and at least one item are required" }, { status: 400 })
    }

    const serviceItems = items.filter((i: CartServiceItem | CartProductItem) => i.type === "service") as CartServiceItem[]
    const productItems = items.filter((i: CartServiceItem | CartProductItem) => i.type === "product") as CartProductItem[]

    let totalSubtotal = 0
    for (const item of serviceItems) {
      totalSubtotal += item.amount
    }
    for (const item of productItems) {
      totalSubtotal += item.unitPrice * item.quantity
    }

    let discountAmount = 0
    if (couponCode) {
      discountAmount = clientDiscount || 0
    }

    // Resolve register and session
    const resolvedRegisterId: string | null = registerId || null
    let resolvedSessionId: string | null = null
    let resolvedRegisterName: string | null = registerName || null

    if (resolvedRegisterId) {
      const reg = await prisma.register.findUnique({
        where: { id: resolvedRegisterId },
        select: { id: true, name: true },
      })
      if (reg) {
        if (!resolvedRegisterName) resolvedRegisterName = reg.name
        const openSession = await prisma.registerSession.findFirst({
          where: { registerId: resolvedRegisterId, status: "open" },
          select: { id: true },
        })
        resolvedSessionId = openSession?.id || null
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const posSessionId = crypto.randomUUID()
      const totalAmount = totalSubtotal - discountAmount

      // Handle credit payment - deduct from customer balance (allows negative)
      if (paymentMethod === "credit") {
        const customer = customerId
          ? await tx.customer.findFirst({ where: { id: customerId, businessId: session.businessId } })
          : await tx.customer.findFirst({
              where: {
                businessId: session.businessId,
                OR: [
                  { name: customerName },
                  ...(customerEmail ? [{ email: customerEmail }] : []),
                ],
              },
            })
        if (!customer) {
          throw new Error("Customer not found for credit payment")
        }
        await tx.customer.update({
          where: { id: customer.id },
          data: { creditBalance: { decrement: totalAmount } },
        })
        await tx.creditTransaction.create({
          data: {
            businessId: session.businessId,
            customerId: customer.id,
            amount: totalAmount,
            type: "deduct",
            description: `POS purchase - credit payment`,
          },
        })
      }

      const bookings = []
      for (const item of serviceItems) {
        const service = await tx.service.findFirst({
          where: { id: item.serviceId, businessId: session.businessId },
        })
        if (!service) continue

        const booking = await tx.booking.create({
          data: {
            businessId: session.businessId,
            customerName,
            customerEmail: customerEmail || null,
            customerPhone: customerPhone || null,
            serviceId: item.serviceId,
            staffId: item.staffId || null,
            appointmentTime: appointmentTime ? new Date(appointmentTime) : new Date(),
            durationMinutes: service.durationMinutes,
            amount: item.amount,
            discountAmount: 0,
            couponCode: couponCode || null,
            status: "completed",
            paymentStatus: "paid",
            notes: `POS sale - ${paymentMethod || "cash"}`,
            source: "pos",
            posSessionId,
            registerId: resolvedRegisterId || null,
            registerName: resolvedRegisterName || null,
            registerSessionId: resolvedSessionId || null,
          },
        })
        bookings.push(booking)
      }

      const productSales = []
      for (const item of productItems) {
        const product = await tx.product.findFirst({
          where: { id: item.productId, businessId: session.businessId },
        })
        if (!product) continue
        if (product.quantity < item.quantity) continue

        await tx.product.update({
          where: { id: item.productId },
          data: { quantity: { decrement: item.quantity } },
        })

        const totalPrice = item.unitPrice * item.quantity

        const sale = await tx.productSale.create({
          data: {
            businessId: session.businessId,
            productId: item.productId,
            customerName,
            customerEmail: customerEmail || null,
            customerPhone: customerPhone || null,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice,
            discountAmount: 0,
            couponCode: couponCode || null,
            paymentMethod: paymentMethod || null,
            paymentStatus: "paid",
            notes: `POS sale - ${paymentMethod || "cash"}`,
            posSessionId,
            registerId: resolvedRegisterId || null,
            registerName: resolvedRegisterName || null,
            registerSessionId: resolvedSessionId || null,
          },
        })
        productSales.push(sale)
      }

      if (couponCode && discountAmount > 0) {
        await tx.coupon.updateMany({
          where: { businessId: session.businessId, code: couponCode.toUpperCase() },
          data: { usedCount: { increment: 1 } },
        })
      }

      await tx.customer.upsert({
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

      // If completing a parked bill, mark it as completed
      if (parkedBillId) {
        await tx.parkedBill.update({
          where: { id: parkedBillId },
          data: {
            status: "completed",
            updatedAt: new Date(),
          },
        })
      }

      return { bookings, productSales, posSessionId }
    })

    // Broadcast real-time events
    broadcastToBusiness(session.businessId, "sale:completed", {
      registerId: resolvedRegisterId,
      posSessionId: result.posSessionId,
      itemCount: items.length,
      total: totalSubtotal - discountAmount,
    })

    if (parkedBillId) {
      broadcastToBusiness(session.businessId, "bill:completed", {
        billId: parkedBillId,
        registerId: resolvedRegisterId,
      })
    }

    return NextResponse.json({ data: result }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to process sale" }, { status: 500 })
  }
}
