import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const employeeId = request.nextUrl.searchParams.get("employeeId")
  if (!employeeId) {
    return NextResponse.json({ error: "employeeId is required" }, { status: 400 })
  }

  const staff = await prisma.staff.findFirst({
    where: { employeeId, businessId: session.businessId },
    select: { id: true, name: true, employeeId: true, role: true },
  })

  if (!staff) {
    return NextResponse.json({ error: "Staff not found" }, { status: 404 })
  }

  return NextResponse.json({ data: staff })
}
