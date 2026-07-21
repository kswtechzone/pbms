import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageRegisters) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const outlets = await prisma.outlet.findMany({
    where: { businessId: session.businessId },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ data: outlets })
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canManageOutlets) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const body = await request.json()
  const { name, code, address, phone } = body
  if (!name?.trim()) return NextResponse.json({ error: "Outlet name is required" }, { status: 400 })

  const outlet = await prisma.outlet.create({
    data: {
      businessId: session.businessId,
      name: name.trim(),
      code: code?.trim() || null,
      address: address?.trim() || null,
      phone: phone?.trim() || null,
    },
  })

  return NextResponse.json({ data: outlet }, { status: 201 })
}
