import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { hashPassword } from "@/lib/auth"
import { generateApiKey } from "@/lib/api-key"

export async function POST(request: NextRequest) {
  try {
    const { businessName, slug, name, email, password } = await request.json()

    if (!businessName || !slug || !name || !email || !password) {
      return NextResponse.json(
        { error: "Business name, slug, name, email, and password are required" },
        { status: 400 },
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 },
      )
    }

    const existingSlug = await prisma.business.findUnique({ where: { slug } })
    if (existingSlug) {
      return NextResponse.json({ error: "Business slug already exists" }, { status: 409 })
    }

    const business = await prisma.$transaction(async (tx) => {
      const created = await tx.business.create({
        data: {
          name: businessName,
          slug,
          apiKey: generateApiKey(),
          paymentMethods: [
            { id: "cash", label: "Cash", isActive: true },
            { id: "card", label: "Card", isActive: true },
            { id: "upi", label: "UPI", isActive: true },
            { id: "bank", label: "Bank Transfer", isActive: false },
            { id: "other", label: "Other", isActive: false },
          ],
          users: {
            create: {
              email,
              password: await hashPassword(password),
              name,
              role: "admin",
            },
          },
        },
      })

      await tx.register.create({
        data: {
          businessId: created.id,
          name: "Main Register",
        },
      })

      return created
    })

    return NextResponse.json({ message: "Business created successfully", businessId: business.id }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Failed to create account" }, { status: 500 })
  }
}
