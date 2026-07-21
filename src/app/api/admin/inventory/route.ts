import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const search = searchParams.get("search") || ""
  const category = searchParams.get("category") || ""

  const where: Record<string, unknown> = { businessId: session.businessId }
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { sku: { contains: search, mode: "insensitive" } },
      { barcode: { contains: search, mode: "insensitive" } },
    ]
  }
  if (category) where.category = category

  const productLineId = searchParams.get("productLineId") || ""
  if (productLineId) where.productLineId = productLineId

  const products = await prisma.product.findMany({
    where,
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ data: products })
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { name, description, sku, barcode, costPrice, sellablePrice, quantity, lowStockThreshold, category, imageUrl, isActive, productLineId } = body

    if (!name || sellablePrice === undefined || sellablePrice === null) {
      return NextResponse.json({ error: "Name and sellable price are required" }, { status: 400 })
    }

    const product = await prisma.product.create({
      data: {
        businessId: session.businessId,
        productLineId: productLineId || null,
        name,
        description: description || null,
        sku: sku || null,
        barcode: barcode || null,
        costPrice: costPrice ? parseFloat(costPrice) : null,
        sellablePrice: parseFloat(sellablePrice),
        quantity: quantity ? parseInt(quantity) : 0,
        lowStockThreshold: lowStockThreshold ? parseInt(lowStockThreshold) : 5,
        category: category || null,
        imageUrl: imageUrl || null,
        isActive: isActive !== false,
      },
    })

    return NextResponse.json({ data: product }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 })
  }
}
