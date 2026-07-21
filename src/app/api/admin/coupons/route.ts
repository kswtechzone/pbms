import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const coupons = await prisma.coupon.findMany({
    where: { businessId: session.businessId },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ data: coupons })
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { code, description, discountType, discountValue, minOrderAmount, maxUses, isActive, expiresAt } = body

    if (!code || !discountType || discountValue === undefined) {
      return NextResponse.json({ error: "Code, discount type, and value are required" }, { status: 400 })
    }

    if (!["percentage", "fixed"].includes(discountType)) {
      return NextResponse.json({ error: "discountType must be 'percentage' or 'fixed'" }, { status: 400 })
    }

    const existing = await prisma.coupon.findFirst({
      where: { businessId: session.businessId, code: code.toUpperCase() },
    })
    if (existing) {
      return NextResponse.json({ error: "Coupon code already exists" }, { status: 409 })
    }

    const coupon = await prisma.coupon.create({
      data: {
        businessId: session.businessId,
        code: code.toUpperCase(),
        description: description || null,
        discountType,
        discountValue: parseFloat(discountValue),
        minOrderAmount: minOrderAmount ? parseFloat(minOrderAmount) : null,
        maxUses: maxUses ? parseInt(maxUses) : null,
        isActive: isActive !== false,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
    })

    return NextResponse.json({ data: coupon }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to create coupon" }, { status: 500 })
  }
}
