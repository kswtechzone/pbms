import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession, hashPassword } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET() {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const users = await prisma.user.findMany({
    where: { businessId: session.businessId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    orderBy: { name: "asc" },
  })

  return NextResponse.json({ data: users })
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canManageUsers) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { name, email, password, pin, role } = body

    if (!name || !email || !password || !role) {
      return NextResponse.json({ error: "name, email, password, and role are required" }, { status: 400 })
    }

    const validRoles = ["admin", "manager", "analytics", "cashier"]
    if (!validRoles.includes(role)) {
      return NextResponse.json({ error: `Invalid role. Must be one of: ${validRoles.join(", ")}` }, { status: 400 })
    }

    const existing = await prisma.user.findFirst({
      where: { email, businessId: session.businessId },
    })
    if (existing) {
      return NextResponse.json({ error: "User with this email already exists in your business" }, { status: 409 })
    }

    const user = await prisma.user.create({
      data: {
        businessId: session.businessId,
        name,
        email,
        password: await hashPassword(password),
        pin: pin || null,
        role,
      },
      select: { id: true, name: true, email: true, role: true, permissions: true, pin: true },
    })

    return NextResponse.json({ data: user }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 })
  }
}
