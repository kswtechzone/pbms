import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"

export function generateOtpCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000))
}

export function hashOtp(code: string): Promise<string> {
  return bcrypt.hash(code, 10)
}

export function verifyOtpCode(code: string, hash: string): Promise<boolean> {
  return bcrypt.compare(code, hash)
}

export async function createOtp(
  email: string,
  type: string,
  userId?: string,
  superAdminId?: string,
): Promise<string> {
  await prisma.otpCode.updateMany({
    where: { email, type, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  })

  const code = generateOtpCode()
  const hashed = await hashOtp(code)

  await prisma.otpCode.create({
    data: {
      email,
      code: hashed,
      type,
      userId,
      superAdminId,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  })

  return code
}

export async function consumeOtp(
  email: string,
  code: string,
  type: string,
): Promise<boolean> {
  const records = await prisma.otpCode.findMany({
    where: {
      email,
      type,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
    take: 1,
  })

  if (records.length === 0) return false

  const record = records[0]
  const valid = await verifyOtpCode(code, record.code)
  if (!valid) return false

  await prisma.otpCode.update({
    where: { id: record.id },
    data: { usedAt: new Date() },
  })

  return true
}
