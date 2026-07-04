import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSuperAdminSession } from "@/lib/auth"

export async function GET() {
  const session = await getSuperAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const admin = await prisma.superAdmin.findUnique({
    where: { id: session.id },
    select: { id: true, name: true, email: true, createdAt: true, otpEnabled: true },
  })

  if (!admin) {
    return NextResponse.json({ error: "Admin not found" }, { status: 404 })
  }

  return NextResponse.json({
    data: {
      ...admin,
      role: "Superadmin",
      type: "superadmin",
    },
  })
}
