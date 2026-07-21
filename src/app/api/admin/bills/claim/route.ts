import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"
import { broadcastToBusiness } from "@/app/api/admin/bills/events/route"

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canAccessPos) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { billId } = body

    if (!billId) {
      return NextResponse.json({ error: "billId is required" }, { status: 400 })
    }

    // Atomic claim: UPDATE ... WHERE status = 'parked' returns 0 rows if already claimed.
    const [claimedBill] = await prisma.$queryRaw<
      Array<{ id: string; status: string; short_code: string }>
    >`
      UPDATE "ParkedBill"
      SET
        "status" = 'claimed',
        "updatedAt" = NOW()
      WHERE "id" = ${billId}
        AND "businessId" = ${session.businessId}
        AND "status" = 'parked'
      RETURNING "id", "status", "shortCode" as short_code
    `

    if (!claimedBill) {
      const existing = await prisma.parkedBill.findUnique({
        where: { id: billId },
        select: { status: true },
      })

      if (!existing) {
        return NextResponse.json({ error: "Bill not found" }, { status: 404 })
      }
      if (existing.status === "claimed") {
        return NextResponse.json(
          { error: "Bill was already claimed" },
          { status: 409 },
        )
      }
      if (existing.status === "completed") {
        return NextResponse.json(
          { error: "Bill was already completed" },
          { status: 409 },
        )
      }
      if (existing.status === "cancelled") {
        return NextResponse.json(
          { error: "Bill was cancelled" },
          { status: 409 },
        )
      }
      return NextResponse.json(
        { error: "Bill is no longer available" },
        { status: 409 },
      )
    }

    const fullBill = await prisma.parkedBill.findUnique({
      where: { id: billId },
    })

    broadcastToBusiness(session.businessId, "bill:claimed", {
      billId,
      shortCode: claimedBill.short_code,
    })

    return NextResponse.json({ data: fullBill })
  } catch {
    return NextResponse.json({ error: "Failed to claim bill" }, { status: 500 })
  }
}
