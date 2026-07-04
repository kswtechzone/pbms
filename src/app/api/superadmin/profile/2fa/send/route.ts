import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSuperAdminSession } from "@/lib/auth"
import { createOtp } from "@/lib/otp"
import { sendOtpEmail } from "@/lib/email"

export async function POST() {
  const session = await getSuperAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const admin = await prisma.superAdmin.findUnique({
    where: { id: session.id },
    select: { id: true, name: true, email: true },
  })

  if (!admin) {
    return NextResponse.json({ error: "Admin not found" }, { status: 404 })
  }

  const otp = await createOtp(admin.email, "2FA_ENABLE", undefined, admin.id)
  const sent = await sendOtpEmail(admin.email, admin.name, otp)

  if (!sent) {
    return NextResponse.json({ error: "Failed to send OTP" }, { status: 500 })
  }

  return NextResponse.json({ message: "OTP sent to your email" })
}
