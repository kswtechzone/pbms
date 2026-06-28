import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSuperAdminSession } from "@/lib/auth"

export async function GET() {
  const session = await getSuperAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      business: { select: { id: true, name: true, slug: true } },
    },
  })

  return NextResponse.json({ data: users })
}
