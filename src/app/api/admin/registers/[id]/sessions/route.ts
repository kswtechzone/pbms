import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

const PAYMENT_METHODS = ["cash", "card", "check", "upi", "credit", "other"]

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canAccessPos) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id: registerId } = await params
  const { searchParams } = new URL(request.url)
  const date = searchParams.get("date") || new Date().toISOString().split("T")[0]

  const register = await prisma.register.findFirst({
    where: { id: registerId, businessId: session.businessId },
  })
  if (!register) {
    return NextResponse.json({ error: "Register not found" }, { status: 404 })
  }

  const dayStart = new Date(date + "T00:00:00")
  const dayEnd = new Date(date + "T23:59:59.999")

  const sessions = await prisma.registerSession.findMany({
    where: {
      registerId,
      OR: [
        { openedAt: { gte: dayStart, lte: dayEnd } },
        { closedAt: { gte: dayStart, lte: dayEnd } },
        { status: "open", openedAt: { lte: dayStart } },
      ],
    },
    include: {
      sales: { select: { amount: true, notes: true } },
      productSales: { select: { totalPrice: true, paymentMethod: true } },
    },
    orderBy: { openedAt: "desc" },
  })

  const results = sessions.map((s) => {
    const byMethod: Record<string, number> = {}
    for (const m of PAYMENT_METHODS) byMethod[m] = 0

    for (const b of s.sales) {
      let method = "cash"
      if (b.notes) {
        const match = b.notes.match(/POS sale - (.+)/)
        if (match) method = match[1].toLowerCase()
      }
      if (!(method in byMethod)) method = "other"
      byMethod[method] += b.amount || 0
    }

    for (const ps of s.productSales) {
      const method = (ps.paymentMethod || "cash").toLowerCase()
      if (!(method in byMethod)) byMethod["other"] += ps.totalPrice
      else byMethod[method] += ps.totalPrice
    }

    byMethod["cash"] += s.openingFloat
    const totalSales = Object.values(byMethod).reduce((a, b) => a + b, 0) - s.openingFloat

    return {
      id: s.id,
      status: s.status,
      openingFloat: s.openingFloat,
      closingFloat: s.closingFloat,
      actualCash: s.actualCash,
      expectedCash: s.expectedCash,
      byMethod,
      totalSales,
      totalWithOpening: totalSales + s.openingFloat,
      openedAt: s.openedAt.toISOString(),
      closedAt: s.closedAt?.toISOString() || null,
      notes: s.notes,
    }
  })

  return NextResponse.json({ data: results })
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canAccessPos) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id: registerId } = await params
  const body = await request.json()
  const { sessionId, closingFloat, actualCash, notes } = body

  if (!sessionId) {
    return NextResponse.json({ error: "sessionId is required" }, { status: 400 })
  }

  const register = await prisma.register.findFirst({
    where: { id: registerId, businessId: session.businessId },
  })
  if (!register) {
    return NextResponse.json({ error: "Register not found" }, { status: 404 })
  }

  const existing = await prisma.registerSession.findFirst({
    where: { id: sessionId, registerId },
  })
  if (!existing) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 })
  }

  const updated = await prisma.registerSession.update({
    where: { id: sessionId },
    data: {
      ...(closingFloat !== undefined && { closingFloat: parseFloat(closingFloat) }),
      ...(actualCash !== undefined && { actualCash: parseFloat(actualCash) }),
      ...(notes !== undefined && { notes: notes || null }),
    },
  })

  return NextResponse.json({ data: updated })
}
