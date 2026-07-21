import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

const FUNDAMENTAL_MODULES = ["dashboard", "services", "staff"]
const VALID_OPTIONAL_MODULES = ["bookings", "gallery", "pos", "attendance", "users", "inventory", "coupons"] as const

export async function POST(request: NextRequest) {
  try {
    const { businessId, modules } = await request.json()

    if (!businessId || !Array.isArray(modules)) {
      return NextResponse.json(
        { error: "businessId and modules array are required" },
        { status: 400 },
      )
    }

    const invalid = modules.filter((m: string) => !VALID_OPTIONAL_MODULES.includes(m as typeof VALID_OPTIONAL_MODULES[number]))
    if (invalid.length > 0) {
      return NextResponse.json(
        { error: `Invalid modules: ${invalid.join(", ")}` },
        { status: 400 },
      )
    }

    const business = await prisma.business.findUnique({ where: { id: businessId } })
    if (!business) {
      return NextResponse.json({ error: "Business not found" }, { status: 404 })
    }

    const enabledModules = [...FUNDAMENTAL_MODULES, ...modules]

    await prisma.business.update({
      where: { id: businessId },
      data: { enabledModules },
    })

    return NextResponse.json({ message: "Services saved successfully" })
  } catch {
    return NextResponse.json({ error: "Failed to save services" }, { status: 500 })
  }
}
