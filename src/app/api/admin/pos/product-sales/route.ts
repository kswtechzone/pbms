import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const sales = await prisma.productSale.findMany({
    where: { businessId: session.businessId },
    include: { product: { select: { name: true, sku: true } } },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ data: sales })
}
