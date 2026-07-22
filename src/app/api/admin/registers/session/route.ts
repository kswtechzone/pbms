import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canAccessPos) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { action, registerId, openingFloat, closingFloat, actualCash, actualByPaymentMethod, notes } = body

    if (!registerId) {
      return NextResponse.json({ error: "registerId is required" }, { status: 400 })
    }

    const register = await prisma.register.findFirst({
      where: { id: registerId, businessId: session.businessId },
    })
    if (!register) {
      return NextResponse.json({ error: "Register not found" }, { status: 404 })
    }

    if (action === "open") {
      if (openingFloat === undefined || openingFloat === null) {
        return NextResponse.json({ error: "openingFloat is required" }, { status: 400 })
      }

      // Check for existing open session
      const existingOpen = await prisma.registerSession.findFirst({
        where: { registerId, status: "open" },
      })
      if (existingOpen) {
        return NextResponse.json({ error: "Register already has an active session" }, { status: 409 })
      }

      const result = await prisma.registerSession.create({
        data: {
          businessId: session.businessId,
          registerId,
          openingFloat: parseFloat(openingFloat),
          notes: notes || null,
          status: "open",
        },
      })

      return NextResponse.json({ data: result }, { status: 201 })
    }

    if (action === "close") {
      // Find the open session
      const openSession = await prisma.registerSession.findFirst({
        where: { registerId, status: "open" },
        include: {
          sales: { select: { amount: true, notes: true } },
          productSales: { select: { totalPrice: true, paymentMethod: true } },
        },
      })
      if (!openSession) {
        return NextResponse.json({ error: "No active session to close" }, { status: 409 })
      }

      const methodTotals: Record<string, number> = { cash: 0, card: 0, check: 0, upi: 0, credit: 0, other: 0 }
      for (const b of openSession.sales) {
        let method = "cash"
        if (b.notes) {
          const match = b.notes.match(/POS sale - (.+)/)
          if (match) method = match[1].toLowerCase()
        }
        if (!(method in methodTotals)) method = "other"
        methodTotals[method] += b.amount || 0
      }
      for (const s of openSession.productSales) {
        const method = (s.paymentMethod || "cash").toLowerCase()
        if (!(method in methodTotals)) methodTotals["other"] += s.totalPrice
        else methodTotals[method] += s.totalPrice
      }
      methodTotals["cash"] += openSession.openingFloat
      const expectedCash = Object.values(methodTotals).reduce((a, b) => a + b, 0)

      const result = await prisma.registerSession.update({
        where: { id: openSession.id },
        data: {
          status: "closed",
          closedAt: new Date(),
          closingFloat: closingFloat !== undefined ? parseFloat(closingFloat) : null,
          actualCash: actualCash !== undefined ? parseFloat(actualCash) : null,
          expectedCash,
          notes: notes || null,
        },
      })

      return NextResponse.json({
        data: {
          ...result,
          byMethod: methodTotals,
        },
      })
    }

    return NextResponse.json({ error: "action must be 'open' or 'close'" }, { status: 400 })
  } catch (e) {
    console.error("Session API error:", e)
    return NextResponse.json({ error: "Failed to process session" }, { status: 500 })
  }
}
