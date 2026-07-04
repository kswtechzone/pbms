import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSuperAdminSession } from "@/lib/auth"
import { consumeOtp } from "@/lib/otp"

export async function POST(req: Request) {
  const session = await getSuperAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const admin = await prisma.superAdmin.findUnique({
    where: { id: session.id },
    select: { id: true, email: true, otpEnabled: true },
  })

  if (!admin) {
    return NextResponse.json({ error: "Admin not found" }, { status: 404 })
  }

  const { code, action } = await req.json()

  if (!code || !action) {
    return NextResponse.json({ error: "Code and action are required" }, { status: 400 })
  }

  const valid = await consumeOtp(admin.email, code, "2FA_ENABLE")
  if (!valid) {
    return NextResponse.json({ error: "Invalid or expired OTP" }, { status: 400 })
  }

  const enable = action === "enable"

  await prisma.superAdmin.update({
    where: { id: admin.id },
    data: { otpEnabled: enable },
  })

  return NextResponse.json({ otpEnabled: enable, message: enable ? "2FA enabled" : "2FA disabled" })
}
