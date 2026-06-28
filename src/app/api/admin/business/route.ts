import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET() {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const business = await prisma.business.findUnique({
    where: { id: session.businessId },
    select: { id: true, name: true, slug: true, logo: true },
  })

  return NextResponse.json({ data: business })
}

export async function PUT(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageBusiness) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { name, slug, logo } = body

    const business = await prisma.business.update({
      where: { id: session.businessId },
      data: {
        ...(name !== undefined && { name }),
        ...(slug !== undefined && { slug }),
        ...(logo !== undefined && { logo }),
      },
    })

    return NextResponse.json({ data: business })
  } catch {
    return NextResponse.json({ error: "Failed to update business" }, { status: 500 })
  }
}
