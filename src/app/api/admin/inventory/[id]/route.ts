import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const product = await prisma.product.findFirst({
    where: { id, businessId: session.businessId },
  })

  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json({ data: product })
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
    const { name, description, sku, barcode, costPrice, sellablePrice, quantity, lowStockThreshold, category, imageUrl, isActive, productLineId } = body

    const existing = await prisma.product.findFirst({
      where: { id, businessId: session.businessId },
    })
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(productLineId !== undefined && { productLineId: productLineId || null }),
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description: description || null }),
        ...(sku !== undefined && { sku: sku || null }),
        ...(barcode !== undefined && { barcode: barcode || null }),
        ...(costPrice !== undefined && { costPrice: costPrice ? parseFloat(costPrice) : null }),
        ...(sellablePrice !== undefined && { sellablePrice: parseFloat(sellablePrice) }),
        ...(quantity !== undefined && { quantity: parseInt(quantity) }),
        ...(lowStockThreshold !== undefined && { lowStockThreshold: parseInt(lowStockThreshold) }),
        ...(category !== undefined && { category: category || null }),
        ...(imageUrl !== undefined && { imageUrl: imageUrl || null }),
        ...(isActive !== undefined && { isActive }),
      },
    })

    return NextResponse.json({ data: product })
  } catch {
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const existing = await prisma.product.findFirst({
    where: { id, businessId: session.businessId },
  })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.product.delete({ where: { id } })
  return NextResponse.json({ message: "Deleted" })
}
