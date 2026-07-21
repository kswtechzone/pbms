import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await params
  const line = await prisma.productLine.findFirst({
    where: { id, businessId: session.businessId },
    include: { products: { orderBy: { createdAt: "desc" } } },
  })

  if (!line) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json({ data: line })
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
    const { name, description, imageUrl, category, isActive } = body

    const existing = await prisma.productLine.findFirst({
      where: { id, businessId: session.businessId },
    })
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

    const line = await prisma.productLine.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description: description || null }),
        ...(imageUrl !== undefined && { imageUrl: imageUrl || null }),
        ...(category !== undefined && { category: category || null }),
        ...(isActive !== undefined && { isActive }),
      },
    })

    return NextResponse.json({ data: line })
  } catch {
    return NextResponse.json({ error: "Failed to update product line" }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const existing = await prisma.productLine.findFirst({
    where: { id, businessId: session.businessId },
  })
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await prisma.productLine.delete({ where: { id } })
  return NextResponse.json({ message: "Deleted" })
}
