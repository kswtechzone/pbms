import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

interface CombinedSale {
  id: string
  saleType: "combined" | "service" | "product" | "parked"
  source: string | null
  customerName: string
  customerEmail: string | null
  customerPhone: string | null
  amount: number
  discountAmount: number
  couponCode: string | null
  paymentMethod: string | null
  paymentStatus: string
  status: string
  notes: string | null
  createdAt: string
  posSessionId: string | null
  registerId: string | null
  registerName: string | null
  items: Array<{
    id: string
    type: "service" | "product"
    name: string
    sku: string | null
    quantity: number
    unitPrice: number
    totalPrice: number
    staffName: string | null
  }>
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (!getPermissions(session.role, session.permissions).canManageBookings) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

  const { searchParams } = new URL(request.url)
  const type = searchParams.get("type") || "all"
  const search = searchParams.get("search") || ""
  const customer = searchParams.get("customer") || ""
  const productSearch = searchParams.get("product") || ""
  const source = searchParams.get("source") || ""
  const dateFrom = searchParams.get("dateFrom") || ""
  const dateTo = searchParams.get("dateTo") || ""

  const where: Record<string, unknown> = { businessId: session.businessId }
  if (search) {
    where.OR = [
      { customerName: { contains: search, mode: "insensitive" } },
      { customerEmail: { contains: search, mode: "insensitive" } },
    ]
  }
  if (customer) {
    where.customerName = { contains: customer, mode: "insensitive" }
  }
  if (source) {
    where.source = source
  }
  if (dateFrom || dateTo) {
    const createdAt: Record<string, Date> = {}
    if (dateFrom) createdAt.gte = new Date(dateFrom + "T00:00:00")
    if (dateTo) createdAt.lte = new Date(dateTo + "T23:59:59.999")
    where.createdAt = createdAt
  }

  const statusFilter = searchParams.get("status") || ""

