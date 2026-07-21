import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { comparePassword, signToken } from "@/lib/auth"

export async function POST(request: NextRequest) {
  try {
    const { email, password, registerName } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 },
      )
    }

    const user = await prisma.user.findFirst({
      where: { email },
      include: { business: true },
    })

    if (!user) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 },
      )
    }

    const valid = await comparePassword(password, user.password)
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 },
      )
    }

    const userData = await prisma.user.findUnique({
      where: { id: user.id },
      select: { permissions: true },
    })

    const token = signToken({
      userId: user.id,
      businessId: user.businessId,
      role: user.role,
      permissions: userData?.permissions as Record<string, boolean> | null | undefined,
      userSelected: false,
    })

    const userAgent = request.headers.get("user-agent") || null
    const ipAddress = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || null

    try {
      await prisma.loginSession.create({
        data: {
          businessId: user.businessId,
          userId: user.id,
          registerName: registerName || null,
          userAgent,
          ipAddress,
        },
      })
    } catch (sessionErr) {
      console.error("Failed to create login session:", sessionErr)
    }

    const response = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        business: { id: user.business.id, name: user.business.name, slug: user.business.slug },
      },
    })

    response.cookies.set("kswms_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    })

    return response
  } catch (e) {
    console.error("Login error:", e)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
