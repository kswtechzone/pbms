import jwt from "jsonwebtoken"
import bcrypt from "bcryptjs"
import { cookies } from "next/headers"

const JWT_SECRET = process.env.JWT_SECRET || "kswms-dev-secret-change-in-production"

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

// Regular admin token
export function signToken(payload: { userId: string; businessId: string; role: string; permissions?: Record<string, boolean> | null; userSelected?: boolean }) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "24h" })
}

export function verifyToken(token: string) {
  return jwt.verify(token, JWT_SECRET) as { userId: string; businessId: string; role: string; permissions?: Record<string, boolean> | null; userSelected?: boolean }
}

// Superadmin token
export function signSuperAdminToken(payload: { id: string; email: string }) {
  return jwt.sign({ ...payload, type: "superadmin" }, JWT_SECRET, { expiresIn: "24h" })
}

export function verifySuperAdminToken(token: string) {
  const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string; type: string }
  if (decoded.type !== "superadmin") throw new Error("Not a superadmin token")
  return decoded
}

export async function getSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get("kswms_token")?.value
  if (!token) return null
  try {
    return verifyToken(token)
  } catch {
    return null
  }
}

export async function getSuperAdminSession() {
  const cookieStore = await cookies()
  const token = cookieStore.get("kswms_sa_token")?.value
  if (!token) return null
  try {
    return verifySuperAdminToken(token)
  } catch {
    return null
  }
}
