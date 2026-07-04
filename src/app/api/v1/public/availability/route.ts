import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { resolveBusinessFromHeaders } from "@/lib/business"

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

export async function GET(request: NextRequest) {
  const qParams = request.nextUrl.searchParams
  const lookupId = await resolveBusinessFromHeaders(
    request.headers.get("X-Business-ID") || qParams.get("business_id"),
    request.headers.get("X-API-Key"),
    request.headers.get("host"),
  )
  if (!lookupId) {
    return NextResponse.json({ error: "Business not found. Provide X-Business-ID header, X-API-Key header, or business_id query parameter." }, { status: 404 })
  }

  const { searchParams } = new URL(request.url)
  const date = searchParams.get("date")
  const serviceId = searchParams.get("serviceId")
  const staffId = searchParams.get("staffId")

  if (!date) {
    return NextResponse.json({ error: "date query parameter is required (YYYY-MM-DD)" }, { status: 400 })
  }

  const selectedDate = new Date(`${date}T00:00:00`)
  const dayName = DAY_NAMES[selectedDate.getDay()]

  const staffFilter: any = { businessId: lookupId, isActive: true }
  if (staffId) staffFilter.id = staffId
  if (serviceId) {
    staffFilter.staffServices = { some: { serviceId } }
  }

  const staffMembers = await prisma.staff.findMany({
    where: staffFilter,
    select: {
      id: true,
      name: true,
      schedule: true,
    },
  })

  const dayStart = new Date(`${date}T00:00:00`)
  const dayEnd = new Date(`${date}T23:59:59`)

  const existingBookings = await prisma.booking.findMany({
    where: {
      businessId: lookupId,
      appointmentTime: { gte: dayStart, lte: dayEnd },
      status: { notIn: ["cancelled"] },
    },
    select: {
      staffId: true,
      appointmentTime: true,
      durationMinutes: true,
    },
  })

  const bookingsByStaff: Record<string, { start: Date; end: Date }[]> = {}
  for (const b of existingBookings) {
    if (!b.staffId) continue
    if (!bookingsByStaff[b.staffId]) bookingsByStaff[b.staffId] = []
    bookingsByStaff[b.staffId].push({
      start: b.appointmentTime,
      end: new Date(b.appointmentTime.getTime() + (b.durationMinutes || 60) * 60000),
    })
  }

  function parseSchedule(schedule: unknown): { day: string; start: string; end: string }[] {
    if (Array.isArray(schedule)) return schedule as { day: string; start: string; end: string }[]
    if (typeof schedule === "string") {
      try { return JSON.parse(schedule) as { day: string; start: string; end: string }[] } catch { return [] }
    }
    return []
  }

  const result = staffMembers
    .filter((s) => {
      if (!s.schedule) return false
      const schedule = parseSchedule(s.schedule)
      return schedule.some((slot) => slot.day === dayName)
    })
    .map((s) => {
      const schedule = parseSchedule(s.schedule)
      const daySchedule = schedule.find((slot) => slot.day === dayName)!

      const workStart = new Date(`${date}T${daySchedule.start}:00`)
      const workEnd = new Date(`${date}T${daySchedule.end}:00`)

      const busySlots = bookingsByStaff[s.id] || []

      const slots: { time: string; available: boolean }[] = []
      let cursor = new Date(workStart)

      while (cursor < workEnd) {
        const slotEnd = new Date(cursor.getTime() + 30 * 60000)
        const isBusy = busySlots.some(
          (busy) => cursor < busy.end && slotEnd > busy.start,
        )

        slots.push({
          time: cursor.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }),
          available: !isBusy,
        })

        cursor = slotEnd
      }

      return {
        staffId: s.id,
        staffName: s.name,
        date,
        slots,
      }
    })

  return NextResponse.json({ data: result })
}
