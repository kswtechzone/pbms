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
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
      enabledModules: true,
      phone: true,
      email: true,
      address: true,
      city: true,
      state: true,
      country: true,
      postalCode: true,
      website: true,
      tagline: true,
      gstNumber: true,
      currency: true,
      timezone: true,
      primaryColor: true,
      paymentMethods: true,
    },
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
    const {
      name, slug, logo,
      phone, email, address, city, state, country, postalCode,
      website, tagline, gstNumber, currency, timezone, primaryColor, paymentMethods,
    } = body

    const business = await prisma.business.update({
      where: { id: session.businessId },
      data: {
        ...(name !== undefined && { name }),
        ...(slug !== undefined && { slug }),
        ...(logo !== undefined && { logo }),
        ...(phone !== undefined && { phone: phone || null }),
        ...(email !== undefined && { email: email || null }),
        ...(address !== undefined && { address: address || null }),
        ...(city !== undefined && { city: city || null }),
        ...(state !== undefined && { state: state || null }),
        ...(country !== undefined && { country: country || null }),
        ...(postalCode !== undefined && { postalCode: postalCode || null }),
        ...(website !== undefined && { website: website || null }),
        ...(tagline !== undefined && { tagline: tagline || null }),
        ...(gstNumber !== undefined && { gstNumber: gstNumber || null }),
        ...(currency !== undefined && { currency: currency || "USD" }),
        ...(timezone !== undefined && { timezone: timezone || "UTC" }),
        ...(primaryColor !== undefined && { primaryColor: primaryColor || "#6366f1" }),
        ...(paymentMethods !== undefined && { paymentMethods }),
      },
    })

    return NextResponse.json({ data: business })
  } catch {
    return NextResponse.json({ error: "Failed to update business" }, { status: 500 })
  }
}
