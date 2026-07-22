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
  const customerId = searchParams.get("customerId")

  if (!customerId) {
    return NextResponse.json({ error: "customerId is required" }, { status: 400 })
  }

  const customer = await prisma.customer.findFirst({
    where: { id: customerId, businessId: session.businessId },
  })
  if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 })

  const transactions = await prisma.creditTransaction.findMany({
    where: { businessId: session.businessId, customerId },
    orderBy: { createdAt: "desc" },
    take: 100,
  })

  return NextResponse.json({
    data: {
      creditBalance: customer.creditBalance,
      creditLimit: customer.creditLimit,
      transactions,
    },
  })
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageBookings) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { customerId, amount, type, description } = body

    if (!customerId || !amount || !type) {
      return NextResponse.json({ error: "customerId, amount, and type are required" }, { status: 400 })
    }

    if (!["topup", "deduct", "payment", "adjustment"].includes(type)) {
      return NextResponse.json({ error: "Invalid type. Use: topup, deduct, payment, adjustment" }, { status: 400 })
    }

    const customer = await prisma.customer.findFirst({
      where: { id: customerId, businessId: session.businessId },
    })
    if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 })

    const numAmount = Number(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json({ error: "Amount must be a positive number" }, { status: 400 })
    }

    let newBalance = customer.creditBalance

    if (type === "topup") {
      newBalance += numAmount
    } else if (type === "deduct" || type === "payment") {
      if (numAmount > customer.creditBalance) {
        return NextResponse.json({ error: "Insufficient credit balance" }, { status: 400 })
      }
      newBalance -= numAmount
    } else if (type === "adjustment") {
      newBalance = numAmount
    }

    const [transaction] = await prisma.$transaction([
      prisma.creditTransaction.create({
        data: {
          businessId: session.businessId,
          customerId,
          amount: numAmount,
          type,
          description: description || null,
        },
      }),
      prisma.customer.update({
        where: { id: customerId },
        data: { creditBalance: newBalance },
      }),
    ])

    return NextResponse.json({ data: { transaction, creditBalance: newBalance } }, { status: 201 })
  } catch (e) {
    console.error("Credit transaction error:", e)
    return NextResponse.json({ error: "Failed to process credit transaction" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageBookings) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { customerId, creditLimit } = body

    if (!customerId || creditLimit === undefined) {
      return NextResponse.json({ error: "customerId and creditLimit are required" }, { status: 400 })
    }

    const customer = await prisma.customer.update({
      where: { id: customerId },
      data: { creditLimit: Number(creditLimit) },
    })

    return NextResponse.json({ data: { creditLimit: customer.creditLimit } })
  } catch (e) {
    console.error("Credit limit update error:", e)
    return NextResponse.json({ error: "Failed to update credit limit" }, { status: 500 })
  }
}
