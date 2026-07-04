import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { resolveBusinessFromHeaders } from "@/lib/business"

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const lookupId = await resolveBusinessFromHeaders(
    request.headers.get("X-Business-ID") || searchParams.get("business_id"),
    request.headers.get("X-API-Key"),
    request.headers.get("host"),
  )
  if (!lookupId) {
    return NextResponse.json({ error: "Business not found. Provide X-Business-ID header, X-API-Key header, or business_id query parameter." }, { status: 404 })
  }

  const staff = await prisma.staff.findMany({
    where: { businessId: lookupId, isActive: true },
    select: {
      id: true,
      name: true,
      role: true,
      schedule: true,
      staffServices: {
        select: {
          service: {
            select: { id: true, name: true, durationMinutes: true, price: true },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  })

  const result = staff.map((s) => ({
    id: s.id,
    name: s.name,
    role: s.role,
    schedule: s.schedule,
    services: s.staffServices.map((ss) => ss.service),
  }))

  return NextResponse.json({ data: result })
}
