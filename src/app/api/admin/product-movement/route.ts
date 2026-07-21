import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const productSearch = searchParams.get("product") || ""
  const customerSearch = searchParams.get("customer") || ""
  const startDate = searchParams.get("startDate") || ""
  const endDate = searchParams.get("endDate") || ""

  const where: Record<string, unknown> = { businessId: session.businessId }
  if (productSearch) {
    where.product = { name: { contains: productSearch, mode: "insensitive" } }
  }
  if (customerSearch) {
    where.customerName = { contains: customerSearch, mode: "insensitive" }
  }
  if (startDate || endDate) {
    const dateFilter: Record<string, Date> = {}
    if (startDate) dateFilter.gte = new Date(startDate)
    if (endDate) {
      const end = new Date(endDate)
      end.setHours(23, 59, 59, 999)
      dateFilter.lte = end
    }
    where.createdAt = dateFilter
  }

  const sales = await prisma.productSale.findMany({
    where,
    include: {
      product: {
        select: {
          name: true,
          sku: true,
          productLine: { select: { name: true } },
        },
      },
      staff: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  })

  const productAggregates = new Map<string, {
    productName: string
    productLine: string
    sku: string | null
    totalQuantity: number
    totalRevenue: number
    customers: Map<string, { name: string; quantity: number; total: number; lastDate: Date }>
  }>()

  for (const sale of sales) {
    const key = sale.product?.name || "Unknown"
    if (!productAggregates.has(key)) {
      productAggregates.set(key, {
        productName: key,
        productLine: sale.product?.productLine?.name || "Uncategorized",
        sku: sale.product?.sku || null,
        totalQuantity: 0,
        totalRevenue: 0,
        customers: new Map(),
      })
    }
    const agg = productAggregates.get(key)!
    agg.totalQuantity += sale.quantity
    agg.totalRevenue += sale.totalPrice

    const custKey = sale.customerName
    if (!agg.customers.has(custKey)) {
      agg.customers.set(custKey, { name: custKey, quantity: 0, total: 0, lastDate: sale.createdAt })
    }
    const cust = agg.customers.get(custKey)!
    cust.quantity += sale.quantity
    cust.total += sale.totalPrice
    if (sale.createdAt > cust.lastDate) cust.lastDate = sale.createdAt
  }

  const summary = Array.from(productAggregates.values()).map((a) => ({
    productName: a.productName,
    productLine: a.productLine,
    sku: a.sku,
    totalQuantity: a.totalQuantity,
    totalRevenue: a.totalRevenue,
    uniqueCustomers: a.customers.size,
    customers: Array.from(a.customers.values())
      .sort((a, b) => b.total - a.total)
      .map((c) => ({
        name: c.name,
        quantity: c.quantity,
        totalSpent: c.total,
        lastPurchase: c.lastDate.toISOString(),
      })),
  }))

  summary.sort((a, b) => b.totalRevenue - a.totalRevenue)

  const transactions = sales.map((s) => ({
    id: s.id,
    productName: s.product?.name || "Unknown",
    productLine: s.product?.productLine?.name || "Uncategorized",
    sku: s.product?.sku || null,
    customerName: s.customerName,
    quantity: s.quantity,
    unitPrice: s.unitPrice,
    totalPrice: s.totalPrice,
    staff: s.staff?.name || null,
    paymentStatus: s.paymentStatus,
    createdAt: s.createdAt.toISOString(),
  }))

  return NextResponse.json({ summary, transactions })
}
