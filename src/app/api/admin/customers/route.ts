import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageBookings) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const search = searchParams.get("search") || ""
  const productFilter = searchParams.get("product") || ""
  const detail = searchParams.get("detail") || ""

  const where: Record<string, unknown> = { businessId: session.businessId }
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
      { phone: { contains: search, mode: "insensitive" } },
    ]
  }

  if (detail) {
    const customer = await prisma.customer.findFirst({
      where: { id: detail, businessId: session.businessId },
    })
    if (!customer) return NextResponse.json({ error: "Not found" }, { status: 404 })

    const [bookings, productSales] = await Promise.all([
      prisma.booking.findMany({
        where: { businessId: session.businessId, customerName: customer.name },
        include: { service: { select: { name: true } }, staff: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.productSale.findMany({
        where: { businessId: session.businessId, customerName: customer.name },
        include: { product: { select: { name: true, sku: true } }, staff: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      }),
    ])

    const totalSpent = bookings.reduce((s, b) => s + (b.amount || 0), 0) +
      productSales.reduce((s, p) => s + p.totalPrice, 0)
    const totalDiscount = bookings.reduce((s, b) => s + (b.discountAmount || 0), 0) +
      productSales.reduce((s, p) => s + (p.discountAmount || 0), 0)

    const allDates = [...bookings.map((b) => b.createdAt), ...productSales.map((s) => s.createdAt)]
    const lastVisit = allDates.length > 0 ? allDates.sort((a, b) => b.getTime() - a.getTime())[0] : null

    const servicesBought = bookings.map((b) => ({
      id: b.id,
      type: "service" as const,
      name: b.service?.name || "Service",
      amount: b.amount || 0,
      staff: b.staff?.name || null,
      status: b.status,
      paymentStatus: b.paymentStatus,
      date: b.createdAt.toISOString(),
    }))

    const productsBought = productSales.map((s) => ({
      id: s.id,
      type: "product" as const,
      name: s.product?.name || "Product",
      sku: s.product?.sku || null,
      quantity: s.quantity,
      unitPrice: s.unitPrice,
      totalPrice: s.totalPrice,
      staff: s.staff?.name || null,
      paymentStatus: s.paymentStatus,
      date: s.createdAt.toISOString(),
    }))

    const combinedHistory = [...servicesBought, ...productsBought].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    )

    return NextResponse.json({
      data: {
        ...customer,
        totalSpent,
        totalDiscount,
        serviceCount: bookings.length,
        productCount: productSales.length,
        lastVisit: lastVisit?.toISOString() || null,
        history: combinedHistory,
        creditBalance: customer.creditBalance,
        creditLimit: customer.creditLimit,
      },
    })
  }

  const customers = await prisma.customer.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 500,
  })

  const enriched = await Promise.all(
    customers.map(async (c) => {
      const [bookingAgg, saleAgg, lastBooking, lastSale, productsBought] = await Promise.all([
        prisma.booking.aggregate({
          where: { businessId: session.businessId, customerName: c.name },
          _sum: { amount: true, discountAmount: true },
          _count: true,
        }),
        prisma.productSale.aggregate({
          where: { businessId: session.businessId, customerName: c.name },
          _sum: { totalPrice: true, discountAmount: true },
          _count: true,
        }),
        prisma.booking.findFirst({
          where: { businessId: session.businessId, customerName: c.name },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true },
        }),
        prisma.productSale.findFirst({
          where: { businessId: session.businessId, customerName: c.name },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true },
        }),
        productFilter
          ? prisma.productSale.findMany({
              where: { businessId: session.businessId, customerName: c.name, product: { name: { contains: productFilter, mode: "insensitive" } } },
              distinct: ["productId"],
              select: { product: { select: { name: true } } },
            })
          : [],
      ])

      const totalSpent = (bookingAgg._sum.amount || 0) + (saleAgg._sum.totalPrice || 0)
      const totalDiscount = (bookingAgg._sum.discountAmount || 0) + (saleAgg._sum.discountAmount || 0)
      const allDates = [lastBooking?.createdAt, lastSale?.createdAt].filter(Boolean) as Date[]
      const lastVisit = allDates.length > 0 ? allDates.sort((a, b) => b.getTime() - a.getTime())[0] : null

      return {
        ...c,
        totalSpent,
        totalDiscount,
        serviceCount: bookingAgg._count,
        productCount: saleAgg._count,
        lastVisit: lastVisit?.toISOString() || null,
        productsBought: productsBought.map((p) => p.product?.name).filter(Boolean),
        creditBalance: c.creditBalance,
        creditLimit: c.creditLimit,
      }
    }),
  )

  return NextResponse.json({ data: enriched })
}
