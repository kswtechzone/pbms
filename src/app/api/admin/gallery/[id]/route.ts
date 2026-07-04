import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params

  const existing = await prisma.galleryMedia.findFirst({
    where: { id, businessId: session.businessId },
  })
  if (!existing) {
    return NextResponse.json({ error: "Gallery item not found" }, { status: 404 })
  }

  try {
    const body = await request.json()
    const { title, description, imageUrl, category, sortOrder, isActive } = body

    const item = await prisma.galleryMedia.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(category !== undefined && { category }),
        ...(sortOrder !== undefined && { sortOrder }),
        ...(isActive !== undefined && { isActive }),
      },
    })

    return NextResponse.json({ data: item })
  } catch {
    return NextResponse.json({ error: "Failed to update gallery item" }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params

  const existing = await prisma.galleryMedia.findFirst({
    where: { id, businessId: session.businessId },
  })
  if (!existing) {
    return NextResponse.json({ error: "Gallery item not found" }, { status: 404 })
  }

  await prisma.galleryMedia.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