  const [bookings, productSales, parkedBills] = await Promise.all([
    type === "all" || type === "bookings"
      ? prisma.booking.findMany({
          where,
          include: {
            service: { select: { name: true } },
            staff: { select: { name: true } },
            register: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 500,
        })
      : [],
    type === "all" || type === "products"
      ? prisma.productSale.findMany({
          where: {
            ...where,
            ...(productSearch ? { product: { name: { contains: productSearch, mode: "insensitive" } } } : {}),
          },
          include: {
            product: { select: { name: true, sku: true } },
            staff: { select: { name: true } },
            register: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 500,
        })
      : [],
    // Include parked/active bills unless filtering to a specific status that excludes them
    statusFilter !== "completed" && statusFilter !== "refunded"
      ? prisma.parkedBill.findMany({
          where: {
            businessId: session.businessId,
            status: { in: ["parked", "claimed"] },
            ...(dateFrom || dateTo ? { createdAt: { ...(dateFrom ? { gte: new Date(dateFrom + "T00:00:00") } : {}), ...(dateTo ? { lte: new Date(dateTo + "T23:59:59.999") } : {}) } } : {}),
          },
          include: {
            register: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 200,
        })
      : [],
  ])

  const sessionGroups = new Map<string, CombinedSale>()
  const ungrouped: CombinedSale[] = []

  for (const b of bookings) {
    const item = {
      id: b.id,
      type: "service" as const,
      name: b.service?.name || "Service",
      sku: null,
      quantity: 1,
      unitPrice: b.amount || 0,
      totalPrice: b.amount || 0,
      staffName: b.staff?.name || null,
    }

    if (b.posSessionId) {
      if (!sessionGroups.has(b.posSessionId)) {
        sessionGroups.set(b.posSessionId, {
          id: b.posSessionId,
          saleType: "combined",
          source: b.source || null,
          customerName: b.customerName,
          customerEmail: b.customerEmail,
          customerPhone: b.customerPhone,
          amount: 0,
          discountAmount: b.discountAmount || 0,
          couponCode: b.couponCode,
          paymentMethod: null,
          paymentStatus: b.paymentStatus,
          status: b.status,
          notes: b.notes,
          createdAt: b.createdAt.toISOString(),
          posSessionId: b.posSessionId,
          registerId: b.registerId || null,
          registerName: b.registerName || b.register?.name || null,
          items: [],
        })
      }
      const group = sessionGroups.get(b.posSessionId)!
      group.items.push(item)
      group.amount += b.amount || 0
      if (b.discountAmount && b.discountAmount > group.discountAmount) group.discountAmount = b.discountAmount
      if (b.couponCode) group.couponCode = b.couponCode
      if (!group.registerId && b.registerId) { group.registerId = b.registerId; group.registerName = b.registerName || b.register?.name || null }
    } else {
      ungrouped.push({
        id: b.id,
        saleType: "service",
        source: b.source || null,
        customerName: b.customerName,
        customerEmail: b.customerEmail,
        customerPhone: b.customerPhone,
        amount: b.amount || 0,
        discountAmount: b.discountAmount || 0,
        couponCode: b.couponCode,
        paymentMethod: null,
        paymentStatus: b.paymentStatus,
        status: b.status,
        notes: b.notes,
        createdAt: b.createdAt.toISOString(),
        posSessionId: null,
        registerId: b.registerId || null,
        registerName: b.registerName || b.register?.name || null,
        items: [item],
      })
    }
  }

  for (const s of productSales) {
    const item = {
      id: s.id,
      type: "product" as const,
      name: s.product?.name || "Product",
      sku: s.product?.sku || null,
      quantity: s.quantity,
      unitPrice: s.unitPrice,
      totalPrice: s.totalPrice,
      staffName: s.staff?.name || null,
    }

    if (s.posSessionId) {
      if (!sessionGroups.has(s.posSessionId)) {
        sessionGroups.set(s.posSessionId, {
          id: s.posSessionId,
          saleType: "combined",
          source: null,
          customerName: s.customerName,
          customerEmail: s.customerEmail,
          customerPhone: s.customerPhone,
          amount: 0,
          discountAmount: s.discountAmount || 0,
          couponCode: s.couponCode,
          paymentMethod: s.paymentMethod,
          paymentStatus: s.paymentStatus,
          status: "completed",
          notes: s.notes,
          createdAt: s.createdAt.toISOString(),
          posSessionId: s.posSessionId,
          registerId: s.registerId || null,
          registerName: s.registerName || s.register?.name || null,
          items: [],
        })
      }
      const group = sessionGroups.get(s.posSessionId)!
      group.items.push(item)
      group.amount += s.totalPrice
      if (s.discountAmount && s.discountAmount > group.discountAmount) group.discountAmount = s.discountAmount
      if (s.couponCode) group.couponCode = s.couponCode
      if (s.paymentMethod) group.paymentMethod = s.paymentMethod
      if (!group.registerId && s.registerId) { group.registerId = s.registerId; group.registerName = s.registerName || s.register?.name || null }
    } else {
      ungrouped.push({
        id: s.id,
        saleType: "product",
        source: null,
        customerName: s.customerName,
        customerEmail: s.customerEmail,
        customerPhone: s.customerPhone,
        amount: s.totalPrice,
        discountAmount: s.discountAmount || 0,
        couponCode: s.couponCode,
        paymentMethod: s.paymentMethod,
        paymentStatus: s.paymentStatus,
        status: "completed",
        notes: s.notes,
        createdAt: s.createdAt.toISOString(),
        posSessionId: null,
        registerId: s.registerId || null,
        registerName: s.registerName || s.register?.name || null,
        items: [item],
      })
    }
  }

  const all = [...Array.from(sessionGroups.values()), ...ungrouped]

  // Normalize parked bills into CombinedSale format
  for (const pb of parkedBills) {
    const cart = (pb.cartItems as Record<string, unknown>) || {}
    const items = (cart.items || []) as Array<Record<string, unknown>>

    // Apply search/customer filters to parked bills
    const pbCustomerName = (cart.customerName as string) || "Walk-in"
    const pbCustomerEmail = (cart.customerEmail as string) || null
    if (search && !pbCustomerName.toLowerCase().includes(search.toLowerCase()) && !(pbCustomerEmail && pbCustomerEmail.toLowerCase().includes(search.toLowerCase()))) continue
    if (customer && !pbCustomerName.toLowerCase().includes(customer.toLowerCase())) continue

    all.push({
      id: pb.id,
      saleType: "parked",
      source: null,
      customerName: pbCustomerName,
      customerEmail: pbCustomerEmail,
      customerPhone: (cart.customerPhone as string) || null,
      amount: pb.subtotal,
      discountAmount: pb.discountAmount || 0,
      couponCode: pb.couponCode,
      paymentMethod: null,
      paymentStatus: "unpaid",
      status: pb.status,
      notes: pb.notes,
      createdAt: pb.createdAt.toISOString(),
      posSessionId: null,
      registerId: pb.registerId || null,
      registerName: pb.register?.name || null,
      items: items.map((item, idx) => ({
        id: `${pb.id}-item-${idx}`,
        type: ((item.type as string) || "product") as "service" | "product",
        name: (item.name as string) || "Item",
        sku: (item.sku as string) || null,
        quantity: (item.quantity as number) || 1,
        unitPrice: (item.unitPrice as number) || (item.amount as number) || 0,
        totalPrice: (item.amount as number) || ((item.unitPrice as number) || 0) * ((item.quantity as number) || 1),
        staffName: (item.staffName as string) || null,
      })),
    })
  }

    all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    return NextResponse.json({ data: all.slice(0, 200) })
  } catch (e) {
    console.error("Sales API error:", e)
    return NextResponse.json({ data: [] })
  }
}
