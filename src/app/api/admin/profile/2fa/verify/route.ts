import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { consumeOtp } from "@/lib/otp"

export async function POST(req: Request) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, otpEnabled: true },
  })

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  const { code, action } = await req.json()

  if (!code || !action) {
    return NextResponse.json({ error: "Code and action are required" }, { status: 400 })
  }

  const valid = await consumeOtp(user.email, code, "2FA_ENABLE")
  if (!valid) {
    return NextResponse.json({ error: "Invalid or expired OTP" }, { status: 400 })
  }

  const enable = action === "enable"

  await prisma.user.update({
    where: { id: user.id },
    data: { otpEnabled: enable },
  })

  return NextResponse.json({ otpEnabled: enable, message: enable ? "2FA enabled" : "2FA disabled" })
}
