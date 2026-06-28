import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSuperAdminSession } from "@/lib/auth"

export async function GET() {
  const session = await getSuperAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const [
    totalBusinesses,
    totalUsers,
    totalStaff,
    totalServices,
    totalBookings,
    totalRevenue,
    pendingBookings,
    recentBusinesses,
  ] = await Promise.all([
    prisma.business.count(),
    prisma.user.count(),
    prisma.staff.count(),
    prisma.service.count(),
    prisma.booking.count(),
    prisma.booking.aggregate({ _sum: { amount: true }, where: { paymentStatus: "paid" } }),
    prisma.booking.count({ where: { status: "pending" } }),
    prisma.business.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { bookings: true, users: true, services: true } },
      },
    }),
  ])

  return NextResponse.json({
    data: {
      totalBusinesses,
      totalUsers,
      totalStaff,
      totalServices,
      totalBookings,
      totalRevenue: totalRevenue._sum.amount ?? 0,
      pendingBookings,
      recentBusinesses,
    },
  })
}
