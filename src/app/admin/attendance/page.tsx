"use client"

import { useEffect, useState, useRef, useCallback, type FormEvent } from "react"
import {
  LogIn, LogOut, Coffee, UtensilsCrossed, Clock, UserCheck, Search, ArrowLeft,
  AlertTriangle, CalendarDays, ChevronLeft, ChevronRight, Pencil, X,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface StaffMember {
  id: string
  name: string
  role: string | null
  employeeId: string
}

interface AttendanceRecord {
  id?: string
  staffId?: string
  date?: string
  checkIn: string | null
  checkOut: string | null
  lunchStart: string | null
  lunchEnd: string | null
  staff?: StaffMember
}

interface LookedUpStaff {
  id: string
  name: string
  employeeId: string
  role: string | null
}

const TIMEZONE_MAP: Record<string, string> = {
  "Kathmandu, Nepal": "Asia/Kathmandu",
  "Delhi, India": "Asia/Kolkata",
  "Dubai, UAE": "Asia/Dubai",
  "London, UK": "Europe/London",
  "New York, USA": "America/New_York",
  "Los Angeles, USA": "America/Los_Angeles",
  "Sydney, Australia": "Australia/Sydney",
  "Tokyo, Japan": "Asia/Tokyo",
  "Singapore": "Asia/Singapore",
  "Bangkok, Thailand": "Asia/Bangkok",
}

function getBusinessTimezone(): string {
  try {
    const tz = sessionStorage.getItem("kswms_business_timezone") || "Kathmandu, Nepal"
    return TIMEZONE_MAP[tz] || "Asia/Kathmandu"
  } catch {
    return "Asia/Kathmandu"
  }
}

function fmt(t: string | null) {
  if (!t) return null
  try {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: getBusinessTimezone(),
    }).format(new Date(t))
  } catch {
    return new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
  }
}

function toLocalDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

const MANAGER_ROLES = ["admin", "manager"]

