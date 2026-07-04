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

  const items = await prisma.galleryMedia.findMany({
    where: {
      businessId: lookupId,
      isActive: true,
    },
    select: {
      id: true,
      title: true,
      description: true,
      imageUrl: true,
      category: true,
      sortOrder: true,
    },
    orderBy: { sortOrder: "asc" },
  })

  return NextResponse.json({ data: items })
}
