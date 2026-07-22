import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

const PAYMENT_METHODS = ["cash", "card", "check", "upi", "credit", "other"]

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canAccessPos) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id: registerId } = await params

  const register = await prisma.register.findFirst({
    where: { id: registerId, businessId: session.businessId },
  })
  if (!register) {
    return NextResponse.json({ error: "Register not found" }, { status: 404 })
  }

  const openSession = await prisma.registerSession.findFirst({
    where: { registerId, status: "open" },
    include: {
      sales: { select: { amount: true, notes: true } },
      productSales: { select: { totalPrice: true, paymentMethod: true } },
    },
  })
  if (!openSession) {
    return NextResponse.json({ error: "No active session" }, { status: 404 })
  }

  const byMethod: Record<string, number> = {}
  for (const m of PAYMENT_METHODS) byMethod[m] = 0

  for (const b of openSession.sales) {
    let method = "cash"
    if (b.notes) {
      const match = b.notes.match(/POS sale - (.+)/)
      if (match) method = match[1].toLowerCase()
    }
    if (!(method in byMethod)) method = "other"
    byMethod[method] += b.amount || 0
  }

  for (const s of openSession.productSales) {
    const method = (s.paymentMethod || "cash").toLowerCase()
    if (!(method in byMethod)) byMethod["other"] += s.totalPrice
    else byMethod[method] += s.totalPrice
  }

  byMethod["cash"] += openSession.openingFloat
  const totalExpected = Object.values(byMethod).reduce((a, b) => a + b, 0)

  return NextResponse.json({
    data: {
      registerId,
      sessionId: openSession.id,
      openingFloat: openSession.openingFloat,
      byMethod,
      totalExpected,
      openedAt: openSession.openedAt.toISOString(),
    },
  })
}
