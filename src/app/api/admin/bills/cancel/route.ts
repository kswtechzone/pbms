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

    const existing = await prisma.parkedBill.findFirst({
      where: { id: billId, businessId: session.businessId },
    })
    if (!existing) {
      return NextResponse.json({ error: "Bill not found" }, { status: 404 })
    }
    if (existing.status === "completed" || existing.status === "cancelled") {
      return NextResponse.json({ error: `Bill is already ${existing.status}` }, { status: 409 })
    }

    const bill = await prisma.parkedBill.update({
      where: { id: billId },
      data: { status: "cancelled", updatedAt: new Date() },
    })

    broadcastToBusiness(session.businessId, "bill:cancelled", {
      billId,
    })

    return NextResponse.json({ data: bill })
  } catch {
    return NextResponse.json({ error: "Failed to cancel bill" }, { status: 500 })
  }
}
