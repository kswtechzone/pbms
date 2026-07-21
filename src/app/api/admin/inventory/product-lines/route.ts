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
      { description: { contains: search, mode: "insensitive" } },
    ]
  }
  if (category) where.category = category

  const lines = await prisma.productLine.findMany({
    where,
    include: {
      products: {
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ data: lines })
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { name, description, imageUrl, category, isActive } = body

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const line = await prisma.productLine.create({
      data: {
        businessId: session.businessId,
        name,
        description: description || null,
        imageUrl: imageUrl || null,
        category: category || null,
        isActive: isActive !== false,
      },
    })

    return NextResponse.json({ data: line }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to create product line" }, { status: 500 })
  }
}