export default function AttendancePage() {
  const [userRole, setUserRole] = useState<string | null>(null)
  const [isManager, setIsManager] = useState(false)

  // Kiosk state
  const [employeeId, setEmployeeId] = useState("")
  const [step, setStep] = useState<"idle" | "loading" | "error" | "success">("idle")
  const [staff, setStaff] = useState<LookedUpStaff | null>(null)
  const [kioskRecord, setKioskRecord] = useState<AttendanceRecord | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Management view state
  const [allRecords, setAllRecords] = useState<AttendanceRecord[]>([])
  const [staffList, setStaffList] = useState<StaffMember[]>([])
  const [loadingMgmt, setLoadingMgmt] = useState(true)
  const [errorMgmt, setErrorMgmt] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [calendarMonth, setCalendarMonth] = useState(new Date())

  const dateStr = toLocalDateStr(selectedDate)

  useEffect(() => {
    const stored = sessionStorage.getItem("kswms_current_user")
    if (stored) {
      const u = JSON.parse(stored)
      setUserRole(u.role)
      setIsManager(MANAGER_ROLES.includes(u.role))
    }
  }, [])

  // Kiosk actions
  async function handleLookup(e?: FormEvent) {
    e?.preventDefault()
    const id = employeeId.trim().toUpperCase()
    if (!id) return

    setStep("loading")
    setStaff(null)
    setKioskRecord(null)
    setMessage(null)

    try {
      const lookupRes = await fetch(`/api/admin/staff/lookup?employeeId=${encodeURIComponent(id)}`)
      if (!lookupRes.ok) {
        const err = await lookupRes.json()
        setMessage(err.error || "Staff not found")
        setStep("error")
        return
      }

      const { data: found } = await lookupRes.json()
      setStaff(found)

      const today = new Date()
      const todayStr = toLocalDateStr(today)
      const attRes = await fetch(`/api/admin/attendance?date=${todayStr}&staffId=${found.id}`)
      const attData = await attRes.json()
      setKioskRecord(attData.data?.[0] || null)

      setStep("success")
    } catch {
      setMessage("Failed to look up staff")
      setStep("error")
    }
  }

  function resetKiosk() {
    setEmployeeId("")
    setStep("idle")
    setStaff(null)
    setKioskRecord(null)
    setMessage(null)
    inputRef.current?.focus()
  }

  async function handleKioskAction(action: string) {
    if (!staff) return
    setActionLoading(action)
    setMessage(null)

    try {
      const res = await fetch("/api/admin/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffId: staff.id, action }),
      })

      if (!res.ok) {
        const err = await res.json()
        setMessage(err.error || "Action failed")
        return
      }

      const { data } = await res.json()
      setKioskRecord({
        checkIn: data.checkIn,
        checkOut: data.checkOut,
        lunchStart: data.lunchStart,
        lunchEnd: data.lunchEnd,
      })

      if (isManager) {
        const updated = await fetchAttendance(dateStr)
        setAllRecords(updated)
      }
    } catch {
      setMessage("Failed to process action")
    } finally {
      setActionLoading(null)
    }
  }

  const isCheckedIn = !!kioskRecord?.checkIn && !kioskRecord?.checkOut
  const isCheckedOut = !!kioskRecord?.checkOut
  const isOnLunch = !!kioskRecord?.lunchStart && !kioskRecord?.lunchEnd

  // Management data fetching
  const fetchAttendance = useCallback(async (date?: string) => {
    try {
      const url = date ? `/api/admin/attendance?date=${date}` : "/api/admin/attendance"
      const res = await fetch(url)
      if (res.ok) return (await res.json()).data || []
      const err = await res.json()
      setErrorMgmt(err.error || "Failed to load attendance")
      return []
    } catch {
      setErrorMgmt("Failed to load attendance data")
      return []
    }
  }, [])

  useEffect(() => {
    if (!isManager) return
    async function fetchData() {
      setLoadingMgmt(true)
      setErrorMgmt(null)
      try {
        const [attendanceData, staffRes] = await Promise.all([
          fetchAttendance(dateStr),
          fetch("/api/admin/staff"),
        ])
        setAllRecords(attendanceData)
        if (staffRes.ok) setStaffList((await staffRes.json()).data || [])
      } catch {
        setErrorMgmt("Failed to load data")
      } finally {
        setLoadingMgmt(false)
      }
    }
    fetchData()
  }, [dateStr, fetchAttendance, isManager])

  // Calendar helpers
  function getRecord(staffId: string) {
    return allRecords.find((r) => r.staffId === staffId) || null
  }

  function getDayStatus(staffId: string, day: Date) {
    const dayStr = toLocalDateStr(day)
    const rec = allRecords.find((r) => {
      if (r.staffId !== staffId || !r.date) return false
      const d = new Date(r.date)
      return toLocalDateStr(d) === dayStr
    })
    if (!rec) return "absent"
    if (rec.checkOut) return "completed"
    if (rec.lunchStart && !rec.lunchEnd) return "lunch"
    if (rec.checkIn) return "present"
    return "absent"
  }

  function navigateMonth(delta: number) {
    const d = new Date(calendarMonth)
    d.setMonth(d.getMonth() + delta)
    setCalendarMonth(d)
  }

  function getCalendarDays() {
    const year = calendarMonth.getFullYear()
    const month = calendarMonth.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const startPad = firstDay.getDay()
    const days: (Date | null)[] = []
    for (let i = 0; i < startPad; i++) days.push(null)
    for (let d = 1; d <= lastDay.getDate(); d++) days.push(new Date(year, month, d))
    return days
  }

  function toInputValue(isoStr: string | null) {
    if (!isoStr) return ""
    const d = new Date(isoStr)
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
  }

  function toIsoFromInput(timeVal: string, dateStr: string): string | null {
    if (!timeVal) return null
    const [h, m] = timeVal.split(":").map(Number)
    const d = new Date(dateStr + "T00:00:00")
    d.setHours(h, m, 0, 0)
    return d.toISOString()
  }

  async function handleEditSave() {
    if (!editRecord?.id) return
    setEditLoading(true)
    try {
      const res = await fetch("/api/admin/attendance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editRecord.id,
          checkIn: toIsoFromInput(editValues.checkIn, dateStr),
          checkOut: toIsoFromInput(editValues.checkOut, dateStr),
          lunchStart: toIsoFromInput(editValues.lunchStart, dateStr),
          lunchEnd: toIsoFromInput(editValues.lunchEnd, dateStr),
        }),
      })
      if (res.ok) {
        setEditRecord(null)
        const updated = await fetchAttendance(dateStr)
        setAllRecords(updated)
      }
    } finally {
      setEditLoading(false)
    }
  }

  const today = new Date()
  const isToday = toLocalDateStr(selectedDate) === toLocalDateStr(today)

  const checkedIn = staffList.filter((s) => {
    const r = getRecord(s.id)
    return r?.checkIn && !r?.checkOut
  })
  const onLunch = staffList.filter((s) => {
    const r = getRecord(s.id)
    return r?.lunchStart && !r?.lunchEnd
  })

  const [editRecord, setEditRecord] = useState<AttendanceRecord | null>(null)
  const [editValues, setEditValues] = useState({ checkIn: "", checkOut: "", lunchStart: "", lunchEnd: "" })
  const [editLoading, setEditLoading] = useState(false)

  const kioskContent = (
    <>
      {step !== "success" && (
        <form onSubmit={handleLookup} className="rounded-xl border border-border bg-card p-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="employeeId" className="block text-xs font-medium text-secondary-text mb-1.5">
                Employee ID
              </label>
              <input
                ref={inputRef}
                id="employeeId"
                type="text"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value.toUpperCase())}
                placeholder="EMP001"
                className="w-full rounded-lg border border-border bg-input px-4 py-3 text-center text-lg font-mono font-bold tracking-widest text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                disabled={step === "loading"}
                autoFocus
              />
            </div>

            {message && (
              <div className="rounded-lg bg-danger-bg px-4 py-2.5 text-sm text-danger">{message}</div>
            )}

            <button
              type="submit"
              disabled={!employeeId.trim() || step === "loading"}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3 text-sm font-semibold text-white transition-all hover:bg-primary-dark disabled:opacity-50"
            >
              {step === "loading" ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              Find My Record
            </button>
          </div>
        </form>
      )}

      {step === "success" && staff && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-border bg-page/50 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className={cn(
                "flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold",
                isCheckedOut && "bg-danger-bg text-danger",
                isOnLunch && "bg-warning-bg text-warning",
                isCheckedIn && "bg-success-bg text-success",
                !kioskRecord && "bg-page text-muted-text",
              )}>
                {staff.name.charAt(0)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-base font-semibold text-primary-text">{staff.name}</p>
                  <span className="rounded bg-card-hover px-2 py-0.5 text-[10px] font-mono text-muted-text">{staff.employeeId}</span>
                </div>
                <p className="text-xs text-secondary-text">{staff.role || "Staff"}</p>
              </div>
            </div>
            <button
              onClick={resetKiosk}
              className="flex items-center gap-1 text-xs text-secondary-text hover:text-primary-text"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Change ID
            </button>
          </div>

          <div className="px-6 py-6">
            {!kioskRecord && (
              <button
                onClick={() => handleKioskAction("checkin")}
                disabled={actionLoading === "checkin"}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-success/10 py-4 text-base font-semibold text-success transition-all hover:bg-success/20 disabled:opacity-50"
              >
                {actionLoading === "checkin" ? (
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <LogIn className="h-5 w-5" />
                )}
                Clock In
              </button>
            )}

            {isCheckedIn && !isOnLunch && (
              <div className="space-y-3">
                <button
                  onClick={() => handleKioskAction("lunch-start")}
                  disabled={actionLoading === "lunch-start"}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-warning/10 py-3 text-sm font-semibold text-warning transition-all hover:bg-warning/20 disabled:opacity-50"
                >
                  {actionLoading === "lunch-start" ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  ) : (
                    <UtensilsCrossed className="h-4 w-4" />
                  )}
                  Start Lunch Break
                </button>
                <button
                  onClick={() => handleKioskAction("checkout")}
                  disabled={actionLoading === "checkout"}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-danger/10 py-3 text-sm font-semibold text-danger transition-all hover:bg-danger/20 disabled:opacity-50"
                >
                  {actionLoading === "checkout" ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  ) : (
                    <LogOut className="h-4 w-4" />
                  )}
                  Clock Out
                </button>
              </div>
            )}

            {isOnLunch && (
              <button
                onClick={() => handleKioskAction("lunch-end")}
                disabled={actionLoading === "lunch-end"}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-warning/10 py-4 text-base font-semibold text-warning transition-all hover:bg-warning/20 disabled:opacity-50"
              >
                {actionLoading === "lunch-end" ? (
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <Coffee className="h-5 w-5" />
                )}
                Back from Lunch
              </button>
            )}

            {isCheckedOut && (
              <div className="flex items-center justify-center gap-2 rounded-lg bg-primary/10 py-4">
                <Clock className="h-5 w-5 text-primary" />
                <span className="text-base font-semibold text-primary">Today&#39;s shift completed</span>
              </div>
            )}

            {message && (
              <div className="mt-3 rounded-lg bg-danger-bg px-4 py-2.5 text-sm text-danger">{message}</div>
            )}

            {kioskRecord && (kioskRecord.checkIn || kioskRecord.lunchStart || kioskRecord.checkOut) && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-4 border-t border-border pt-4 text-xs text-secondary-text">
                {kioskRecord.checkIn && (
                  <span className="flex items-center gap-1.5">
                    <LogIn className="h-3.5 w-3.5 text-success" />
                    In <strong className="font-mono text-primary-text">{fmt(kioskRecord.checkIn)}</strong>
                  </span>
                )}
                {kioskRecord.lunchStart && (
                  <span className="flex items-center gap-1.5">
                    <UtensilsCrossed className="h-3.5 w-3.5 text-warning" />
                    Lunch <strong className="font-mono text-primary-text">{fmt(kioskRecord.lunchStart)}</strong>
                  </span>
                )}
                {kioskRecord.lunchEnd && (
                  <span className="flex items-center gap-1.5">
                    <Coffee className="h-3.5 w-3.5 text-warning" />
                    Back <strong className="font-mono text-primary-text">{fmt(kioskRecord.lunchEnd)}</strong>
                  </span>
                )}
                {kioskRecord.checkOut && (
                  <span className="flex items-center gap-1.5">
                    <LogOut className="h-3.5 w-3.5 text-danger" />
                    Out <strong className="font-mono text-primary-text">{fmt(kioskRecord.checkOut)}</strong>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )

  // ─── Management view (admin/manager only) ───
  const managementView = (
    <>
      {/* Stats */}
      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Total Staff</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{staffList.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Present</p>
          <p className="mt-1 text-2xl font-bold text-success">{checkedIn.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">On Lunch</p>
          <p className="mt-1 text-2xl font-bold text-warning">{onLunch.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Completed</p>
          <p className="mt-1 text-2xl font-bold text-danger">
            {staffList.filter((s) => getRecord(s.id)?.checkOut).length}
          </p>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="mb-6 overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-6 py-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-primary-text">
              {MONTHS[calendarMonth.getMonth()]} {calendarMonth.getFullYear()}
            </span>
          </div>
          <div className="flex gap-1">
            <button onClick={() => navigateMonth(-1)} className="rounded p-1 text-secondary-text hover:bg-card-hover">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button onClick={() => setCalendarMonth(new Date())} className="rounded px-2 py-0.5 text-xs text-secondary-text hover:bg-card-hover">
              Today
            </button>
            <button onClick={() => navigateMonth(1)} className="rounded p-1 text-secondary-text hover:bg-card-hover">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border-light">
                <th className="sticky left-0 z-10 min-w-[120px] bg-card px-4 py-2 text-left font-medium text-secondary-text">Staff</th>
                <th className="sticky left-[120px] z-10 min-w-[80px] bg-card px-4 py-2 text-left font-medium text-secondary-text">ID</th>
                {getCalendarDays().map((day, i) => (
                  <th key={i} className={cn(
                    "min-w-[32px] px-1 py-2 text-center font-medium",
                    day && toLocalDateStr(day) === toLocalDateStr(today) && "text-primary",
                    day && toLocalDateStr(day) === dateStr && "bg-primary-bg",
                  )}>
                    {day ? (
                      <button
                        onClick={() => setSelectedDate(day)}
                        className={cn(
                          "mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs",
                          toLocalDateStr(day) === toLocalDateStr(today) && "bg-primary text-white",
                          toLocalDateStr(day) === dateStr && toLocalDateStr(day) !== toLocalDateStr(today) && "bg-primary-bg text-primary",
                        )}
                      >
                        {day.getDate()}
                      </button>
                    ) : ""}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {staffList.map((staff) => (
                <tr key={staff.id} className="border-b border-border-light last:border-0">
                  <td className="sticky left-0 z-10 bg-card px-4 py-2 text-sm font-medium text-primary-text">
                    {staff.name}
                  </td>
                  <td className="sticky left-[120px] z-10 bg-card px-4 py-2 text-[10px] font-mono text-muted-text">
                    {staff.employeeId}
                  </td>
                  {getCalendarDays().map((day, i) => {
                    if (!day) return <td key={i} />
                    const status = getDayStatus(staff.id, day)
                    const isSel = toLocalDateStr(day) === dateStr
                    return (
                      <td key={i} className={cn("px-1 py-2 text-center", isSel && "bg-primary-bg/30")}>
                        <div className="flex justify-center">
                          <div className={cn(
                            "h-2 w-2 rounded-full",
                            status === "present" && "bg-success",
                            status === "lunch" && "bg-warning",
                            status === "completed" && "bg-primary",
                            status === "absent" && "bg-border-light",
                          )} />
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center gap-4 border-t border-border-light px-6 py-2 text-[10px] text-secondary-text">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-success" /> Present</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-warning" /> On Lunch</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-primary" /> Completed</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-border-light" /> Absent</span>
        </div>
      </div>

      {/* Daily Time Record */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-6 py-4">
          <h2 className="text-sm font-semibold text-primary-text">Daily Time Record</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border-light bg-page">
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-text">Staff</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Employee ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Clock In</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Lunch Start</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Lunch End</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Clock Out</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Total</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-light">
              {staffList.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-sm text-muted-text">
                    No staff members added yet.
                  </td>
                </tr>
              )}
              {staffList.map((staff) => {
                const record = getRecord(staff.id)
                return (
                  <tr key={staff.id} className="hover:bg-page/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-primary-text">{staff.name}</p>
                    </td>
                    <td className="px-4 py-4">
                      <span className="font-mono text-xs text-muted-text">{staff.employeeId}</span>
                    </td>
                    <td className="px-4 py-4">
                      {record?.checkIn ? (
                        <span className="font-mono text-sm text-primary-text">{fmt(record.checkIn)}</span>
                      ) : (
                        <span className="text-xs text-muted-text">--</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {record?.lunchStart ? (
                        <span className="font-mono text-sm text-primary-text">{fmt(record.lunchStart)}</span>
                      ) : (
                        <span className="text-xs text-muted-text">--</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {record?.lunchEnd ? (
                        <span className="font-mono text-sm text-primary-text">{fmt(record.lunchEnd)}</span>
                      ) : (
                        <span className="text-xs text-muted-text">--</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {record?.checkOut ? (
                        <span className="font-mono text-sm text-primary-text">{fmt(record.checkOut)}</span>
                      ) : (
                        <span className="text-xs text-muted-text">--</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {record?.checkIn && record?.checkOut ? (
                        <span className="font-mono text-sm text-primary-text">
                          {(() => {
                            const work = new Date(record.checkOut).getTime() - new Date(record.checkIn).getTime()
                            const lunch = record.lunchStart && record.lunchEnd
                              ? new Date(record.lunchEnd).getTime() - new Date(record.lunchStart).getTime()
                              : 0
                            const total = work - lunch
                            const h = Math.floor(total / 3600000)
                            const m = Math.floor((total % 3600000) / 60000)
                            return h > 0 ? `${h}h ${m}m` : `${m}m`
                          })()}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-text">--</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => {
                          setEditRecord(record || { staffId: staff.id } as AttendanceRecord)
                          setEditValues({
                            checkIn: toInputValue(record?.checkIn || null),
                            checkOut: toInputValue(record?.checkOut || null),
                            lunchStart: toInputValue(record?.lunchStart || null),
                            lunchEnd: toInputValue(record?.lunchEnd || null),
                          })
                        }}
                        className="flex items-center gap-1 text-xs text-muted-text hover:text-primary-text transition-colors"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Attendance Modal */}
      {editRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl border border-border bg-card p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-primary-text">
                Edit Time Record — {staffList.find((s) => s.id === editRecord.staffId)?.name || "Staff"}
              </h3>
              <button type="button" onClick={() => setEditRecord(null)} className="text-muted-text hover:text-primary-text">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              {[
                { label: "Clock In", key: "checkIn" as const },
                { label: "Lunch Start", key: "lunchStart" as const },
                { label: "Lunch End", key: "lunchEnd" as const },
                { label: "Clock Out", key: "checkOut" as const },
              ].map(({ label, key }) => (
                <div key={key}>
                  <label className="text-xs font-medium text-secondary-text mb-1 block">{label}</label>
                  <input
                    type="time"
                    value={editValues[key]}
                    onChange={(e) => setEditValues((v) => ({ ...v, [key]: e.target.value }))}
                    className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text"
                  />
                </div>
              ))}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditRecord(null)}
                  className="flex-1 rounded-lg border border-border px-3 py-2 text-xs font-medium text-secondary-text hover:bg-page transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleEditSave}
                  disabled={editLoading}
                  className="flex-1 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-white hover:bg-primary-hover transition-colors disabled:opacity-50"
                >
                  {editLoading ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )

  if (!loadingMgmt && errorMgmt && isManager) {
    return (
      <div className="p-8">
        <div className="mb-8 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-primary-text">Attendance</h1>
        </div>
        <div className="mx-auto max-w-md">{kioskContent}</div>
        <div className="mt-6">
          <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card p-12">
            <AlertTriangle className="mb-3 h-8 w-8 text-danger" />
            <p className="text-sm font-medium text-primary-text">{errorMgmt}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={cn(isManager ? "p-8" : "flex min-h-[calc(100vh-4rem)] items-center justify-center p-4")}>
      <div className={isManager ? "" : "w-full max-w-md"}>
        <div className={cn("mb-8", isManager ? "flex items-center justify-between" : "text-center")}>
          <div>
            <h1 className="text-2xl font-bold text-primary-text">Attendance</h1>
            {isManager && (
              <p className="text-sm text-secondary-text">
                {selectedDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
              </p>
            )}
          </div>
          {isManager && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => { const d = new Date(selectedDate); d.setDate(d.getDate() - 1); setSelectedDate(d) }}
                className="rounded-lg border border-border p-2 text-secondary-text hover:bg-card-hover"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => {
                  if (e.target.value) {
                    const [y, m, d] = e.target.value.split("-").map(Number)
                    setSelectedDate(new Date(y, m - 1, d))
                  }
                }}
                className="rounded-lg border border-border bg-input px-3 py-1.5 text-xs text-primary-text focus:border-primary focus:outline-none"
              />
              <button
                onClick={() => { const d = new Date(selectedDate); d.setDate(d.getDate() + 1); setSelectedDate(d) }}
                className="rounded-lg border border-border p-2 text-secondary-text hover:bg-card-hover"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              {!isToday && (
                <button
                  onClick={() => setSelectedDate(new Date())}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs text-secondary-text hover:bg-card-hover"
                >
                  Today
                </button>
              )}
            </div>
          )}
        </div>

        {/* Title for kiosk section (only in manager view) */}
        {isManager && (
          <div className="mb-4 flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-primary-text">Staff Check-In Kiosk</span>
          </div>
        )}

        {kioskContent}

        {isManager && (
          <div className="mt-10">
            {managementView}
          </div>
        )}
      </div>
    </div>
  )
}
