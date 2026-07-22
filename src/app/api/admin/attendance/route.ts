import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { getPermissions } from "@/lib/permissions"

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const date = searchParams.get("date")
  const staffId = searchParams.get("staffId")

  const perms = getPermissions(session.role, session.permissions)

  if (staffId) {
    const staff = await prisma.staff.findFirst({
      where: { id: staffId, businessId: session.businessId },
      select: { id: true, name: true, role: true, employeeId: true },
    })
    if (!staff) {
      return NextResponse.json({ error: "Staff not found" }, { status: 404 })
    }

    const where: Record<string, unknown> = { businessId: session.businessId, staffId }
    if (date) {
      const [y, m, d] = date.split("-").map(Number)
      const start = new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0))
      const end = new Date(Date.UTC(y, m - 1, d + 1, 0, 0, 0, 0))
      where.date = { gte: start, lt: end }
    }

    const records = await prisma.attendance.findMany({ where, orderBy: { checkIn: "desc" } })
    const data = records.map((r) => ({ ...r, staff }))

    return NextResponse.json({ data })
  }

  if (!perms.canViewAttendance) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const where: Record<string, unknown> = { businessId: session.businessId }
  if (date) {
    const [y, m, d] = date.split("-").map(Number)
    const start = new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0))
    const end = new Date(Date.UTC(y, m - 1, d + 1, 0, 0, 0, 0))
    where.date = { gte: start, lt: end }
  }

  const [records, allStaff] = await Promise.all([
    prisma.attendance.findMany({ where, orderBy: { checkIn: "desc" } }),
    prisma.staff.findMany({
      where: { businessId: session.businessId },
      select: { id: true, name: true, role: true, employeeId: true },
    }),
  ])

  const staffMap = new Map(allStaff.map((s) => [s.id, s]))
  const data = records.map((r) => ({
    ...r,
    staff: staffMap.get(r.staffId) || { id: r.staffId, name: "Unknown", role: null, employeeId: null },
  }))

  return NextResponse.json({ data })
}

export async function POST(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!getPermissions(session.role, session.permissions).canViewAttendance) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { staffId, action } = body

    if (!staffId || !action) {
      return NextResponse.json({ error: "staffId and action are required" }, { status: 400 })
    }

    const staff = await prisma.staff.findFirst({
      where: { id: staffId, businessId: session.businessId },
    })
    if (!staff) {
      return NextResponse.json({ error: "Staff not found" }, { status: 404 })
    }

    const now = new Date()
    const todayStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0))
    const todayEnd = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999))

    const validActions = ["checkin", "checkout", "lunch-start", "lunch-end"]
    if (!validActions.includes(action)) {
      return NextResponse.json({ error: "Invalid action. Use: checkin, checkout, lunch-start, lunch-end" }, { status: 400 })
    }

    const todayRecord = await prisma.attendance.findFirst({
      where: {
        staffId,
        businessId: session.businessId,
        date: { gte: todayStart, lte: todayEnd },
      },
    })

    if (action === "checkin") {
      if (todayRecord) {
        return NextResponse.json({ error: "Already checked in today" }, { status: 409 })
      }

      const record = await prisma.attendance.create({
        data: {
          businessId: session.businessId,
          staffId,
          date: now,
          checkIn: now,
        },
        include: { staff: { select: { id: true, name: true } } },
      })

      return NextResponse.json({ data: record }, { status: 201 })
    }

    if (!todayRecord) {
      return NextResponse.json({ error: "No check-in record found for today" }, { status: 404 })
    }

    if (action === "checkout") {
      if (todayRecord.checkOut) {
        return NextResponse.json({ error: "Already checked out today" }, { status: 409 })
      }

      const updated = await prisma.attendance.update({
        where: { id: todayRecord.id },
        data: { checkOut: now },
        include: { staff: { select: { id: true, name: true } } },
      })

      return NextResponse.json({ data: updated })
    }

    if (action === "lunch-start") {
      if (todayRecord.lunchStart && !todayRecord.lunchEnd) {
        return NextResponse.json({ error: "Already on lunch break" }, { status: 409 })
      }

      const updated = await prisma.attendance.update({
        where: { id: todayRecord.id },
        data: { lunchStart: now },
        include: { staff: { select: { id: true, name: true } } },
      })

      return NextResponse.json({ data: updated })
    }

    if (action === "lunch-end") {
      if (!todayRecord.lunchStart) {
        return NextResponse.json({ error: "No lunch break started" }, { status: 409 })
      }
      if (todayRecord.lunchEnd) {
        return NextResponse.json({ error: "Lunch break already ended" }, { status: 409 })
      }

      const updated = await prisma.attendance.update({
        where: { id: todayRecord.id },
        data: { lunchEnd: now },
        include: { staff: { select: { id: true, name: true } } },
      })

      return NextResponse.json({ data: updated })
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (e) {
    console.error("Attendance POST error:", e)
    return NextResponse.json({ error: "Failed to process attendance" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!getPermissions(session.role, session.permissions).canViewAttendance) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { id, checkIn, checkOut, lunchStart, lunchEnd } = body

    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 })

    const existing = await prisma.attendance.findFirst({
      where: { id, businessId: session.businessId },
    })
    if (!existing) return NextResponse.json({ error: "Record not found" }, { status: 404 })

    const updated = await prisma.attendance.update({
      where: { id },
      data: {
        checkIn: checkIn !== undefined ? new Date(checkIn) : undefined,
        checkOut: checkOut !== undefined ? (checkOut ? new Date(checkOut) : null) : undefined,
        lunchStart: lunchStart !== undefined ? (lunchStart ? new Date(lunchStart) : null) : undefined,
        lunchEnd: lunchEnd !== undefined ? (lunchEnd ? new Date(lunchEnd) : null) : undefined,
      },
      include: { staff: { select: { id: true, name: true, role: true, employeeId: true } } },
    })

    return NextResponse.json({ data: updated })
  } catch (e) {
    console.error("Attendance PATCH error:", e)
    return NextResponse.json({ error: "Failed to update" }, { status: 500 })
  }
}
