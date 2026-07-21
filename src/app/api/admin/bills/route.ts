import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"
import { broadcastToBusiness } from "@/app/api/admin/bills/events/route"

async function generateShortCode(businessId: string): Promise<string> {
  const today = new Date()
  const datePart = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}`

  const countToday = await prisma.parkedBill.count({
    where: {
      businessId,
      createdAt: {
        gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
        lt: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1),
      },
    },
  })

  return `HOLD-${datePart}-${String(countToday + 1).padStart(3, "0")}`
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
      registerId,
      items,
      customerName,
      customerEmail,
      customerPhone,
      discountAmount,
      couponCode,
      notes,
    } = body

    if (!items || items.length === 0) {
      return NextResponse.json(
        { error: "At least one item is required" },
        { status: 400 },
      )
    }

    // Resolve register
    let resolvedRegisterId: string | null = null
    let resolvedSessionId: string | null = null
    if (registerId) {
      const register = await prisma.register.findFirst({
        where: { id: registerId, businessId: session.businessId },
      })
      if (register) {
        resolvedRegisterId = register.id
        const openSession = await prisma.registerSession.findFirst({
          where: { registerId: register.id, status: "open" },
          select: { id: true },
        })
        resolvedSessionId = openSession?.id || null
      }
    }

    let subtotal = 0
    for (const item of items) {
      subtotal += item.amount || item.unitPrice * item.quantity || 0
    }

    const shortCode = await generateShortCode(session.businessId)

    const parkedBill = await prisma.parkedBill.create({
      data: {
        businessId: session.businessId,
        shortCode,
        status: "parked",
        cartItems: {
          items,
          customerName: customerName || null,
          customerEmail: customerEmail || null,
          customerPhone: customerPhone || null,
        },
        subtotal,
        discountAmount: discountAmount || 0,
        couponCode: couponCode || null,
        notes: notes || null,
        registerId: resolvedRegisterId,
        registerSessionId: resolvedSessionId,
      },
    })

    broadcastToBusiness(session.businessId, "bill:parked", {
      id: parkedBill.id,
      shortCode: parkedBill.shortCode,
      registerId: resolvedRegisterId,
      subtotal: parkedBill.subtotal,
      itemCount: items.length,
      createdAt: parkedBill.createdAt,
    })

    return NextResponse.json({ data: parkedBill }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to park bill" }, { status: 500 })
  }
}
