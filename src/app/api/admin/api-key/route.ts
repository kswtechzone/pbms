import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { generateApiKey } from "@/lib/api-key"

export async function GET() {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const business = await prisma.business.findUnique({
    where: { id: session.businessId },
    select: { apiKey: true },
  })

  if (!business) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 })
  }

  return NextResponse.json({ data: { apiKey: business.apiKey } })
}

export async function POST() {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const newKey = generateApiKey()

  const business = await prisma.business.update({
    where: { id: session.businessId },
    data: { apiKey: newKey },
    select: { apiKey: true },
  })

  return NextResponse.json({ data: { apiKey: business.apiKey } })
}
