import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { createOtp } from "@/lib/otp"
import { sendOtpEmail } from "@/lib/email"

export async function POST() {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true },
  })

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  const otp = await createOtp(user.email, "2FA_ENABLE", user.id)
  const sent = await sendOtpEmail(user.email, user.name, otp)

  if (!sent) {
    return NextResponse.json({ error: "Failed to send OTP" }, { status: 500 })
  }

  return NextResponse.json({ message: "OTP sent to your email" })
}
