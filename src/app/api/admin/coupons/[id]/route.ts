import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const coupon = await prisma.coupon.findFirst({
    where: { id, businessId: session.businessId },
  })

  if (!coupon) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json({ data: coupon })
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const { code, description, discountType, discountValue, minOrderAmount, maxUses, isActive, expiresAt } = body

    const existing = await prisma.coupon.findFirst({
      where: { id, businessId: session.businessId },
    })
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

    if (code && code.toUpperCase() !== existing.code) {
      const duplicate = await prisma.coupon.findFirst({
        where: { businessId: session.businessId, code: code.toUpperCase() },
      })
      if (duplicate) return NextResponse.json({ error: "Coupon code already exists" }, { status: 409 })
    }

    const coupon = await prisma.coupon.update({
      where: { id },
      data: {
        ...(code !== undefined && { code: code.toUpperCase() }),
        ...(description !== undefined && { description: description || null }),
        ...(discountType !== undefined && { discountType }),
        ...(discountValue !== undefined && { discountValue: parseFloat(discountValue) }),
        ...(minOrderAmount !== undefined && { minOrderAmount: minOrderAmount ? parseFloat(minOrderAmount) : null }),
        ...(maxUses !== undefined && { maxUses: maxUses ? parseInt(maxUses) : null }),
        ...(isActive !== undefined && { isActive }),
        ...(expiresAt !== undefined && { expiresAt: expiresAt ? new Date(expiresAt) : null }),
      },
    })

    return NextResponse.json({ data: coupon })
  } catch {
    return NextResponse.json({ error: "Failed to update coupon" }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const existing = await prisma.coupon.findFirst({
    where: { id, businessId: session.businessId },
  })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.coupon.delete({ where: { id } })
  return NextResponse.json({ message: "Deleted" })
}
