import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET() {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const items = await prisma.galleryMedia.findMany({
    where: { businessId: session.businessId },
    orderBy: { sortOrder: "asc" },
  })

  return NextResponse.json({ data: items })
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageServices) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { title, description, imageUrl, category, sortOrder, isActive } = body

    if (!title || !imageUrl) {
      return NextResponse.json({ error: "Title and imageUrl are required" }, { status: 400 })
    }

    const item = await prisma.galleryMedia.create({
      data: {
        businessId: session.businessId,
        title,
        description,
        imageUrl,
        category,
        sortOrder: sortOrder ?? 0,
        isActive: isActive ?? true,
      },
    })

    return NextResponse.json({ data: item }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to create gallery item" }, { status: 500 })
  }
}
