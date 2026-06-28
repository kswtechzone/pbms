import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSuperAdminSession, hashPassword } from "@/lib/auth"
import { generateApiKey } from "@/lib/api-key"

export async function GET() {
  const session = await getSuperAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const businesses = await prisma.business.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { bookings: true, users: true, services: true, staff: true } },
    },
  })

  return NextResponse.json({ data: businesses })
}

export async function POST(request: NextRequest) {
  const session = await getSuperAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { name, slug, adminEmail, adminPassword, adminName } = await request.json()

    if (!name || !slug || !adminEmail || !adminPassword) {
      return NextResponse.json(
        { error: "Business name, slug, admin email, and password are required" },
        { status: 400 },
      )
    }

    const existingSlug = await prisma.business.findUnique({ where: { slug } })
    if (existingSlug) {
      return NextResponse.json({ error: "Business slug already exists" }, { status: 409 })
    }

    const [business] = await prisma.$transaction(async (tx) => {
      const b = await tx.business.create({
        data: {
          name,
          slug,
          apiKey: generateApiKey(),
          users: {
            create: {
              email: adminEmail,
              password: await hashPassword(adminPassword),
              name: adminName || "Admin",
              role: "admin",
            },
          },
        },
      })
      return [b]
    })

    return NextResponse.json({ data: business }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to create business" }, { status: 500 })
  }
}
