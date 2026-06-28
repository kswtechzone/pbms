import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { resolveBusinessFromHeaders } from "@/lib/business"

export async function GET(request: NextRequest) {
  const lookupId = await resolveBusinessFromHeaders(
    request.headers.get("X-Business-ID"),
    request.headers.get("X-API-Key"),
  )
  if (!lookupId) {
    return NextResponse.json({ error: "Business not found. Provide X-Business-ID or X-API-Key header." }, { status: 404 })
  }

  const services = await prisma.service.findMany({
    where: {
      businessId: lookupId,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      durationMinutes: true,
      category: true,
    },
    orderBy: { category: "asc" },
  })

  return NextResponse.json({ data: services })
}
